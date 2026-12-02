import { parseBackupEnvelope } from "@seorilabs/app-core";
import { CURRENCY_CONFIGS, MATERIAL_PRESETS } from "./presets";
import { DEFAULT_CALCULATOR_DEFAULTS, createInitialSpoolLogState } from "./spool";
import type {
  CalculatorDefaults,
  CurrencyCode,
  FilamentMaterial,
  PrintJob,
  Spool,
  SpoolLogState,
} from "./types";

export const SPOOL_LOG_STORAGE_KEY = "spoollog.state.v1";
export const SPOOL_LOG_APP_SLUG = "spoollog";

const VALID_MATERIALS = new Set<string>(MATERIAL_PRESETS.map((item) => item.id));
const VALID_CURRENCIES = new Set<string>(Object.keys(CURRENCY_CONFIGS));

function sanitizeDefaults(raw: unknown): CalculatorDefaults {
  if (typeof raw !== "object" || raw === null) {
    return { ...DEFAULT_CALCULATOR_DEFAULTS };
  }
  const obj = raw as Partial<CalculatorDefaults>;
  return {
    currency:
      typeof obj.currency === "string" && VALID_CURRENCIES.has(obj.currency)
        ? (obj.currency as CurrencyCode)
        : DEFAULT_CALCULATOR_DEFAULTS.currency,
    electricityRatePerKwh:
      typeof obj.electricityRatePerKwh === "number" &&
      Number.isFinite(obj.electricityRatePerKwh) &&
      obj.electricityRatePerKwh >= 0
        ? obj.electricityRatePerKwh
        : DEFAULT_CALCULATOR_DEFAULTS.electricityRatePerKwh,
    printerWatts:
      typeof obj.printerWatts === "number" &&
      Number.isFinite(obj.printerWatts) &&
      obj.printerWatts >= 0
        ? obj.printerWatts
        : DEFAULT_CALCULATOR_DEFAULTS.printerWatts,
    machineRatePerHour:
      typeof obj.machineRatePerHour === "number" &&
      Number.isFinite(obj.machineRatePerHour) &&
      obj.machineRatePerHour >= 0
        ? obj.machineRatePerHour
        : DEFAULT_CALCULATOR_DEFAULTS.machineRatePerHour,
    failureRatePercent:
      typeof obj.failureRatePercent === "number" &&
      Number.isFinite(obj.failureRatePercent) &&
      obj.failureRatePercent >= 0
        ? obj.failureRatePercent
        : DEFAULT_CALCULATOR_DEFAULTS.failureRatePercent,
    markupPercent:
      typeof obj.markupPercent === "number" &&
      Number.isFinite(obj.markupPercent) &&
      obj.markupPercent >= 0
        ? obj.markupPercent
        : DEFAULT_CALCULATOR_DEFAULTS.markupPercent,
    lowStockThresholdPercent:
      typeof obj.lowStockThresholdPercent === "number" &&
      Number.isFinite(obj.lowStockThresholdPercent) &&
      obj.lowStockThresholdPercent >= 5 &&
      obj.lowStockThresholdPercent <= 90
        ? obj.lowStockThresholdPercent
        : DEFAULT_CALCULATOR_DEFAULTS.lowStockThresholdPercent,
  };
}

function isSpoolRecord(raw: unknown): raw is Spool {
  if (typeof raw !== "object" || raw === null) {
    return false;
  }
  const item = raw as Partial<Spool>;
  return (
    typeof item.id === "string" &&
    typeof item.brand === "string" &&
    typeof item.material === "string" &&
    VALID_MATERIALS.has(item.material) &&
    typeof item.colorName === "string" &&
    typeof item.initialWeightGrams === "number" &&
    typeof item.remainingGrams === "number"
  );
}

function isPrintJobRecord(raw: unknown): raw is PrintJob {
  if (typeof raw !== "object" || raw === null) {
    return false;
  }
  const item = raw as Partial<PrintJob>;
  return (
    typeof item.id === "string" &&
    typeof item.jobName === "string" &&
    typeof item.filamentGrams === "number" &&
    typeof item.totalCost === "number" &&
    (item.status === "completed" || item.status === "failed")
  );
}

export function serializeSpoolLogState(state: SpoolLogState): string {
  return JSON.stringify(state);
}

export function deserializeSpoolLogState(raw: string | null): SpoolLogState {
  if (!raw) {
    return createInitialSpoolLogState();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return createInitialSpoolLogState();
  }

  if (typeof parsed !== "object" || parsed === null) {
    return createInitialSpoolLogState();
  }

  const candidate = parsed as Partial<SpoolLogState>;
  const spools: Spool[] = Array.isArray(candidate.spools)
    ? candidate.spools.filter(isSpoolRecord).map((spool) => ({
        ...spool,
        material: spool.material as FilamentMaterial,
        colorHex: typeof spool.colorHex === "string" ? spool.colorHex : "#F97316",
        diameterMm: spool.diameterMm === 2.85 ? 2.85 : 1.75,
        tareWeightGrams: Number.isFinite(spool.tareWeightGrams) ? Math.max(0, spool.tareWeightGrams) : 200,
        pricePaid: Number.isFinite(spool.pricePaid) ? Math.max(0, spool.pricePaid) : 20,
        currency:
          typeof spool.currency === "string" && VALID_CURRENCIES.has(spool.currency)
            ? (spool.currency as CurrencyCode)
            : "USD",
        storageStatus:
          spool.storageStatus === "dry" ||
          spool.storageStatus === "open" ||
          spool.storageStatus === "damp"
            ? spool.storageStatus
            : "dry",
        notes: typeof spool.notes === "string" ? spool.notes : "",
        archived: Boolean(spool.archived),
        createdAtIso: typeof spool.createdAtIso === "string" ? spool.createdAtIso : "",
        updatedAtIso: typeof spool.updatedAtIso === "string" ? spool.updatedAtIso : "",
      }))
    : [];

  const printJobs: PrintJob[] = Array.isArray(candidate.printJobs)
    ? candidate.printJobs.filter(isPrintJobRecord).map((job) => ({
        id: job.id,
        jobName: job.jobName,
        spoolId: typeof job.spoolId === "string" ? job.spoolId : null,
        spoolBrand: typeof job.spoolBrand === "string" ? job.spoolBrand : "Custom",
        spoolMaterial:
          typeof job.spoolMaterial === "string" &&
          (job.spoolMaterial === "CUSTOM" || VALID_MATERIALS.has(job.spoolMaterial))
            ? (job.spoolMaterial as FilamentMaterial | "CUSTOM")
            : "CUSTOM",
        spoolColorName: typeof job.spoolColorName === "string" ? job.spoolColorName : "",
        spoolColorHex: typeof job.spoolColorHex === "string" ? job.spoolColorHex : "#64748B",
        filamentGrams: Number.isFinite(job.filamentGrams) ? Math.max(0, job.filamentGrams) : 0,
        printMinutes: Number.isFinite(job.printMinutes) ? Math.max(0, job.printMinutes) : 0,
        quantity: Number.isFinite(job.quantity) && job.quantity >= 1 ? Math.round(job.quantity) : 1,
        status: job.status,
        totalCost: Number.isFinite(job.totalCost) ? Math.max(0, job.totalCost) : 0,
        suggestedPrice: Number.isFinite(job.suggestedPrice) ? Math.max(0, job.suggestedPrice) : 0,
        currency:
          typeof job.currency === "string" && VALID_CURRENCIES.has(job.currency)
            ? (job.currency as CurrencyCode)
            : "USD",
        notes: typeof job.notes === "string" ? job.notes : "",
        createdAtIso: typeof job.createdAtIso === "string" ? job.createdAtIso : "",
      }))
    : [];

  return {
    schemaVersion: 1,
    spools,
    printJobs,
    defaults: sanitizeDefaults(candidate.defaults),
    unlimitedSpoolsUnlocked: Boolean(candidate.unlimitedSpoolsUnlocked),
  };
}

export function parseSpoolLogBackupJson(rawJson: string): SpoolLogState {
  const envelope = parseBackupEnvelope<Record<string, string>>(rawJson, SPOOL_LOG_APP_SLUG);
  const rawState = envelope.payload[SPOOL_LOG_STORAGE_KEY];
  if (typeof rawState !== "string") {
    throw new Error("Backup envelope does not contain SpoolLog state");
  }
  return deserializeSpoolLogState(rawState);
}
