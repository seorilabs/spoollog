export type FilamentMaterial =
  | "PLA"
  | "PLA+"
  | "PETG"
  | "ABS"
  | "ASA"
  | "TPU"
  | "NYLON"
  | "PETG-CF"
  | "SILK-PLA";

export type FilamentDiameterMm = 1.75 | 2.85;

export type StorageStatus = "dry" | "open" | "damp";

export type SpoolHealthStatus = "healthy" | "low" | "critical" | "empty";

export type CurrencyCode =
  | "USD"
  | "EUR"
  | "GBP"
  | "KRW"
  | "JPY"
  | "CAD"
  | "AUD"
  | "PLN"
  | "BRL"
  | "TRY";

export interface MaterialPreset {
  id: FilamentMaterial;
  label: string;
  densityGPerCm3: number;
  nozzleTempRangeC: [number, number];
  bedTempRangeC: [number, number];
  typicalPricePerKgUsd: number;
}

export interface TarePreset {
  id: string;
  label: string;
  tareGrams: number;
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  decimals: 0 | 2;
  label: string;
}

export interface SpoolInput {
  brand: string;
  material: FilamentMaterial;
  colorName: string;
  colorHex: string;
  diameterMm: FilamentDiameterMm;
  initialWeightGrams: number;
  remainingGrams: number;
  tareWeightGrams: number;
  pricePaid: number;
  currency: CurrencyCode;
  storageStatus: StorageStatus;
  notes?: string;
}

export interface Spool extends SpoolInput {
  id: string;
  notes: string;
  archived: boolean;
  isSample?: boolean;
  createdAtIso: string;
  updatedAtIso: string;
}

export type PrintJobStatus = "completed" | "failed";

export interface PrintCostInput {
  jobName: string;
  filamentGrams: number;
  printMinutes: number;
  pricePerKg: number;
  failureRatePercent: number;
  printerWatts: number;
  electricityRatePerKwh: number;
  machineRatePerHour: number;
  laborCost: number;
  hardwareCost: number;
  markupPercent: number;
  quantity: number;
  currency?: CurrencyCode;
}

export interface CostShares {
  filament: number;
  electricity: number;
  machine: number;
  extras: number;
}

export interface SpoolCoverage {
  status: "sufficient" | "insufficient" | "no_spool";
  neededGrams: number;
  availableGrams: number;
  shortfallGrams: number;
}

export interface PrintCostBreakdown {
  effectiveFilamentGrams: number;
  filamentCost: number;
  electricityCost: number;
  machineCost: number;
  extrasCost: number;
  unitCost: number;
  totalCost: number;
  suggestedUnitPrice: number;
  suggestedTotalPrice: number;
  netProfit: number;
  effectiveMarginPercent: number;
  costShares: CostShares;
  spoolCoverage: SpoolCoverage;
}

export interface PrintJob {
  id: string;
  jobName: string;
  spoolId: string | null;
  spoolBrand: string;
  spoolMaterial: FilamentMaterial | "CUSTOM";
  spoolColorName: string;
  spoolColorHex: string;
  filamentGrams: number;
  printMinutes: number;
  quantity: number;
  status: PrintJobStatus;
  totalCost: number;
  suggestedPrice: number;
  currency: CurrencyCode;
  notes: string;
  createdAtIso: string;
}

export interface CalculatorDefaults {
  currency: CurrencyCode;
  electricityRatePerKwh: number;
  printerWatts: number;
  machineRatePerHour: number;
  failureRatePercent: number;
  markupPercent: number;
  lowStockThresholdPercent: number;
}

export interface SpoolLogState {
  schemaVersion: 1;
  spools: Spool[];
  printJobs: PrintJob[];
  defaults: CalculatorDefaults;
  unlimitedSpoolsUnlocked: boolean;
}
