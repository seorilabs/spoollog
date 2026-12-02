import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  formatCurrency,
  formatDurationHoursMinutes,
  getPrintLogSummary,
  type PrintJob,
  type SpoolLogState,
} from "@seorilabs/product-core";
import type { ThemePalette } from "../theme/tokens";

export function HistoryScreen({
  state,
  t,
  palette,
  onOpenCalculator,
  onRequestDeleteJob,
}: {
  state: SpoolLogState;
  t: (key: string, params?: Record<string, string | number>) => string;
  palette: ThemePalette;
  onOpenCalculator: () => void;
  onRequestDeleteJob: (job: PrintJob) => void;
}) {
  const summary = useMemo(() => getPrintLogSummary(state.printJobs), [state.printJobs]);
  const totalCostDisplay = useMemo(() => {
    if (summary.currencies.length === 0) {
      return formatCurrency(0, state.defaults.currency);
    }
    if (summary.currencies.length === 1) {
      const onlyCurrency = summary.currencies[0]!;
      return formatCurrency(summary.costByCurrency[onlyCurrency] ?? 0, onlyCurrency);
    }
    return summary.currencies
      .map((cur) => formatCurrency(summary.costByCurrency[cur] ?? 0, cur))
      .join(" + ");
  }, [summary, state.defaults.currency]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {/* Cumulative Summary Strip */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.kpiLabel, { color: palette.textMuted }]}>{t("log.kpiPrints")}</Text>
          <Text testID="kpi-log-count" style={[styles.kpiValue, { color: palette.text }]}>
            {`${summary.totalJobs} (${summary.successRatePercent}%)`}
          </Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.kpiLabel, { color: palette.textMuted }]}>{t("log.kpiUsed")}</Text>
          <Text style={[styles.kpiValue, { color: palette.text }]}>
            {summary.totalFilamentGrams >= 1000
              ? `${(summary.totalFilamentGrams / 1000).toFixed(2)} kg`
              : `${summary.totalFilamentGrams} g`}
          </Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.kpiLabel, { color: palette.textMuted }]}>{t("log.kpiCost")}</Text>
          <Text style={[styles.kpiValue, { color: palette.accentText }]}>
            {totalCostDisplay}
          </Text>
        </View>
      </View>

      {state.printJobs.length === 0 ? (
        <View
          testID="log-empty-state"
          style={[styles.emptyCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
        >
          <Text style={[styles.emptyTitle, { color: palette.text }]}>{t("log.emptyTitle")}</Text>
          <Text style={[styles.emptyBody, { color: palette.textSecondary }]}>
            {t("log.emptyBody")}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onOpenCalculator}
            style={[styles.primaryCta, { backgroundColor: palette.accent }]}
          >
            <Text style={styles.primaryCtaText}>{t("log.openCalcAction")}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.list}>
          {state.printJobs.map((job) => {
            const isCompleted = job.status === "completed";
            return (
              <View
                key={job.id}
                testID={`job-card-${job.id}`}
                style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
              >
                <View style={styles.cardHeader}>
                  <View
                    style={[
                      styles.colorDot,
                      { backgroundColor: job.spoolColorHex, borderColor: palette.borderStrong },
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.jobTitle, { color: palette.text }]} numberOfLines={1}>
                      {job.jobName}
                    </Text>
                    <Text style={[styles.jobSub, { color: palette.textMuted }]} numberOfLines={1}>
                      {`${job.createdAtIso ? job.createdAtIso.slice(0, 10) : "-"} · ${job.spoolBrand} ${job.spoolMaterial}`}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: isCompleted ? palette.healthySoft : palette.dangerSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        { color: isCompleted ? palette.healthy : palette.danger },
                      ]}
                    >
                      {t(`jobStatus.${job.status}`)}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <Text style={[styles.metricText, { color: palette.textSecondary }]}>
                    {`${job.filamentGrams}g · ${formatDurationHoursMinutes(job.printMinutes)} · ×${job.quantity}`}
                  </Text>
                  <Text style={[styles.priceText, { color: palette.text }]}>
                    {`${formatCurrency(job.totalCost, job.currency)} → ${formatCurrency(job.suggestedPrice, job.currency)}`}
                  </Text>
                </View>

                <View style={styles.footerRow}>
                  <Pressable
                    testID={`btn-delete-job-${job.id}`}
                    accessibilityRole="button"
                    onPress={() => onRequestDeleteJob(job)}
                    style={[
                      styles.deleteBtn,
                      { backgroundColor: palette.inputBg, borderColor: palette.border },
                    ]}
                  >
                    <Text style={[styles.deleteBtnText, { color: palette.danger }]}>
                      {t("common.delete")}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 12,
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
    paddingVertical: 10,
    gap: 4,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  kpiValue: {
    fontSize: 15,
    fontWeight: "800",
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
  list: {
    gap: 10,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  jobTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  jobSub: {
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  metricText: {
    fontSize: 13,
    fontWeight: "600",
  },
  priceText: {
    fontSize: 14,
    fontWeight: "700",
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  deleteBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
});
