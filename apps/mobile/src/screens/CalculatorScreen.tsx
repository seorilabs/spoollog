import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  CURRENCY_CONFIGS,
  calculatePricePerKg,
  calculatePrintCost,
  formatCurrency,
  type CurrencyCode,
  type PrintCostBreakdown,
  type PrintJobStatus,
  type Spool,
  type SpoolLogState,
} from "@seorilabs/product-core";
import { CostBreakdownChart } from "../components/CostBreakdownChart";
import type { ThemePalette } from "../theme/tokens";

export interface QuoteDraftPayload {
  jobName: string;
  materialLabel: string;
  colorName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  currency: CurrencyCode;
  estimatedPrintMinutes: number;
}

export function CalculatorScreen({
  state,
  preselectedSpoolId,
  onConsumedPreselect,
  t,
  palette,
  onLogPrint,
  onOpenQuote,
}: {
  state: SpoolLogState;
  preselectedSpoolId: string | null;
  onConsumedPreselect: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  palette: ThemePalette;
  onLogPrint: (params: {
    jobName: string;
    spoolId: string | null;
    filamentGrams: number;
    printMinutes: number;
    quantity: number;
    status: PrintJobStatus;
    breakdown: PrintCostBreakdown;
  }) => void;
  onOpenQuote: (draft: QuoteDraftPayload) => void;
}) {
  const activeSpools = useMemo(
    () => state.spools.filter((spool) => !spool.archived),
    [state.spools],
  );

  const spoolChipsScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const userChoseCustomRef = useRef(false);
  const [selectedSpoolId, setSelectedSpoolId] = useState<string | null>(
    preselectedSpoolId ?? activeSpools[0]?.id ?? null,
  );
  const [jobName, setJobName] = useState("");
  const [gramsStr, setGramsStr] = useState("85");
  const [hoursStr, setHoursStr] = useState("2");
  const [minutesStr, setMinutesStr] = useState("30");
  const [quantityStr, setQuantityStr] = useState("1");
  const [printStatus, setPrintStatus] = useState<PrintJobStatus>("completed");

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customPricePerKgStr, setCustomPricePerKgStr] = useState("22");
  const [failureRateStr, setFailureRateStr] = useState(String(state.defaults.failureRatePercent));
  const [wattsStr, setWattsStr] = useState(String(state.defaults.printerWatts));
  const [kwhRateStr, setKwhRateStr] = useState(String(state.defaults.electricityRatePerKwh));
  const [machineRateStr, setMachineRateStr] = useState(String(state.defaults.machineRatePerHour));
  const [laborStr, setLaborStr] = useState("0");
  const [hardwareStr, setHardwareStr] = useState("0");
  const [markupStr, setMarkupStr] = useState(String(state.defaults.markupPercent));
  const [savedToast, setSavedToast] = useState<string | null>(null);

  // Consume one-shot navigation preselection without locking out subsequent user taps
  useEffect(() => {
    if (preselectedSpoolId && activeSpools.some((s) => s.id === preselectedSpoolId)) {
      userChoseCustomRef.current = false;
      setSelectedSpoolId(preselectedSpoolId);
      onConsumedPreselect();
    }
  }, [preselectedSpoolId, activeSpools, onConsumedPreselect]);

  // Keep spool selection synced when spools are added from empty state or deleted/archived
  useEffect(() => {
    if (selectedSpoolId !== null && !activeSpools.some((s) => s.id === selectedSpoolId)) {
      setSelectedSpoolId(activeSpools[0]?.id ?? null);
    } else if (selectedSpoolId === null && !userChoseCustomRef.current && activeSpools.length > 0) {
      setSelectedSpoolId(activeSpools[0]!.id);
    }
  }, [activeSpools, selectedSpoolId]);

  // Reset horizontal scroll to x=0 whenever the active spool changes so the active chip stays in view
  useEffect(() => {
    if (selectedSpoolId !== null) {
      spoolChipsScrollRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [selectedSpoolId]);

  useEffect(() => {
    setFailureRateStr(String(state.defaults.failureRatePercent));
    setWattsStr(String(state.defaults.printerWatts));
    setKwhRateStr(String(state.defaults.electricityRatePerKwh));
    setMachineRateStr(String(state.defaults.machineRatePerHour));
    setMarkupStr(String(state.defaults.markupPercent));
  }, [state.defaults]);

  const selectedSpool: Spool | null = useMemo(
    () => activeSpools.find((s) => s.id === selectedSpoolId) ?? null,
    [activeSpools, selectedSpoolId],
  );

  // Keep selected spool visible first in the chip bar so remaining grams are never clipped on small screens
  const orderedSpools = useMemo(() => {
    if (!selectedSpoolId) {
      return activeSpools;
    }
    const chosen = activeSpools.find((s) => s.id === selectedSpoolId);
    if (!chosen) {
      return activeSpools;
    }
    return [chosen, ...activeSpools.filter((s) => s.id !== selectedSpoolId)];
  }, [activeSpools, selectedSpoolId]);

  const parseNum = (value: string) => {
    const parsed = Number(value.replace(",", ".").trim());
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  };

  const filamentGrams = parseNum(gramsStr);
  const printMinutes = Math.round(parseNum(hoursStr) * 60 + parseNum(minutesStr));
  const quantity = Math.max(1, Math.round(parseNum(quantityStr) || 1));
  const effectivePricePerKg = selectedSpool
    ? calculatePricePerKg(selectedSpool)
    : parseNum(customPricePerKgStr);
  const currency = selectedSpool?.currency ?? state.defaults.currency;
  const currencySymbol = CURRENCY_CONFIGS[currency]?.symbol ?? "$";

  const breakdown = useMemo(
    () =>
      calculatePrintCost(
        {
          jobName,
          filamentGrams,
          printMinutes,
          pricePerKg: effectivePricePerKg,
          failureRatePercent: parseNum(failureRateStr),
          printerWatts: parseNum(wattsStr),
          electricityRatePerKwh: parseNum(kwhRateStr),
          machineRatePerHour: parseNum(machineRateStr),
          laborCost: parseNum(laborStr),
          hardwareCost: parseNum(hardwareStr),
          markupPercent: parseNum(markupStr),
          quantity,
          currency,
        },
        selectedSpool,
      ),
    [
      jobName,
      filamentGrams,
      printMinutes,
      effectivePricePerKg,
      failureRateStr,
      wattsStr,
      kwhRateStr,
      machineRateStr,
      laborStr,
      hardwareStr,
      markupStr,
      quantity,
      currency,
      selectedSpool,
    ],
  );

  const canLog = filamentGrams > 0 || printMinutes > 0;

  const handleLog = () => {
    if (!canLog) {
      return;
    }
    onLogPrint({
      jobName: jobName.trim() || t("calc.defaultJobName"),
      spoolId: selectedSpool?.id ?? null,
      filamentGrams,
      printMinutes,
      quantity,
      status: printStatus,
      breakdown,
    });
    setSavedToast(
      selectedSpool
        ? t("calc.loggedWithDeduct", { grams: Math.round(filamentGrams * quantity) })
        : t("calc.loggedNoSpool"),
    );
    setTimeout(() => setSavedToast(null), 3500);
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Spool Picker (selected spool rendered first so remaining weight never clips) */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>
          {t("calc.selectSpool")}
        </Text>
        <ScrollView ref={spoolChipsScrollRef} horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.spoolChips}>
            {orderedSpools.map((spool) => {
              const active = spool.id === selectedSpoolId;
              return (
                <Pressable
                  key={spool.id}
                  testID={`spool-chip-${spool.id}`}
                  accessibilityRole="button"
                  onPress={() => {
                    userChoseCustomRef.current = false;
                    setSelectedSpoolId(spool.id);
                  }}
                  style={[
                    styles.spoolChip,
                    {
                      backgroundColor: active ? palette.accentSoft : palette.surface,
                      borderColor: active ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.colorDot,
                      { backgroundColor: spool.colorHex, borderColor: palette.borderStrong },
                    ]}
                  />
                  <Text
                    style={[
                      styles.spoolChipText,
                      { color: active ? palette.accentText : palette.text },
                    ]}
                  >
                    {`${spool.brand} ${spool.material} (${spool.remainingGrams}g)`}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              testID="spool-chip-custom"
              accessibilityRole="button"
              onPress={() => {
                userChoseCustomRef.current = true;
                setSelectedSpoolId(null);
              }}
              style={[
                styles.spoolChip,
                {
                  backgroundColor: selectedSpoolId === null ? palette.accentSoft : palette.surface,
                  borderColor: selectedSpoolId === null ? palette.accent : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.spoolChipText,
                  { color: selectedSpoolId === null ? palette.accentText : palette.textSecondary },
                ]}
              >
                {t("calc.customPriceUnit", { symbol: currencySymbol })}
              </Text>
            </Pressable>
          </View>
        </ScrollView>

        {/* Immediate Spool Coverage Traffic Light */}
        {selectedSpool && breakdown.spoolCoverage.status === "sufficient" ? (
          <View
            testID="coverage-badge"
            style={[
              styles.coverageBanner,
              { backgroundColor: palette.healthySoft, borderColor: palette.healthy },
            ]}
          >
            <Text style={[styles.coverageText, { color: palette.healthy }]}>
              {t("calc.coverageOk", {
                spool: `${selectedSpool.brand} ${selectedSpool.material}`,
                available: breakdown.spoolCoverage.availableGrams,
                needed: Math.round(breakdown.spoolCoverage.neededGrams),
              })}
            </Text>
          </View>
        ) : selectedSpool && breakdown.spoolCoverage.status === "insufficient" ? (
          <View
            testID="coverage-badge"
            style={[
              styles.coverageBanner,
              { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
            ]}
          >
            <Text style={[styles.coverageText, { color: palette.danger }]}>
              {t("calc.coverageShort", {
                spool: `${selectedSpool.brand} ${selectedSpool.material}`,
                shortfall: Math.round(breakdown.spoolCoverage.shortfallGrams),
                available: breakdown.spoolCoverage.availableGrams,
              })}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Core Slicer Inputs — compact 2x2 so Cost Result fits above fold on 360x640 */}
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {!selectedSpool ? (
          <View style={styles.field}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>
              {`${t("calc.pricePerKg")} (${currencySymbol})`}
            </Text>
            <TextInput
              testID="input-calc-custom-price"
              value={customPricePerKgStr}
              onChangeText={setCustomPricePerKgStr}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
              ]}
            />
          </View>
        ) : null}

        <View style={styles.row2}>
          <View style={styles.col}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>
              {t("calc.filamentGrams")}
            </Text>
            <TextInput
              testID="input-calc-grams"
              value={gramsStr}
              onChangeText={setGramsStr}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
              ]}
            />
          </View>
          <View style={styles.col}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>{t("calc.quantity")}</Text>
            <TextInput
              testID="input-calc-qty"
              value={quantityStr}
              onChangeText={setQuantityStr}
              keyboardType="numeric"
              style={[
                styles.input,
                { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
              ]}
            />
          </View>
        </View>

        <View style={styles.row2}>
          <View style={styles.col}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>{t("calc.hours")}</Text>
            <TextInput
              testID="input-calc-hours"
              value={hoursStr}
              onChangeText={setHoursStr}
              keyboardType="numeric"
              style={[
                styles.input,
                { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
              ]}
            />
          </View>
          <View style={styles.col}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>{t("calc.minutes")}</Text>
            <TextInput
              testID="input-calc-minutes"
              value={minutesStr}
              onChangeText={setMinutesStr}
              keyboardType="numeric"
              style={[
                styles.input,
                { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Live Result Summary + Stacked Breakdown Chart */}
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <View style={styles.resultStrip}>
          <View style={[styles.resultTile, { backgroundColor: palette.inputBg, borderColor: palette.border }]}>
            <Text style={[styles.resultLabel, { color: palette.textMuted }]}>{t("calc.totalCost")}</Text>
            <Text testID="result-total-cost" style={[styles.resultValue, { color: palette.text }]}>
              {formatCurrency(breakdown.totalCost, currency)}
            </Text>
          </View>
          <View
            style={[
              styles.resultTile,
              { backgroundColor: palette.accentSoft, borderColor: palette.accent },
            ]}
          >
            <Text style={[styles.resultLabel, { color: palette.accentText }]}>
              {t("calc.suggestedPrice")}
            </Text>
            <Text
              testID="result-suggested-price"
              style={[styles.resultValue, { color: palette.accentText }]}
            >
              {formatCurrency(breakdown.suggestedTotalPrice, currency)}
            </Text>
          </View>
        </View>

        <Text testID="result-profit-line" style={[styles.profitLine, { color: palette.healthy }]}>
          {t("calc.profitSummary", {
            profit: formatCurrency(breakdown.netProfit, currency),
            margin: breakdown.effectiveMarginPercent,
          })}
        </Text>

        <CostBreakdownChart
          breakdown={breakdown}
          currency={currency}
          palette={palette}
          labels={{
            title: t("calc.breakdownTitle"),
            empty: t("calc.breakdownEmpty"),
            filament: t("calc.partFilament"),
            electricity: t("calc.partElectricity"),
            machine: t("calc.partMachine"),
            extras: t("calc.partExtras"),
          }}
        />
      </View>

      {/* Collapsible Advanced Cost Parameters */}
      <Pressable
        testID="btn-toggle-advanced"
        accessibilityRole="button"
        onPress={() => setShowAdvanced((v) => !v)}
        style={[
          styles.accordionHeader,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.accordionTitle, { color: palette.textSecondary }]}>
          {t("calc.advancedToggle")}
        </Text>
        <Text style={[styles.accordionArrow, { color: palette.accentText }]}>
          {showAdvanced ? "▲" : "▼"}
        </Text>
      </Pressable>

      {showAdvanced ? (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.row2}>
            <View style={styles.col}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>{t("calc.failureRate")}</Text>
              <TextInput
                value={failureRateStr}
                onChangeText={setFailureRateStr}
                keyboardType="decimal-pad"
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>
            <View style={styles.col}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>{t("calc.markupRate")}</Text>
              <TextInput
                value={markupStr}
                onChangeText={setMarkupStr}
                keyboardType="decimal-pad"
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>
          </View>

          <View style={styles.row2}>
            <View style={styles.col}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>{t("calc.watts")}</Text>
              <TextInput
                value={wattsStr}
                onChangeText={setWattsStr}
                keyboardType="numeric"
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>
            <View style={styles.col}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>
                {`${t("calc.kwhRate")} (${currencySymbol})`}
              </Text>
              <TextInput
                value={kwhRateStr}
                onChangeText={setKwhRateStr}
                keyboardType="decimal-pad"
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>
              {`${t("calc.machineRate")} (${currencySymbol})`}
            </Text>
            <TextInput
              value={machineRateStr}
              onChangeText={setMachineRateStr}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
              ]}
            />
          </View>

          <View style={styles.row2}>
            <View style={styles.col}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>
                {`${t("calc.laborLabel")} (${currencySymbol})`}
              </Text>
              <TextInput
                testID="input-calc-labor"
                value={laborStr}
                onChangeText={setLaborStr}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>
            <View style={styles.col}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>
                {`${t("calc.hardwareLabel")} (${currencySymbol})`}
              </Text>
              <TextInput
                testID="input-calc-hardware"
                value={hardwareStr}
                onChangeText={setHardwareStr}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>
          </View>
        </View>
      ) : null}

      {/* Optional Part Name + Log & Quote Actions */}
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <View style={styles.field}>
          <Text style={[styles.label, { color: palette.textSecondary }]}>{t("calc.jobName")}</Text>
          <TextInput
            testID="input-calc-jobname"
            value={jobName}
            onChangeText={setJobName}
            placeholder={t("calc.jobPlaceholder")}
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
            ]}
          />
        </View>

        <View style={styles.statusToggleRow}>
          {(["completed", "failed"] as const).map((statusOption) => {
            const active = printStatus === statusOption;
            // High-contrast solid fill for both light and dark modes (>= 5.4:1 against #FFFFFF)
            const activeColor = statusOption === "completed" ? "#0F766E" : "#B91C1C";
            return (
              <Pressable
                key={statusOption}
                accessibilityRole="button"
                onPress={() => setPrintStatus(statusOption)}
                style={[
                  styles.statusChip,
                  {
                    backgroundColor: active ? activeColor : palette.inputBg,
                    borderColor: active ? activeColor : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusChipText,
                    { color: active ? "#FFFFFF" : palette.textSecondary },
                  ]}
                >
                  {t(`jobStatus.${statusOption}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {savedToast ? (
          <View
            testID="calc-saved-toast"
            style={[
              styles.toastBanner,
              { backgroundColor: palette.healthySoft, borderColor: palette.healthy },
            ]}
          >
            <Text style={[styles.toastText, { color: palette.healthy }]}>{savedToast}</Text>
          </View>
        ) : null}

        <Pressable
          testID="btn-log-print"
          accessibilityRole="button"
          disabled={!canLog}
          onPress={handleLog}
          style={[
            styles.primaryBtn,
            { backgroundColor: canLog ? palette.accent : palette.borderStrong },
          ]}
        >
          <Text style={styles.primaryBtnText}>
            {selectedSpool ? t("calc.logAndDeductAction") : t("calc.logPrintAction")}
          </Text>
        </Pressable>

        <Pressable
          testID="btn-generate-quote"
          accessibilityRole="button"
          disabled={!canLog}
          onPress={() =>
            onOpenQuote({
              jobName: jobName.trim() || t("calc.defaultJobName"),
              materialLabel: selectedSpool ? selectedSpool.material : t("calc.customMaterialLabel"),
              colorName: selectedSpool ? selectedSpool.colorName : "",
              quantity,
              unitPrice: breakdown.suggestedUnitPrice,
              totalPrice: breakdown.suggestedTotalPrice,
              currency,
              estimatedPrintMinutes: printMinutes * quantity,
            })
          }
          style={[
            styles.secondaryBtn,
            { backgroundColor: palette.inputBg, borderColor: palette.borderStrong },
          ]}
        >
          <Text style={[styles.secondaryBtnText, { color: palette.text }]}>
            {t("calc.generateQuoteAction")}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 10,
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  spoolChips: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 2,
  },
  spoolChip: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  colorDot: {
    width: 13,
    height: 13,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  spoolChipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  coverageBanner: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  coverageText: {
    fontSize: 13,
    fontWeight: "700",
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  field: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
  },
  input: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 15,
    fontWeight: "600",
  },
  row2: {
    flexDirection: "row",
    gap: 10,
  },
  col: {
    flex: 1,
    gap: 5,
  },
  resultStrip: {
    flexDirection: "row",
    gap: 10,
  },
  resultTile: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
    gap: 3,
  },
  resultLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  resultValue: {
    fontSize: 20,
    fontWeight: "800",
  },
  profitLine: {
    fontSize: 13,
    fontWeight: "700",
  },
  accordionHeader: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  accordionTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  accordionArrow: {
    fontSize: 13,
    fontWeight: "800",
  },
  statusToggleRow: {
    flexDirection: "row",
    gap: 8,
  },
  statusChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  statusChipText: {
    fontSize: 13,
    fontWeight: "700",
  },
  toastBanner: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  toastText: {
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  primaryBtn: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryBtn: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
