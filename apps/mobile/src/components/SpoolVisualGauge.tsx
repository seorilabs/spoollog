import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { SpoolHealthStatus } from "@seorilabs/product-core";
import type { ThemePalette } from "../theme/tokens";

export function SpoolReelIcon({
  colorHex,
  size = 44,
  palette,
}: {
  colorHex: string;
  size?: number;
  palette: ThemePalette;
}) {
  const innerSize = Math.round(size * 0.42);
  const coreSize = Math.round(size * 0.2);
  return (
    <View
      accessible={false}
      style={[
        styles.reelOuter,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colorHex,
          borderColor: palette.borderStrong,
        },
      ]}
    >
      <View
        style={[
          styles.reelHub,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
            backgroundColor: palette.surface,
            borderColor: palette.borderStrong,
          },
        ]}
      >
        <View
          style={{
            width: coreSize,
            height: coreSize,
            borderRadius: coreSize / 2,
            backgroundColor: palette.bg,
          }}
        />
      </View>
    </View>
  );
}

export function getHealthColor(status: SpoolHealthStatus, palette: ThemePalette): {
  fg: string;
  bg: string;
} {
  switch (status) {
    case "healthy":
      return { fg: palette.healthy, bg: palette.healthySoft };
    case "low":
      return { fg: palette.warning, bg: palette.warningSoft };
    case "critical":
    case "empty":
      return { fg: palette.danger, bg: palette.dangerSoft };
  }
}

export function SpoolRemainingGauge({
  percent,
  status,
  statusLabel,
  palette,
}: {
  percent: number;
  status: SpoolHealthStatus;
  statusLabel: string;
  palette: ThemePalette;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const colors = getHealthColor(status, palette);

  return (
    <View style={styles.gaugeWrapper}>
      <View
        style={[styles.track, { backgroundColor: palette.inputBg, borderColor: palette.border }]}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: clamped }}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${clamped}%`,
              backgroundColor: colors.fg,
            },
          ]}
        />
      </View>
      <View style={[styles.statusBadge, { backgroundColor: colors.bg }]}>
        <Text style={[styles.statusText, { color: colors.fg }]}>{statusLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  reelOuter: {
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  reelHub: {
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  gaugeWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  track: {
    flex: 1,
    height: 10,
    borderRadius: 999,
    overflow: "hidden",
    borderWidth: 1,
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 0,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
