import { CURRENCY_CONFIGS } from "./presets";
import type {
  CurrencyCode,
  PrintCostBreakdown,
  PrintCostInput,
  PrintJob,
  PrintJobStatus,
  Spool,
  SpoolCoverage,
  SpoolLogState,
} from "./types";

function nonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function roundToDecimals(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculatePrintCost(
  input: PrintCostInput,
  selectedSpool?: Spool | null,
): PrintCostBreakdown {
  const filamentGrams = nonNegative(input.filamentGrams);
  const printMinutes = nonNegative(input.printMinutes);
  const pricePerKg = nonNegative(input.pricePerKg);
  const failureRatePercent = nonNegative(input.failureRatePercent);
  const printerWatts = nonNegative(input.printerWatts);
  const electricityRatePerKwh = nonNegative(input.electricityRatePerKwh);
  const machineRatePerHour = nonNegative(input.machineRatePerHour);
  const laborCost = nonNegative(input.laborCost);
  const hardwareCost = nonNegative(input.hardwareCost);
  const markupPercent = nonNegative(input.markupPercent);
  const quantity = Math.max(1, Math.round(nonNegative(input.quantity) || 1));
  const currency = input.currency ?? selectedSpool?.currency ?? "USD";
  const decimals = CURRENCY_CONFIGS[currency]?.decimals ?? 2;

  const hours = printMinutes / 60;
  const effectiveFilamentGrams = filamentGrams * (1 + failureRatePercent / 100);
  const rawFilamentCost = (effectiveFilamentGrams * pricePerKg) / 1000;
  const rawElectricityCost = (printerWatts / 1000) * hours * electricityRatePerKwh;
  const rawMachineCost = hours * machineRatePerHour;
  const rawExtrasCost = laborCost + hardwareCost;

  const filamentCost = roundToDecimals(rawFilamentCost, decimals);
  const electricityCost = roundToDecimals(rawElectricityCost, decimals);
  const machineCost = roundToDecimals(rawMachineCost, decimals);
  const extrasCost = roundToDecimals(rawExtrasCost, decimals);

  const unitCost = roundToDecimals(filamentCost + electricityCost + machineCost + extrasCost, decimals);
  const totalCost = roundToDecimals(unitCost * quantity, decimals);
  const suggestedUnitPrice = roundToDecimals(unitCost * (1 + markupPercent / 100), decimals);
  const suggestedTotalPrice = roundToDecimals(suggestedUnitPrice * quantity, decimals);
  const netProfit = roundToDecimals(suggestedTotalPrice - totalCost, decimals);
  const effectiveMarginPercent =
    suggestedTotalPrice > 0 ? Number(((netProfit / suggestedTotalPrice) * 100).toFixed(1)) : 0;

  let costShares = { filament: 0, electricity: 0, machine: 0, extras: 0 };
  if (unitCost > 0) {
    const rawFilament = (filamentCost / unitCost) * 100;
    const rawElectricity = (electricityCost / unitCost) * 100;
    const rawMachine = (machineCost / unitCost) * 100;
    const rawExtras = (extrasCost / unitCost) * 100;

    costShares = {
      filament: Number(rawFilament.toFixed(1)),
      electricity: Number(rawElectricity.toFixed(1)),
      machine: Number(rawMachine.toFixed(1)),
      extras: Number(rawExtras.toFixed(1)),
    };
  }

  const totalFilamentNeeded = filamentGrams * quantity;
  let spoolCoverage: SpoolCoverage;
  if (!selectedSpool) {
    spoolCoverage = {
      status: "no_spool",
      neededGrams: Number(totalFilamentNeeded.toFixed(1)),
      availableGrams: 0,
      shortfallGrams: 0,
    };
  } else {
    const available = Math.max(0, selectedSpool.remainingGrams);
    const shortfall = Math.max(0, totalFilamentNeeded - available);
    spoolCoverage = {
      status: shortfall > 0 ? "insufficient" : "sufficient",
      neededGrams: Number(totalFilamentNeeded.toFixed(1)),
      availableGrams: available,
      shortfallGrams: Number(shortfall.toFixed(1)),
    };
  }

  return {
    effectiveFilamentGrams: Number(effectiveFilamentGrams.toFixed(2)),
    filamentCost,
    electricityCost,
    machineCost,
    extrasCost,
    unitCost,
    totalCost,
    suggestedUnitPrice,
    suggestedTotalPrice,
    netProfit,
    effectiveMarginPercent,
    costShares,
    spoolCoverage,
  };
}

export interface LogPrintJobParams {
  id: string;
  jobName: string;
  spoolId: string | null;
  filamentGrams: number;
  printMinutes: number;
  quantity?: number;
  status: PrintJobStatus;
  breakdown: PrintCostBreakdown;
  currency?: CurrencyCode;
  notes?: string;
  nowIso: string;
}

export function logPrintJob(state: SpoolLogState, params: LogPrintJobParams): SpoolLogState {
  const quantity = Math.max(1, Math.round(params.quantity ?? 1));
  const usedGrams = Math.max(0, Math.round(nonNegative(params.filamentGrams) * quantity));
  const targetSpool = params.spoolId
    ? state.spools.find((item) => item.id === params.spoolId) ?? null
    : null;

  const job: PrintJob = {
    id: params.id,
    jobName: params.jobName.trim() || "Untitled Print",
    spoolId: targetSpool ? targetSpool.id : null,
    spoolBrand: targetSpool ? targetSpool.brand : "Custom",
    spoolMaterial: targetSpool ? targetSpool.material : "CUSTOM",
    spoolColorName: targetSpool ? targetSpool.colorName : "",
    spoolColorHex: targetSpool ? targetSpool.colorHex : "#64748B",
    filamentGrams: usedGrams,
    printMinutes: Math.max(0, Math.round(nonNegative(params.printMinutes) * quantity)),
    quantity,
    status: params.status,
    totalCost: Number(params.breakdown.totalCost.toFixed(2)),
    suggestedPrice: Number(params.breakdown.suggestedTotalPrice.toFixed(2)),
    currency: params.currency ?? targetSpool?.currency ?? state.defaults.currency,
    notes: (params.notes ?? "").trim(),
    createdAtIso: params.nowIso,
  };

  const nextSpools = targetSpool
    ? state.spools.map((item) =>
        item.id === targetSpool.id
          ? {
              ...item,
              remainingGrams: Math.max(0, item.remainingGrams - usedGrams),
              updatedAtIso: params.nowIso,
            }
          : item,
      )
    : state.spools;

  return {
    ...state,
    spools: nextSpools,
    printJobs: [job, ...state.printJobs],
  };
}

export function deletePrintJob(
  state: SpoolLogState,
  jobId: string,
  options: { restoreSpoolWeight?: boolean; nowIso?: string } = {},
): SpoolLogState {
  const targetJob = state.printJobs.find((job) => job.id === jobId);
  if (!targetJob) {
    return state;
  }

  let nextSpools = state.spools;
  if (options.restoreSpoolWeight && targetJob.spoolId) {
    nextSpools = state.spools.map((spool) => {
      if (spool.id !== targetJob.spoolId) {
        return spool;
      }
      const restored = Math.min(
        spool.initialWeightGrams,
        spool.remainingGrams + targetJob.filamentGrams,
      );
      return {
        ...spool,
        remainingGrams: restored,
        updatedAtIso: options.nowIso ?? spool.updatedAtIso,
      };
    });
  }

  return {
    ...state,
    spools: nextSpools,
    printJobs: state.printJobs.filter((job) => job.id !== jobId),
  };
}

export interface PrintLogSummary {
  totalJobs: number;
  completedJobs: number;
  failedJobs: number;
  successRatePercent: number;
  totalFilamentGrams: number;
  totalCost: number;
  totalSuggestedRevenue: number;
  currencies: CurrencyCode[];
  costByCurrency: Partial<Record<CurrencyCode, number>>;
}

export function getPrintLogSummary(jobs: readonly PrintJob[]): PrintLogSummary {
  let completedJobs = 0;
  let failedJobs = 0;
  let totalFilamentGrams = 0;
  let totalCost = 0;
  let totalSuggestedRevenue = 0;
  const costByCurrency: Partial<Record<CurrencyCode, number>> = {};

  for (const job of jobs) {
    if (job.status === "completed") {
      completedJobs += 1;
    } else {
      failedJobs += 1;
    }
    totalFilamentGrams += Math.max(0, job.filamentGrams);
    const safeCost = Math.max(0, job.totalCost);
    totalCost += safeCost;
    totalSuggestedRevenue += Math.max(0, job.suggestedPrice);
    if (safeCost > 0) {
      const cur = job.currency ?? "USD";
      costByCurrency[cur] = Number(((costByCurrency[cur] ?? 0) + safeCost).toFixed(2));
    }
  }

  const totalJobs = jobs.length;
  const successRatePercent = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 0;
  const currencies = Object.keys(costByCurrency) as CurrencyCode[];

  return {
    totalJobs,
    completedJobs,
    failedJobs,
    successRatePercent,
    totalFilamentGrams: Math.round(totalFilamentGrams),
    totalCost: Number(totalCost.toFixed(2)),
    totalSuggestedRevenue: Number(totalSuggestedRevenue.toFixed(2)),
    currencies,
    costByCurrency,
  };
}
