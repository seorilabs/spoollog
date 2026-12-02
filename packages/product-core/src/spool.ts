import { getMaterialPreset } from "./presets";
import type {
  CalculatorDefaults,
  FilamentDiameterMm,
  FilamentMaterial,
  Spool,
  SpoolHealthStatus,
  SpoolInput,
  SpoolLogState,
} from "./types";

export const FREE_ACTIVE_SPOOL_LIMIT = 10;

export const DEFAULT_CALCULATOR_DEFAULTS: CalculatorDefaults = {
  currency: "USD",
  electricityRatePerKwh: 0.16,
  printerWatts: 150,
  machineRatePerHour: 0.25,
  failureRatePercent: 10,
  markupPercent: 35,
  lowStockThresholdPercent: 25,
};

export function createInitialSpoolLogState(): SpoolLogState {
  return {
    schemaVersion: 1,
    spools: [],
    printJobs: [],
    defaults: { ...DEFAULT_CALCULATOR_DEFAULTS },
    unlimitedSpoolsUnlocked: false,
  };
}

export function createSampleSpools(nowIso: string): Spool[] {
  return [
    {
      id: "sample-pla-orange",
      brand: "Bambu Lab",
      material: "PLA",
      colorName: "Signal Orange",
      colorHex: "#F97316",
      diameterMm: 1.75,
      initialWeightGrams: 1000,
      remainingGrams: 760,
      tareWeightGrams: 250,
      pricePaid: 22.99,
      currency: "USD",
      storageStatus: "dry",
      notes: "Sample spool — AMS Slot 1",
      archived: false,
      isSample: true,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
    {
      id: "sample-petg-black",
      brand: "Prusament",
      material: "PETG",
      colorName: "Matte Black",
      colorHex: "#1F2937",
      diameterMm: 1.75,
      initialWeightGrams: 1000,
      remainingGrams: 210,
      tareWeightGrams: 201,
      pricePaid: 29.99,
      currency: "USD",
      storageStatus: "open",
      notes: "Sample spool — structural brackets",
      archived: false,
      isSample: true,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
    {
      id: "sample-tpu-teal",
      brand: "Polymaker",
      material: "TPU",
      colorName: "Workshop Teal",
      colorHex: "#0D9488",
      diameterMm: 1.75,
      initialWeightGrams: 500,
      remainingGrams: 45,
      tareWeightGrams: 140,
      pricePaid: 24.5,
      currency: "USD",
      storageStatus: "damp",
      notes: "Sample spool — dry at 55°C before print",
      archived: false,
      isSample: true,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
  ];
}

export function calculateRemainingPercent(
  spool: Pick<Spool, "remainingGrams" | "initialWeightGrams">,
): number {
  if (!Number.isFinite(spool.initialWeightGrams) || spool.initialWeightGrams <= 0) {
    return 0;
  }
  const safeRemaining = Number.isFinite(spool.remainingGrams) ? Math.max(0, spool.remainingGrams) : 0;
  const ratio = Math.min(1, Math.max(0, safeRemaining / spool.initialWeightGrams));
  return Math.round(ratio * 100);
}

export function calculateRemainingLengthMeters(
  remainingGrams: number,
  material: FilamentMaterial,
  diameterMm: FilamentDiameterMm = 1.75,
): number {
  if (!Number.isFinite(remainingGrams) || remainingGrams <= 0) {
    return 0;
  }
  const preset = getMaterialPreset(material);
  const volumeCm3 = remainingGrams / preset.densityGPerCm3;
  const radiusMm = diameterMm / 2;
  const crossSectionMm2 = Math.PI * radiusMm * radiusMm;
  // 1 cm3 = 1000 mm3; length in mm = (volumeCm3 * 1000) / crossSectionMm2; divide by 1000 -> meters
  const meters = volumeCm3 / crossSectionMm2;
  return Number(meters.toFixed(1));
}

export function calculatePricePerGram(pricePaid: number, initialWeightGrams: number): number {
  if (
    !Number.isFinite(pricePaid) ||
    pricePaid < 0 ||
    !Number.isFinite(initialWeightGrams) ||
    initialWeightGrams <= 0
  ) {
    return 0;
  }
  return pricePaid / initialWeightGrams;
}

export function calculatePricePerKg(spool: Pick<Spool, "pricePaid" | "initialWeightGrams">): number {
  return calculatePricePerGram(spool.pricePaid, spool.initialWeightGrams) * 1000;
}

export function getSpoolHealthStatus(
  spool: Pick<Spool, "remainingGrams" | "initialWeightGrams">,
  lowThresholdPercent = DEFAULT_CALCULATOR_DEFAULTS.lowStockThresholdPercent,
): SpoolHealthStatus {
  const remaining = Number.isFinite(spool.remainingGrams) ? Math.max(0, spool.remainingGrams) : 0;
  if (remaining <= 0) {
    return "empty";
  }
  const percent = calculateRemainingPercent(spool);
  if (percent <= 10 || remaining <= 100) {
    return "critical";
  }
  if (percent <= lowThresholdPercent) {
    return "low";
  }
  return "healthy";
}

export type SpoolValidationError =
  | "brand_required"
  | "color_required"
  | "initial_weight_positive"
  | "remaining_non_negative"
  | "tare_non_negative"
  | "price_non_negative";

export function validateSpoolInput(input: SpoolInput): SpoolValidationError[] {
  const errors: SpoolValidationError[] = [];
  if (!input.brand || input.brand.trim().length === 0) {
    errors.push("brand_required");
  }
  if (!input.colorName || input.colorName.trim().length === 0) {
    errors.push("color_required");
  }
  if (!Number.isFinite(input.initialWeightGrams) || input.initialWeightGrams <= 0) {
    errors.push("initial_weight_positive");
  }
  if (!Number.isFinite(input.remainingGrams) || input.remainingGrams < 0) {
    errors.push("remaining_non_negative");
  }
  if (!Number.isFinite(input.tareWeightGrams) || input.tareWeightGrams < 0) {
    errors.push("tare_non_negative");
  }
  if (!Number.isFinite(input.pricePaid) || input.pricePaid < 0) {
    errors.push("price_non_negative");
  }
  return errors;
}

export function countActiveSpools(spools: readonly Spool[]): number {
  return spools.filter((spool) => !spool.archived).length;
}

export function canAddActiveSpool(state: SpoolLogState): boolean {
  if (state.unlimitedSpoolsUnlocked) {
    return true;
  }
  return countActiveSpools(state.spools) < FREE_ACTIVE_SPOOL_LIMIT;
}

export function addSpool(
  state: SpoolLogState,
  input: SpoolInput,
  id: string,
  nowIso: string,
): SpoolLogState {
  const errors = validateSpoolInput(input);
  if (errors.length > 0) {
    throw new Error(`INVALID_SPOOL_INPUT:${errors.join(",")}`);
  }
  if (!canAddActiveSpool(state)) {
    throw new Error("FREE_SPOOL_LIMIT_REACHED");
  }

  const nextSpool: Spool = {
    ...input,
    id,
    brand: input.brand.trim(),
    colorName: input.colorName.trim(),
    notes: (input.notes ?? "").trim(),
    remainingGrams: Math.round(input.remainingGrams),
    initialWeightGrams: Math.round(input.initialWeightGrams),
    tareWeightGrams: Math.round(input.tareWeightGrams),
    archived: false,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  return {
    ...state,
    spools: [nextSpool, ...state.spools],
  };
}

export function updateSpool(
  state: SpoolLogState,
  spoolId: string,
  patch: Partial<SpoolInput>,
  nowIso: string,
): SpoolLogState {
  const existing = state.spools.find((item) => item.id === spoolId);
  if (!existing) {
    return state;
  }

  const merged: SpoolInput = {
    brand: patch.brand !== undefined ? patch.brand : existing.brand,
    material: patch.material ?? existing.material,
    colorName: patch.colorName !== undefined ? patch.colorName : existing.colorName,
    colorHex: patch.colorHex ?? existing.colorHex,
    diameterMm: patch.diameterMm ?? existing.diameterMm,
    initialWeightGrams: patch.initialWeightGrams ?? existing.initialWeightGrams,
    remainingGrams: patch.remainingGrams ?? existing.remainingGrams,
    tareWeightGrams: patch.tareWeightGrams ?? existing.tareWeightGrams,
    pricePaid: patch.pricePaid ?? existing.pricePaid,
    currency: patch.currency ?? existing.currency,
    storageStatus: patch.storageStatus ?? existing.storageStatus,
    notes: patch.notes !== undefined ? patch.notes : existing.notes,
  };

  const errors = validateSpoolInput(merged);
  if (errors.length > 0) {
    throw new Error(`INVALID_SPOOL_INPUT:${errors.join(",")}`);
  }

  return {
    ...state,
    spools: state.spools.map((item) =>
      item.id === spoolId
        ? {
            ...item,
            ...merged,
            brand: merged.brand.trim(),
            colorName: merged.colorName.trim(),
            notes: (merged.notes ?? "").trim(),
            remainingGrams: Math.round(merged.remainingGrams),
            initialWeightGrams: Math.round(merged.initialWeightGrams),
            tareWeightGrams: Math.round(merged.tareWeightGrams),
            isSample: false,
            updatedAtIso: nowIso,
          }
        : item,
    ),
  };
}

export interface CalibrationResult {
  state: SpoolLogState;
  previousGrams: number;
  nextGrams: number;
  deltaGrams: number;
}

export function calibrateSpoolByGrossWeight(
  state: SpoolLogState,
  spoolId: string,
  grossWeightGrams: number,
  nowIso: string,
): CalibrationResult {
  const existing = state.spools.find((item) => item.id === spoolId);
  if (!existing) {
    throw new Error(`SPOOL_NOT_FOUND:${spoolId}`);
  }
  const safeGross = Number.isFinite(grossWeightGrams) ? Math.max(0, grossWeightGrams) : 0;
  const nextGrams = Math.max(0, Math.round(safeGross - existing.tareWeightGrams));
  const previousGrams = existing.remainingGrams;
  const deltaGrams = nextGrams - previousGrams;

  return {
    state: {
      ...state,
      spools: state.spools.map((item) =>
        item.id === spoolId
          ? {
              ...item,
              remainingGrams: nextGrams,
              updatedAtIso: nowIso,
            }
          : item,
      ),
    },
    previousGrams,
    nextGrams,
    deltaGrams,
  };
}

export function toggleArchiveSpool(
  state: SpoolLogState,
  spoolId: string,
  nowIso: string,
): SpoolLogState {
  const target = state.spools.find((item) => item.id === spoolId);
  if (!target) {
    return state;
  }
  // Restoring an archived spool still checks free limit if not unlocked
  if (target.archived && !canAddActiveSpool(state)) {
    throw new Error("FREE_SPOOL_LIMIT_REACHED");
  }

  return {
    ...state,
    spools: state.spools.map((item) =>
      item.id === spoolId
        ? { ...item, archived: !item.archived, updatedAtIso: nowIso }
        : item,
    ),
  };
}

export function deleteSpool(state: SpoolLogState, spoolId: string): SpoolLogState {
  return {
    ...state,
    spools: state.spools.filter((item) => item.id !== spoolId),
  };
}

export function unlockUnlimitedSpools(state: SpoolLogState): SpoolLogState {
  return {
    ...state,
    unlimitedSpoolsUnlocked: true,
  };
}

export function loadSampleSpools(state: SpoolLogState, nowIso: string): SpoolLogState {
  const existingIds = new Set(state.spools.map((item) => item.id));
  const candidates = createSampleSpools(nowIso).filter((sample) => !existingIds.has(sample.id));
  if (candidates.length === 0) {
    return state;
  }

  const remainingFreeSlots = state.unlimitedSpoolsUnlocked
    ? candidates.length
    : Math.max(0, FREE_ACTIVE_SPOOL_LIMIT - countActiveSpools(state.spools));
  if (remainingFreeSlots <= 0) {
    return state;
  }

  const toAdd = candidates.slice(0, remainingFreeSlots);
  return {
    ...state,
    spools: [...toAdd, ...state.spools],
  };
}

export interface InventorySummary {
  activeCount: number;
  archivedCount: number;
  totalRemainingGrams: number;
  lowStockCount: number;
  emptyCount: number;
  totalRemainingValue: number;
}

export function getInventorySummary(
  spools: readonly Spool[],
  lowThresholdPercent = DEFAULT_CALCULATOR_DEFAULTS.lowStockThresholdPercent,
): InventorySummary {
  let activeCount = 0;
  let archivedCount = 0;
  let totalRemainingGrams = 0;
  let lowStockCount = 0;
  let emptyCount = 0;
  let totalRemainingValue = 0;

  for (const spool of spools) {
    if (spool.archived) {
      archivedCount += 1;
      continue;
    }
    activeCount += 1;
    totalRemainingGrams += Math.max(0, spool.remainingGrams);
    const status = getSpoolHealthStatus(spool, lowThresholdPercent);
    if (status === "empty") {
      emptyCount += 1;
      lowStockCount += 1;
    } else if (status === "low" || status === "critical") {
      lowStockCount += 1;
    }
    totalRemainingValue +=
      Math.max(0, spool.remainingGrams) *
      calculatePricePerGram(spool.pricePaid, spool.initialWeightGrams);
  }

  return {
    activeCount,
    archivedCount,
    totalRemainingGrams: Math.round(totalRemainingGrams),
    lowStockCount,
    emptyCount,
    totalRemainingValue: Number(totalRemainingValue.toFixed(2)),
  };
}

export interface SpoolFilterOptions {
  material?: FilamentMaterial | "ALL";
  includeArchived?: boolean;
  query?: string;
}

export function filterSpools(spools: readonly Spool[], options: SpoolFilterOptions = {}): Spool[] {
  const { material = "ALL", includeArchived = false, query = "" } = options;
  const needle = query.trim().toLowerCase();

  return spools.filter((spool) => {
    if (!includeArchived && spool.archived) {
      return false;
    }
    if (material !== "ALL" && spool.material !== material) {
      return false;
    }
    if (needle.length > 0) {
      const hay = `${spool.brand} ${spool.material} ${spool.colorName} ${spool.notes}`.toLowerCase();
      if (!hay.includes(needle)) {
        return false;
      }
    }
    return true;
  });
}
