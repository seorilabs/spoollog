import React from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  formatCurrency,
  type CurrencyCode,
  type PrintCostBreakdown,
} from "@seorilabs/product-core";
import type { ThemePalette } from "../theme/tokens";

export interface CostChartLabels {
  title: string;
  empty: string;
  filament: string;
  electricity: string;
  machine: string;
  extras: string;
}

export function CostBreakdownChart({
  breakdown,
  currency,
  labels,
  palette,
}: {
  breakdown: PrintCostBreakdown;
  currency: CurrencyCode;
  labels: CostChartLabels;
  palette: ThemePalette;
}) {
  const hasCost = breakdown.unitCost > 0;
  const segments = [
    {
      key: "filament",
      label: labels.filament,
      share: breakdown.costShares.filament,
      amount: breakdown.filamentCost,
      color: palette.chartFilament,
    },
    {
      key: "electricity",
      label: labels.electricity,
      share: breakdown.costShares.electricity,
      amount: breakdown.electricityCost,
      color: palette.chartElectricity,
    },
    {
      key: "machine",
      label: labels.machine,
      share: breakdown.costShares.machine,
      amount: breakdown.machineCost,
      color: palette.chartMachine,
    },
    {
      key: "extras",
      label: labels.extras,
      share: breakdown.costShares.extras,
      amount: breakdown.extrasCost,
      color: palette.chartExtras,
    },
  ];

  const accessibilitySummary = hasCost
    ? segments
        .map((seg) => `${seg.label} ${seg.share}% (${formatCurrency(seg.amount, currency)})`)
        .join(", ")
    : labels.empty;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={`${labels.title}: ${accessibilitySummary}`}
    >
      <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>{labels.title}</Text>

      <View
        style={[
          styles.stackedTrack,
          { backgroundColor: palette.inputBg, borderColor: palette.border },
        ]}
      >
        {hasCost
          ? segments.map((seg) =>
              seg.share > 0 ? (
                <View
                  key={seg.key}
                  style={[
                    styles.segment,
                    {
                      flexGrow: seg.share,
                      backgroundColor: seg.color,
                    },
                  ]}
                />
              ) : null,
            )
          : null}
      </View>

      {!hasCost ? (
        <Text style={[styles.emptyHint, { color: palette.textMuted }]}>{labels.empty}</Text>
      ) : null}

      <View style={styles.legendGrid}>
        {segments.map((seg) => (
          <View
            key={seg.key}
            style={[
              styles.legendItem,
              { backgroundColor: palette.inputBg, borderColor: palette.border },
            ]}
          >
            <View style={styles.legendHeader}>
              <View style={[styles.dot, { backgroundColor: seg.color }]} />
              <Text style={[styles.legendLabel, { color: palette.textSecondary }]}>
                {seg.label}
              </Text>
            </View>
            <View style={styles.legendValues}>
              <Text style={[styles.legendAmount, { color: palette.text }]}>
                {formatCurrency(seg.amount, currency)}
              </Text>
              <Text style={[styles.legendShare, { color: palette.textMuted }]}>
                {hasCost && seg.share > 0 ? `${seg.share.toFixed(1)}%` : "0%"}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  stackedTrack: {
    height: 16,
    borderRadius: 999,
    borderWidth: 1,
    overflow: "hidden",
    flexDirection: "row",
  },
  segment: {
    height: "100%",
  },
  emptyHint: {
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 17,
  },
  legendGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  legendItem: {
    flexBasis: "47%",
    flexGrow: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
  },
  legendHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 999,
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: "600",
    flexShrink: 1,
  },
  legendValues: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  legendAmount: {
    fontSize: 14,
    fontWeight: "700",
  },
  legendShare: {
    fontSize: 12,
    fontWeight: "600",
  },
});
