export interface ThemePalette {
  mode: "dark" | "light";
  bg: string;
  surface: string;
  surfaceElevated: string;
  inputBg: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentPressed: string;
  accentSoft: string;
  accentText: string;
  healthy: string;
  healthySoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  chartFilament: string;
  chartElectricity: string;
  chartMachine: string;
  chartExtras: string;
  backdrop: string;
}

export const DARK_PALETTE: ThemePalette = {
  mode: "dark",
  bg: "#12151A",
  surface: "#1B2028",
  surfaceElevated: "#232A35",
  inputBg: "#14181F",
  border: "#2B3340",
  borderStrong: "#4B5563",
  text: "#F8FAFC",
  textSecondary: "#CBD5E1",
  textMuted: "#94A3B8",
  accent: "#C2410C",
  accentPressed: "#9A3412",
  accentSoft: "rgba(249, 115, 22, 0.18)",
  accentText: "#FB923C",
  healthy: "#2DD4BF",
  healthySoft: "rgba(20, 184, 166, 0.16)",
  warning: "#FBBF24",
  warningSoft: "rgba(245, 158, 11, 0.16)",
  danger: "#F87171",
  dangerSoft: "rgba(239, 68, 68, 0.18)",
  chartFilament: "#F97316",
  chartElectricity: "#EAB308",
  chartMachine: "#38BDF8",
  chartExtras: "#A855F7",
  backdrop: "rgba(5, 8, 13, 0.80)",
};

export const LIGHT_PALETTE: ThemePalette = {
  mode: "light",
  bg: "#F4F6F9",
  surface: "#FFFFFF",
  surfaceElevated: "#F8FAFC",
  inputBg: "#F1F5F9",
  border: "#D5DDE8",
  borderStrong: "#94A3B8",
  text: "#0F172A",
  textSecondary: "#334155",
  textMuted: "#526075",
  accent: "#C2410C",
  accentPressed: "#9A3412",
  accentSoft: "rgba(194, 65, 12, 0.12)",
  accentText: "#9A3412",
  healthy: "#115E59",
  healthySoft: "rgba(17, 94, 89, 0.12)",
  warning: "#92400E",
  warningSoft: "rgba(217, 119, 6, 0.15)",
  danger: "#B91C1C",
  dangerSoft: "rgba(185, 28, 28, 0.12)",
  chartFilament: "#C2410C",
  chartElectricity: "#A16207",
  chartMachine: "#0369A1",
  chartExtras: "#7E22CE",
  backdrop: "rgba(15, 23, 42, 0.58)",
};

export function resolvePalette(scheme: string | null | undefined): ThemePalette {
  return scheme === "light" ? LIGHT_PALETTE : DARK_PALETTE;
}
