import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  FREE_ACTIVE_SPOOL_LIMIT,
  MATERIAL_PRESETS,
  calculatePricePerKg,
  calculateRemainingLengthMeters,
  calculateRemainingPercent,
  canAddActiveSpool,
  filterSpools,
  formatCurrency,
  getInventorySummary,
  getSpoolHealthStatus,
  type FilamentMaterial,
  type Spool,
  type SpoolLogState,
} from "@seorilabs/product-core";
import { SpoolReelIcon, SpoolRemainingGauge } from "../components/SpoolVisualGauge";
import type { ThemePalette } from "../theme/tokens";

export function SpoolsScreen({
  state,
  t,
  palette,
  onAddSpool,
  onLoadSamples,
  onEditSpool,
  onCalibrateSpool,
  onUseInCalculator,
  onUnlockUnlimited,
}: {
  state: SpoolLogState;
  t: (key: string, params?: Record<string, string | number>) => string;
  palette: ThemePalette;
  onAddSpool: () => void;
  onLoadSamples: () => void;
  onEditSpool: (spool: Spool) => void;
  onCalibrateSpool: (spool: Spool) => void;
  onUseInCalculator: (spool: Spool) => void;
  onUnlockUnlimited: () => void;
}) {
  const [selectedMaterial, setSelectedMaterial] = useState<FilamentMaterial | "ALL">("ALL");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [query, setQuery] = useState("");

  const summary = useMemo(
    () => getInventorySummary(state.spools, state.defaults.lowStockThresholdPercent),
    [state.spools, state.defaults.lowStockThresholdPercent],
  );

  const visibleSpools = useMemo(
    () =>
      filterSpools(state.spools, {
        material: selectedMaterial,
        includeArchived,
        query,
      }),
    [state.spools, selectedMaterial, includeArchived, query],
  );

  const atFreeLimit = !canAddActiveSpool(state);
  const totalKgText =
    summary.totalRemainingGrams >= 1000
      ? `${(summary.totalRemainingGrams / 1000).toFixed(2)} kg`
      : `${summary.totalRemainingGrams} g`;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Summary KPI Strip */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.kpiLabel, { color: palette.textMuted }]}>{t("spools.kpiActive")}</Text>
            <Text testID="kpi-active-spools" style={[styles.kpiValue, { color: palette.text }]}>
              {state.unlimitedSpoolsUnlocked
                ? String(summary.activeCount)
                : `${summary.activeCount}/${FREE_ACTIVE_SPOOL_LIMIT}`}
            </Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.kpiLabel, { color: palette.textMuted }]}>{t("spools.kpiWeight")}</Text>
            <Text testID="kpi-total-weight" style={[styles.kpiValue, { color: palette.text }]}>
              {totalKgText}
            </Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.kpiLabel, { color: palette.textMuted }]}>{t("spools.kpiLow")}</Text>
            <Text
              testID="kpi-low-spools"
              style={[
                styles.kpiValue,
                { color: summary.lowStockCount > 0 ? palette.warning : palette.healthy },
              ]}
            >
              {String(summary.lowStockCount)}
            </Text>
          </View>
        </View>

        {atFreeLimit ? (
          <View
            style={[
              styles.limitBanner,
              { backgroundColor: palette.accentSoft, borderColor: palette.accent },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.limitTitle, { color: palette.text }]}>
                {t("spools.limitReachedTitle", { limit: FREE_ACTIVE_SPOOL_LIMIT })}
              </Text>
              <Text style={[styles.limitBody, { color: palette.textSecondary }]}>
                {t("spools.limitReachedBody")}
              </Text>
            </View>
            <Pressable
              testID="btn-unlock-unlimited"
              accessibilityRole="button"
              onPress={onUnlockUnlimited}
              style={[styles.limitBtn, { backgroundColor: palette.accent }]}
            >
              <Text style={styles.limitBtnText}>{t("spools.unlockAction")}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Search + Primary Add CTA + Material Filter */}
        {state.spools.length > 0 ? (
          <View style={styles.filterBlock}>
            <View style={styles.searchActionRow}>
              <TextInput
                testID="input-spool-search"
                value={query}
                onChangeText={setQuery}
                placeholder={t("spools.searchPlaceholder")}
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.searchInput,
                  { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
                ]}
              />
              <Pressable
                testID="btn-add-spool"
                accessibilityRole="button"
                accessibilityLabel={atFreeLimit ? t("spools.unlockAction") : t("spools.addSpoolAction")}
                onPress={atFreeLimit ? onUnlockUnlimited : onAddSpool}
                style={[styles.inlineAddBtn, { backgroundColor: palette.accent }]}
              >
                <Text style={styles.inlineAddBtnText} numberOfLines={1}>
                  {atFreeLimit ? t("spools.unlockAction") : t("spools.addCompactAction")}
                </Text>
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.filterChips}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSelectedMaterial("ALL")}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: selectedMaterial === "ALL" ? palette.accent : palette.surface,
                      borderColor: selectedMaterial === "ALL" ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: selectedMaterial === "ALL" ? "#FFFFFF" : palette.textSecondary },
                    ]}
                  >
                    {t("common.all")}
                  </Text>
                </Pressable>
                {MATERIAL_PRESETS.map((preset) => {
                  const active = selectedMaterial === preset.id;
                  return (
                    <Pressable
                      key={preset.id}
                      accessibilityRole="button"
                      onPress={() => setSelectedMaterial(preset.id)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: active ? palette.accent : palette.surface,
                          borderColor: active ? palette.accent : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          { color: active ? "#FFFFFF" : palette.textSecondary },
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
                {summary.archivedCount > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setIncludeArchived((v) => !v)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: includeArchived ? palette.surfaceElevated : palette.surface,
                        borderColor: includeArchived ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: includeArchived ? palette.accentText : palette.textSecondary },
                      ]}
                    >
                      {`${t("spools.archivedToggle")} (${summary.archivedCount})`}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </ScrollView>
          </View>
        ) : null}

        {/* Empty State or Spool Cards */}
        {state.spools.length === 0 ? (
          <View
            testID="spools-empty-state"
            style={[styles.emptyCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <SpoolReelIcon colorHex="#F97316" size={64} palette={palette} />
            <Text style={[styles.emptyTitle, { color: palette.text }]}>{t("spools.emptyTitle")}</Text>
            <Text style={[styles.emptyBody, { color: palette.textSecondary }]}>
              {t("spools.emptyBody")}
            </Text>
            <Pressable
              testID="btn-add-first-spool"
              accessibilityRole="button"
              onPress={onAddSpool}
              style={[styles.primaryCta, { backgroundColor: palette.accent }]}
            >
              <Text style={styles.primaryCtaText}>{t("spools.addFirstAction")}</Text>
            </Pressable>
            <Pressable
              testID="btn-load-sample-spools"
              accessibilityRole="button"
              onPress={onLoadSamples}
              style={[
                styles.secondaryCta,
                { backgroundColor: palette.inputBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.secondaryCtaText, { color: palette.textSecondary }]}>
                {t("spools.loadDemoAction")}
              </Text>
            </Pressable>
          </View>
        ) : visibleSpools.length === 0 ? (
          <View
            style={[styles.emptyCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <Text style={[styles.emptyTitle, { color: palette.text }]}>{t("spools.noMatchTitle")}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSelectedMaterial("ALL");
                setQuery("");
                setIncludeArchived(false);
              }}
              style={[
                styles.secondaryCta,
                { backgroundColor: palette.inputBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.secondaryCtaText, { color: palette.textSecondary }]}>
                {t("spools.resetFilters")}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.list}>
            {visibleSpools.map((spool) => {
              const percent = calculateRemainingPercent(spool);
              const status = getSpoolHealthStatus(spool, state.defaults.lowStockThresholdPercent);
              const meters = calculateRemainingLengthMeters(
                spool.remainingGrams,
                spool.material,
                spool.diameterMm,
              );
              const pricePerKg = calculatePricePerKg(spool);

              return (
                <View
                  key={spool.id}
                  testID={`spool-card-${spool.id}`}
                  style={[
                    styles.card,
                    {
                      backgroundColor: palette.surface,
                      borderColor: palette.border,
                      opacity: spool.archived ? 0.72 : 1,
                    },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <SpoolReelIcon colorHex={spool.colorHex} size={46} palette={palette} />
                    <View style={styles.cardHeading}>
                      <View style={styles.titleRow}>
                        <Text style={[styles.brandText, { color: palette.text }]} numberOfLines={1}>
                          {spool.brand}
                        </Text>
                        <View style={[styles.tagPill, { backgroundColor: palette.accentSoft }]}>
                          <Text style={[styles.tagText, { color: palette.accentText }]}>
                            {spool.material}
                          </Text>
                        </View>
                        {spool.isSample ? (
                          <View
                            style={[
                              styles.tagPill,
                              { backgroundColor: palette.inputBg, borderWidth: 1, borderColor: palette.border },
                            ]}
                          >
                            <Text style={[styles.tagText, { color: palette.textMuted }]}>
                              {t("spools.demoBadge")}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.subText, { color: palette.textSecondary }]} numberOfLines={1}>
                        {`${spool.colorName} · ${spool.diameterMm}mm · ${t(`storage.${spool.storageStatus}`)}`}
                      </Text>
                    </View>
                  </View>

                  <SpoolRemainingGauge
                    percent={percent}
                    status={status}
                    statusLabel={t(`health.${status}`)}
                    palette={palette}
                  />

                  <View style={styles.metricsRow}>
                    <Text style={[styles.metricStrong, { color: palette.text }]}>
                      {`${spool.remainingGrams}g / ${spool.initialWeightGrams}g (${percent}%)`}
                    </Text>
                    <Text style={[styles.metricMuted, { color: palette.textMuted }]}>
                      {`~${meters}m · ${formatCurrency(pricePerKg, spool.currency)}/kg`}
                    </Text>
                  </View>

                  <View style={styles.cardActions}>
                    <Pressable
                      testID={`btn-weigh-${spool.id}`}
                      accessibilityRole="button"
                      onPress={() => onCalibrateSpool(spool)}
                      style={[
                        styles.actionBtn,
                        { backgroundColor: palette.inputBg, borderColor: palette.border },
                      ]}
                    >
                      <Text style={[styles.actionBtnText, { color: palette.text }]}>
                        {t("spools.weighAction")}
                      </Text>
                    </Pressable>
                    <Pressable
                      testID={`btn-cost-${spool.id}`}
                      accessibilityRole="button"
                      onPress={() => onUseInCalculator(spool)}
                      style={[
                        styles.actionBtn,
                        { backgroundColor: palette.accentSoft, borderColor: palette.accent },
                      ]}
                    >
                      <Text style={[styles.actionBtnText, { color: palette.accentText }]}>
                        {t("spools.costAction")}
                      </Text>
                    </Pressable>
                    <Pressable
                      testID={`btn-edit-${spool.id}`}
                      accessibilityRole="button"
                      onPress={() => onEditSpool(spool)}
                      style={[
                        styles.actionBtn,
                        { backgroundColor: palette.inputBg, borderColor: palette.border },
                      ]}
                    >
                      <Text style={[styles.actionBtnText, { color: palette.textSecondary }]}>
                        {t("common.edit")}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
    gap: 10,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 8,
  },
  kpiCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 2,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  kpiValue: {
    fontSize: 17,
    fontWeight: "800",
  },
  limitBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  limitTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  limitBody: {
    fontSize: 12,
    lineHeight: 16,
  },
  limitBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  limitBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  filterBlock: {
    gap: 8,
  },
  searchActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  inlineAddBtn: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  inlineAddBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  filterChips: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: "700",
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 12,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  emptyBody: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  list: {
    gap: 10,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 9,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardHeading: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  brandText: {
    fontSize: 16,
    fontWeight: "700",
    flexShrink: 1,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 11,
    fontWeight: "700",
  },
  subText: {
    fontSize: 13,
  },
  metricsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 6,
  },
  metricStrong: {
    fontSize: 14,
    fontWeight: "700",
  },
  metricMuted: {
    fontSize: 12,
    fontWeight: "500",
  },
  cardActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  actionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  primaryCta: {
    width: "100%",
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  primaryCtaText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryCta: {
    width: "100%",
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  secondaryCtaText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
