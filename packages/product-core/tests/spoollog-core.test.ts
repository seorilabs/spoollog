import { describe, expect, it } from "vitest";
import {
  AdFrequencyGuard,
  FREE_ACTIVE_SPOOL_LIMIT,
  MATERIAL_PRESETS,
  TARE_PRESETS,
  addSpool,
  buildCustomerQuoteHtml,
  calculatePrintCost,
  calculateRemainingLengthMeters,
  calibrateSpoolByGrossWeight,
  canAddActiveSpool,
  createBackupEnvelope,
  createInitialAdFrequencyState,
  createInitialSpoolLogState,
  createSampleSpools,
  deletePrintJob,
  deserializeSpoolLogState,
  filterSpools,
  formatCurrency,
  formatCustomerQuote,
  getInventorySummary,
  getPrintLogSummary,
  getSpoolHealthStatus,
  loadSampleSpools,
  logPrintJob,
  parseSpoolLogBackupJson,
  serializeSpoolLogState,
  toggleArchiveSpool,
  unlockUnlimitedSpools,
  updateSpool,
  validateSpoolInput,
  type SpoolInput,
} from "../src/index";

const NOW = "2026-12-02T12:00:00.000Z";

function makeSpoolInput(overrides: Partial<SpoolInput> = {}): SpoolInput {
  return {
    brand: "Bambu Lab",
    material: "PLA",
    colorName: "Signal Orange",
    colorHex: "#F97316",
    diameterMm: 1.75,
    initialWeightGrams: 1000,
    remainingGrams: 800,
    tareWeightGrams: 250,
    pricePaid: 22.99,
    currency: "USD",
    storageStatus: "dry",
    notes: "Dry box A",
    ...overrides,
  };
}

describe("SpoolLog presets and currency formatting", () => {
  it("provides built-in offline material and tare presets", () => {
    expect(MATERIAL_PRESETS.length).toBeGreaterThanOrEqual(8);
    expect(TARE_PRESETS.length).toBeGreaterThanOrEqual(8);
    const pla = MATERIAL_PRESETS.find((item) => item.id === "PLA");
    expect(pla?.densityGPerCm3).toBeCloseTo(1.24, 2);
  });

  it("formats zero-decimal and two-decimal currencies", () => {
    expect(formatCurrency(12.5, "USD")).toBe("$12.50");
    expect(formatCurrency(18500, "KRW")).toBe("₩18,500");
    expect(formatCurrency(2400, "JPY")).toBe("¥2,400");
  });
});

describe("Spool inventory, physics, and tare scale calibration", () => {
  it("calculates remaining filament length in meters accurately for 1.75mm PLA", () => {
    // 1000g PLA (density 1.24 g/cm3) -> volume = 806.4516 cm3
    // 1.75mm diameter -> area = pi * (0.875)^2 = 2.40528 mm2
    // length = 806.4516 / 2.40528 ≈ 335.28 m
    const meters = calculateRemainingLengthMeters(1000, "PLA", 1.75);
    expect(meters).toBeGreaterThan(330);
    expect(meters).toBeLessThan(340);
    expect(calculateRemainingLengthMeters(0, "PLA", 1.75)).toBe(0);
  });

  it("classifies spool health status across thresholds", () => {
    expect(getSpoolHealthStatus({ initialWeightGrams: 1000, remainingGrams: 600 })).toBe("healthy");
    expect(getSpoolHealthStatus({ initialWeightGrams: 1000, remainingGrams: 220 })).toBe("low");
    expect(getSpoolHealthStatus({ initialWeightGrams: 1000, remainingGrams: 95 })).toBe("critical");
    expect(getSpoolHealthStatus({ initialWeightGrams: 1000, remainingGrams: 0 })).toBe("empty");
  });

  it("validates spool input and rejects invalid weights or negative prices", () => {
    expect(validateSpoolInput(makeSpoolInput())).toEqual([]);
    const errors = validateSpoolInput(
      makeSpoolInput({
        brand: "  ",
        initialWeightGrams: 0,
        remainingGrams: -10,
        tareWeightGrams: -5,
        pricePaid: -1,
      }),
    );
    expect(errors).toContain("brand_required");
    expect(errors).toContain("initial_weight_positive");
    expect(errors).toContain("remaining_non_negative");
    expect(errors).toContain("tare_non_negative");
    expect(errors).toContain("price_non_negative");
  });

  it("calibrates remaining grams from gross kitchen scale weight minus tare", () => {
    let state = createInitialSpoolLogState();
    state = addSpool(state, makeSpoolInput({ remainingGrams: 800, tareWeightGrams: 250 }), "s1", NOW);

    const calibrated = calibrateSpoolByGrossWeight(state, "s1", 640, "2026-12-02T13:00:00.000Z");
    expect(calibrated.previousGrams).toBe(800);
    expect(calibrated.nextGrams).toBe(390);
    expect(calibrated.deltaGrams).toBe(-410);
    expect(calibrated.state.spools[0]?.remainingGrams).toBe(390);

    const clampedToZero = calibrateSpoolByGrossWeight(
      calibrated.state,
      "s1",
      200,
      "2026-12-02T14:00:00.000Z",
    );
    expect(clampedToZero.nextGrams).toBe(0);
  });

  it("enforces free active spool slot cap until unlocked via rewarded ad", () => {
    let state = createInitialSpoolLogState();
    for (let i = 0; i < FREE_ACTIVE_SPOOL_LIMIT; i += 1) {
      expect(canAddActiveSpool(state)).toBe(true);
      state = addSpool(state, makeSpoolInput({ colorName: `Color ${i}` }), `s-${i}`, NOW);
    }

    expect(canAddActiveSpool(state)).toBe(false);
    expect(() => addSpool(state, makeSpoolInput(), "s-overflow", NOW)).toThrow(
      /FREE_SPOOL_LIMIT_REACHED/,
    );

    // Archiving one frees an active slot
    const withArchived = toggleArchiveSpool(state, "s-0", NOW);
    expect(canAddActiveSpool(withArchived)).toBe(true);

    // Unlocking removes the cap
    const unlocked = unlockUnlimitedSpools(state);
    expect(canAddActiveSpool(unlocked)).toBe(true);
    const expanded = addSpool(unlocked, makeSpoolInput(), "s-11", NOW);
    expect(expanded.spools).toHaveLength(FREE_ACTIVE_SPOOL_LIMIT + 1);
  });

  it("updates, filters, and summarizes inventory accurately", () => {
    let state = createInitialSpoolLogState();
    for (const sample of createSampleSpools(NOW)) {
      state = { ...state, spools: [...state.spools, sample] };
    }
    state = updateSpool(state, state.spools[0]!.id, { remainingGrams: 90 }, NOW);

    const summary = getInventorySummary(state.spools);
    expect(summary.activeCount).toBe(3);
    expect(summary.lowStockCount).toBeGreaterThanOrEqual(1);

    const petgOnly = filterSpools(state.spools, { material: "PETG" });
    expect(petgOnly.every((s) => s.material === "PETG")).toBe(true);
  });
});

describe("Print cost calculation, print logging, and customer quote export", () => {
  it("computes full print cost breakdown, markup price, profit, shares, and spool coverage", () => {
    let state = createInitialSpoolLogState();
    state = addSpool(
      state,
      makeSpoolInput({ remainingGrams: 150, initialWeightGrams: 1000, pricePaid: 25 }),
      "s1",
      NOW,
    );
    const spool = state.spools[0]!;

    const breakdown = calculatePrintCost(
      {
        jobName: "Cable Organizer",
        filamentGrams: 120,
        printMinutes: 180, // 3 hours
        pricePerKg: 25,
        failureRatePercent: 10,
        printerWatts: 150,
        electricityRatePerKwh: 0.2,
        machineRatePerHour: 0.5,
        laborCost: 1.0,
        hardwareCost: 0.5,
        markupPercent: 40,
        quantity: 2,
      },
      spool,
    );

    // effective filament per unit = 120 * 1.1 = 132g -> $3.30
    expect(breakdown.effectiveFilamentGrams).toBeCloseTo(132, 3);
    expect(breakdown.filamentCost).toBeCloseTo(3.3, 4);
    // electricity = 0.15 kW * 3h * $0.20 = $0.09
    expect(breakdown.electricityCost).toBeCloseTo(0.09, 4);
    // machine = 3h * $0.50 = $1.50
    expect(breakdown.machineCost).toBeCloseTo(1.5, 4);
    // extras = $1.50
    expect(breakdown.extrasCost).toBeCloseTo(1.5, 4);
    // unitCost = 6.39, totalCost (x2) = 12.78
    expect(breakdown.unitCost).toBeCloseTo(6.39, 2);
    expect(breakdown.totalCost).toBeCloseTo(12.78, 2);
    // suggestedUnitPrice = round(6.39 * 1.4, 2) = 8.95 -> x2 = 17.90, netProfit = 5.12 (exact display consistency)
    expect(breakdown.suggestedUnitPrice).toBeCloseTo(8.95, 2);
    expect(breakdown.suggestedTotalPrice).toBeCloseTo(17.9, 2);
    expect(breakdown.netProfit).toBeCloseTo(
      Number((breakdown.suggestedTotalPrice - breakdown.totalCost).toFixed(2)),
      2,
    );
    expect(
      Number(
        (
          breakdown.filamentCost +
          breakdown.electricityCost +
          breakdown.machineCost +
          breakdown.extrasCost
        ).toFixed(2),
      ),
    ).toBeCloseTo(breakdown.unitCost, 2);

    // costShares sum to 100
    const shareSum =
      breakdown.costShares.filament +
      breakdown.costShares.electricity +
      breakdown.costShares.machine +
      breakdown.costShares.extras;
    expect(shareSum).toBeCloseTo(100, 1);

    // quantity 2 * 120g = 240g needed, spool only has 150g -> insufficient by 90g
    expect(breakdown.spoolCoverage.status).toBe("insufficient");
    expect(breakdown.spoolCoverage.shortfallGrams).toBeCloseTo(90, 2);
  });

  it("logs a print job, deducts spool grams, and restores grams when deleted with restore option", () => {
    let state = createInitialSpoolLogState();
    state = addSpool(state, makeSpoolInput({ remainingGrams: 500 }), "s1", NOW);
    const spool = state.spools[0]!;
    const breakdown = calculatePrintCost(
      {
        jobName: "Desk Hook",
        filamentGrams: 85,
        printMinutes: 90,
        pricePerKg: 22.99,
        failureRatePercent: 10,
        printerWatts: 150,
        electricityRatePerKwh: 0.16,
        machineRatePerHour: 0.25,
        laborCost: 0,
        hardwareCost: 0,
        markupPercent: 35,
        quantity: 1,
      },
      spool,
    );

    state = logPrintJob(state, {
      id: "job-1",
      jobName: "Desk Hook",
      spoolId: "s1",
      filamentGrams: 85,
      printMinutes: 90,
      status: "completed",
      breakdown,
      nowIso: NOW,
    });

    expect(state.printJobs).toHaveLength(1);
    expect(state.spools[0]?.remainingGrams).toBe(415);

    const logSummary = getPrintLogSummary(state.printJobs);
    expect(logSummary.totalJobs).toBe(1);
    expect(logSummary.successRatePercent).toBe(100);
    expect(logSummary.totalFilamentGrams).toBe(85);

    state = deletePrintJob(state, "job-1", { restoreSpoolWeight: true, nowIso: NOW });
    expect(state.printJobs).toHaveLength(0);
    expect(state.spools[0]?.remainingGrams).toBe(500);
  });

  it("formats customer quote text and escapes HTML safely", () => {
    const quoteText = formatCustomerQuote({
      quoteId: "QT-2026-001",
      dateIso: NOW,
      jobName: "Custom Bracket",
      customerName: "Alex <Maker>",
      materialLabel: "PETG",
      colorName: "Matte Black",
      quantity: 4,
      unitPrice: 8.5,
      totalPrice: 34,
      currency: "USD",
      estimatedPrintMinutes: 210,
      validDays: 14,
      notes: "0.2mm layer height",
    });

    expect(quoteText).toContain("QT-2026-001");
    expect(quoteText).toContain("Custom Bracket");
    expect(quoteText).toContain("$34.00");

    const html = buildCustomerQuoteHtml({
      quoteId: "QT-2026-001",
      dateIso: NOW,
      jobName: "<script>alert(1)</script>",
      customerName: "Alex & Co",
      materialLabel: "PETG",
      colorName: "Matte Black",
      quantity: 1,
      unitPrice: 12,
      totalPrice: 12,
      currency: "USD",
      estimatedPrintMinutes: 60,
    });

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("Alex &amp; Co");

    const koQuote = formatCustomerQuote(
      {
        quoteId: "QT-2026-002",
        dateIso: NOW,
        jobName: "케이블 홀더",
        materialLabel: "PLA",
        colorName: "오렌지",
        quantity: 2,
        unitPrice: 5000,
        totalPrice: 10000,
        currency: "KRW",
        estimatedPrintMinutes: 120,
        validDays: 14,
      },
      { title: "3D 출력 견적서", validFor: "유효 기간", validDaysSuffix: "일", lang: "ko" },
    );
    expect(koQuote).toContain("유효 기간: 14 일");
    expect(koQuote).not.toContain("days");
  });
});

describe("State serialization, backup envelope restore, and shared AdFrequencyGuard", () => {
  it("round-trips state and restores valid backup envelopes safely", () => {
    let state = createInitialSpoolLogState();
    state = addSpool(state, makeSpoolInput(), "s1", NOW);
    const serialized = serializeSpoolLogState(state);
    const restored = deserializeSpoolLogState(serialized);
    expect(restored.spools).toHaveLength(1);
    expect(restored.spools[0]?.brand).toBe("Bambu Lab");

    expect(deserializeSpoolLogState("{broken json").spools).toEqual([]);

    const envelope = createBackupEnvelope(
      "spoollog",
      { "spoollog.state.v1": serialized },
      Date.parse(NOW),
    );
    const fromBackup = parseSpoolLogBackupJson(JSON.stringify(envelope));
    expect(fromBackup.spools).toHaveLength(1);

    const foreignEnvelope = createBackupEnvelope(
      "other-app",
      { "spoollog.state.v1": serialized },
      Date.parse(NOW),
    );
    expect(() => parseSpoolLogBackupJson(JSON.stringify(foreignEnvelope))).toThrow(
      /belongs to another app/,
    );
  });

  it("handles failed print jobs, zero/NaN cost inputs, and delete without restore", () => {
    let state = createInitialSpoolLogState();
    state = addSpool(state, makeSpoolInput({ remainingGrams: 300 }), "s1", NOW);
    const zeroBreakdown = calculatePrintCost(
      {
        jobName: "Bad Print",
        filamentGrams: Number.NaN,
        printMinutes: -30,
        pricePerKg: -5,
        failureRatePercent: 0,
        printerWatts: 150,
        electricityRatePerKwh: 0.16,
        machineRatePerHour: 0.25,
        laborCost: 0,
        hardwareCost: 0,
        markupPercent: 35,
        quantity: 0,
      },
      null,
    );
    expect(zeroBreakdown.totalCost).toBe(0);
    expect(zeroBreakdown.spoolCoverage.status).toBe("no_spool");

    const realBreakdown = calculatePrintCost(
      {
        jobName: "Failed Support",
        filamentGrams: 60,
        printMinutes: 45,
        pricePerKg: 22.99,
        failureRatePercent: 0,
        printerWatts: 150,
        electricityRatePerKwh: 0.16,
        machineRatePerHour: 0.25,
        laborCost: 0,
        hardwareCost: 0,
        markupPercent: 35,
        quantity: 1,
      },
      state.spools[0],
    );
    state = logPrintJob(state, {
      id: "fail-1",
      jobName: "Failed Support",
      spoolId: "s1",
      filamentGrams: 60,
      printMinutes: 45,
      status: "failed",
      breakdown: realBreakdown,
      nowIso: NOW,
    });
    expect(state.spools[0]?.remainingGrams).toBe(240);
    expect(getPrintLogSummary(state.printJobs).failedJobs).toBe(1);
    expect(getPrintLogSummary(state.printJobs).successRatePercent).toBe(0);

    state = deletePrintJob(state, "fail-1", { restoreSpoolWeight: false });
    expect(state.printJobs).toHaveLength(0);
    expect(state.spools[0]?.remainingGrams).toBe(240);
  });

  it("prevents duplicate sample spool IDs, respects free cap, normalizes partial printJobs, and aggregates mixed currencies", () => {
    // 1. Sample spool deduplication and cap enforcement
    let state = createInitialSpoolLogState();
    state = loadSampleSpools(state, NOW);
    state = loadSampleSpools(state, NOW);
    expect(state.spools).toHaveLength(3);

    // 2. Partial printJob record normalization on backup restore (no crash on missing createdAtIso/color)
    const partialRaw = JSON.stringify({
      schemaVersion: 1,
      spools: [],
      printJobs: [
        {
          id: "j-partial",
          jobName: "Legacy Part",
          filamentGrams: 50,
          totalCost: 4.5,
          status: "completed",
        },
      ],
    });
    const restored = deserializeSpoolLogState(partialRaw);
    expect(restored.printJobs).toHaveLength(1);
    expect(restored.printJobs[0]?.createdAtIso).toBe("");
    expect(restored.printJobs[0]?.spoolColorHex).toBe("#64748B");
    expect(restored.printJobs[0]?.currency).toBe("USD");

    // 3. Mixed currency summary keeps currency totals distinct
    const usdBreakdown = calculatePrintCost(
      {
        jobName: "USD Job",
        filamentGrams: 100,
        printMinutes: 60,
        pricePerKg: 20,
        failureRatePercent: 0,
        printerWatts: 0,
        electricityRatePerKwh: 0,
        machineRatePerHour: 0,
        laborCost: 0,
        hardwareCost: 0,
        markupPercent: 0,
        quantity: 1,
        currency: "USD",
      },
      null,
    );
    const krwBreakdown = calculatePrintCost(
      {
        jobName: "KRW Job",
        filamentGrams: 100,
        printMinutes: 60,
        pricePerKg: 25000,
        failureRatePercent: 0,
        printerWatts: 0,
        electricityRatePerKwh: 0,
        machineRatePerHour: 0,
        laborCost: 0,
        hardwareCost: 0,
        markupPercent: 0,
        quantity: 1,
        currency: "KRW",
      },
      null,
    );
    let mixState = createInitialSpoolLogState();
    mixState = logPrintJob(mixState, {
      id: "mix-usd",
      jobName: "USD Job",
      spoolId: null,
      filamentGrams: 100,
      printMinutes: 60,
      status: "completed",
      breakdown: usdBreakdown,
      currency: "USD",
      nowIso: NOW,
    });
    mixState = logPrintJob(mixState, {
      id: "mix-krw",
      jobName: "KRW Job",
      spoolId: null,
      filamentGrams: 100,
      printMinutes: 60,
      status: "completed",
      breakdown: krwBreakdown,
      currency: "KRW",
      nowIso: NOW,
    });
    const summary = getPrintLogSummary(mixState.printJobs);
    expect(summary.currencies.sort()).toEqual(["KRW", "USD"]);
    expect(summary.costByCurrency.USD).toBeCloseTo(2, 2);
    expect(summary.costByCurrency.KRW).toBeCloseTo(2500, 0);

    // Zero-cost entry in another currency should not pollute active currency totals
    const zeroEurState = logPrintJob(mixState, {
      id: "mix-eur-zero",
      jobName: "Free Test",
      spoolId: null,
      filamentGrams: 0,
      printMinutes: 0,
      status: "completed",
      breakdown: { ...usdBreakdown, totalCost: 0, suggestedTotalPrice: 0 },
      currency: "EUR",
      nowIso: NOW,
    });
    expect(getPrintLogSummary(zeroEurState.printJobs).currencies.sort()).toEqual(["KRW", "USD"]);
  });

  it("exposes shared AdFrequencyGuard from @seorilabs/app-core", () => {
    const now = Date.parse(NOW);
    const guard = new AdFrequencyGuard(createInitialAdFrequencyState(now));
    expect(guard.canShowInterstitial(now, true).reason).toBe("first_session_exempt");
  });
});
