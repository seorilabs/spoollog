import type {
  ColorSwatch,
  CurrencyCode,
  CurrencyConfig,
  FilamentMaterial,
  MaterialPreset,
  TarePreset,
} from "./types";

export const MATERIAL_PRESETS: readonly MaterialPreset[] = [
  {
    id: "PLA",
    label: "PLA",
    densityGPerCm3: 1.24,
    nozzleTempRangeC: [195, 220],
    bedTempRangeC: [50, 65],
    typicalPricePerKgUsd: 20,
  },
  {
    id: "PLA+",
    label: "PLA+",
    densityGPerCm3: 1.24,
    nozzleTempRangeC: [205, 225],
    bedTempRangeC: [55, 65],
    typicalPricePerKgUsd: 23,
  },
  {
    id: "PETG",
    label: "PETG",
    densityGPerCm3: 1.27,
    nozzleTempRangeC: [230, 250],
    bedTempRangeC: [70, 85],
    typicalPricePerKgUsd: 24,
  },
  {
    id: "ABS",
    label: "ABS",
    densityGPerCm3: 1.04,
    nozzleTempRangeC: [240, 265],
    bedTempRangeC: [95, 110],
    typicalPricePerKgUsd: 25,
  },
  {
    id: "ASA",
    label: "ASA",
    densityGPerCm3: 1.07,
    nozzleTempRangeC: [245, 265],
    bedTempRangeC: [95, 110],
    typicalPricePerKgUsd: 29,
  },
  {
    id: "TPU",
    label: "TPU 95A",
    densityGPerCm3: 1.21,
    nozzleTempRangeC: [220, 240],
    bedTempRangeC: [40, 60],
    typicalPricePerKgUsd: 32,
  },
  {
    id: "NYLON",
    label: "Nylon (PA)",
    densityGPerCm3: 1.14,
    nozzleTempRangeC: [255, 285],
    bedTempRangeC: [80, 100],
    typicalPricePerKgUsd: 45,
  },
  {
    id: "PETG-CF",
    label: "PETG-CF",
    densityGPerCm3: 1.29,
    nozzleTempRangeC: [245, 270],
    bedTempRangeC: [75, 90],
    typicalPricePerKgUsd: 38,
  },
  {
    id: "SILK-PLA",
    label: "Silk PLA",
    densityGPerCm3: 1.24,
    nozzleTempRangeC: [205, 225],
    bedTempRangeC: [55, 65],
    typicalPricePerKgUsd: 26,
  },
] as const;

export function getMaterialPreset(material: FilamentMaterial): MaterialPreset {
  return MATERIAL_PRESETS.find((preset) => preset.id === material) ?? MATERIAL_PRESETS[0]!;
}

export const TARE_PRESETS: readonly TarePreset[] = [
  { id: "bambu-reusable", label: "Bambu Lab Reusable", tareGrams: 250 },
  { id: "bambu-cardboard", label: "Bambu Lab Cardboard", tareGrams: 210 },
  { id: "prusament", label: "Prusament", tareGrams: 201 },
  { id: "esun-cardboard", label: "eSUN Cardboard", tareGrams: 160 },
  { id: "esun-plastic", label: "eSUN Plastic", tareGrams: 230 },
  { id: "overture-cardboard", label: "Overture Cardboard", tareGrams: 180 },
  { id: "polymaker-cardboard", label: "Polymaker Cardboard", tareGrams: 140 },
  { id: "sunlu-plastic", label: "Sunlu Plastic", tareGrams: 195 },
  { id: "generic-1kg", label: "Generic 1kg", tareGrams: 200 },
] as const;

export const COLOR_SWATCHES: readonly ColorSwatch[] = [
  { name: "Matte Black", hex: "#1F2937" },
  { name: "Glacier White", hex: "#F1F5F9" },
  { name: "Signal Orange", hex: "#F97316" },
  { name: "Cobalt Blue", hex: "#2563EB" },
  { name: "Forest Green", hex: "#16A34A" },
  { name: "Crimson Red", hex: "#DC2626" },
  { name: "Warm Gray", hex: "#78716C" },
  { name: "Solar Yellow", hex: "#EAB308" },
  { name: "Silk Gold", hex: "#D97706" },
  { name: "Workshop Teal", hex: "#0D9488" },
  { name: "Electric Violet", hex: "#7C3AED" },
  { name: "Natural Clear", hex: "#CBD5E1" },
] as const;

export const CURRENCY_CONFIGS: Readonly<Record<CurrencyCode, CurrencyConfig>> = {
  USD: { code: "USD", symbol: "$", decimals: 2, label: "USD ($)" },
  EUR: { code: "EUR", symbol: "€", decimals: 2, label: "EUR (€)" },
  GBP: { code: "GBP", symbol: "£", decimals: 2, label: "GBP (£)" },
  KRW: { code: "KRW", symbol: "₩", decimals: 0, label: "KRW (₩)" },
  JPY: { code: "JPY", symbol: "¥", decimals: 0, label: "JPY (¥)" },
  CAD: { code: "CAD", symbol: "C$", decimals: 2, label: "CAD (C$)" },
  AUD: { code: "AUD", symbol: "A$", decimals: 2, label: "AUD (A$)" },
  PLN: { code: "PLN", symbol: "zł", decimals: 2, label: "PLN (zł)" },
  BRL: { code: "BRL", symbol: "R$", decimals: 2, label: "BRL (R$)" },
  TRY: { code: "TRY", symbol: "₺", decimals: 2, label: "TRY (₺)" },
};

export const CURRENCY_LIST: readonly CurrencyConfig[] = Object.values(CURRENCY_CONFIGS);

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const config = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;
  const isNegative = safeAmount < 0;
  const absValue = Math.abs(safeAmount);
  const rounded = config.decimals === 0 ? Math.round(absValue) : Number(absValue.toFixed(2));

  const formatted = rounded.toLocaleString("en-US", {
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  });

  return `${isNegative ? "-" : ""}${config.symbol}${formatted}`;
}
