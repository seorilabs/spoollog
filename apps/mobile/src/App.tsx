import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  SPOOL_LOG_APP_SLUG,
  SPOOL_LOG_STORAGE_KEY,
  addSpool,
  calibrateSpoolByGrossWeight,
  createInitialSpoolLogState,
  deletePrintJob,
  deleteSpool,
  deserializeSpoolLogState,
  loadSampleSpools,
  logPrintJob,
  serializeSpoolLogState,
  toggleArchiveSpool,
  unlockUnlimitedSpools,
  updateSpool,
  type CalculatorDefaults,
  type PrintCostBreakdown,
  type PrintJob,
  type PrintJobStatus,
  type Spool,
  type SpoolInput,
  type SpoolLogState,
} from "@seorilabs/product-core";
import { CalibrateScaleModal } from "./components/CalibrateScaleModal";
import { ConfirmModal } from "./components/ConfirmModal";
import { QuoteModal } from "./components/QuoteModal";
import { SpoolFormModal } from "./components/SpoolFormModal";
import { createTranslator, detectDeviceLocale } from "./i18n";
import { PlatformBannerSlot, usePlatformBootstrap } from "./platform/runtime";
import { CalculatorScreen, type QuoteDraftPayload } from "./screens/CalculatorScreen";
import { HistoryScreen } from "./screens/HistoryScreen";
import { SettingsModal } from "./screens/SettingsModal";
import { SpoolsScreen } from "./screens/SpoolsScreen";
import { resolvePalette } from "./theme/tokens";

type ActiveTab = "spools" | "cost" | "log";

// Single-slot modal state guarantees zero stacked <Modal> instances across iOS, Android, and Web.
type ActiveModal =
  | null
  | { type: "spoolForm"; editing: Spool | null }
  | { type: "scale"; spool: Spool }
  | { type: "quote"; draft: QuoteDraftPayload }
  | { type: "settings" }
  | { type: "rewarded"; kind: "unlimited" | "quote"; pendingDraft?: QuoteDraftPayload }
  | { type: "deleteSpool"; spool: Spool }
  | { type: "deleteJob"; job: PrintJob; restoreWeight: boolean };

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function TabIcon({ id, color }: { id: ActiveTab; color: string }) {
  if (id === "spools") {
    return (
      <View style={[styles.iconSpoolOuter, { borderColor: color }]}>
        <View style={[styles.iconSpoolInner, { backgroundColor: color }]} />
      </View>
    );
  }
  if (id === "cost") {
    return (
      <View style={styles.iconBars}>
        <View style={[styles.iconBar, { height: 7, backgroundColor: color }]} />
        <View style={[styles.iconBar, { height: 12, backgroundColor: color }]} />
        <View style={[styles.iconBar, { height: 9, backgroundColor: color }]} />
      </View>
    );
  }
  return (
    <View style={styles.iconLines}>
      <View style={[styles.iconLine, { width: 13, backgroundColor: color }]} />
      <View style={[styles.iconLine, { width: 10, backgroundColor: color }]} />
      <View style={[styles.iconLine, { width: 13, backgroundColor: color }]} />
    </View>
  );
}

export function App() {
  const colorScheme = useColorScheme();
  const palette = useMemo(() => resolvePalette(colorScheme), [colorScheme]);
  const locale = useMemo(() => detectDeviceLocale(), []);
  const t = useMemo(() => createTranslator(locale), [locale]);

  const appSlug = process.env.EXPO_PUBLIC_APP_SLUG || SPOOL_LOG_APP_SLUG;
  const privacyPolicyUrl =
    process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL || "https://www.seorilabs.com/privacy/";

  const [state, setState] = useState<SpoolLogState>(createInitialSpoolLogState);
  const [activeTab, setActiveTab] = useState<ActiveTab>("spools");
  const [preselectedCalcSpoolId, setPreselectedCalcSpoolId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [quoteUnlockedInSession, setQuoteUnlockedInSession] = useState(false);

  const hydratedRef = useRef(false);
  const persistQueueRef = useRef<Promise<void>>(Promise.resolve());
  const lastPersistedJsonRef = useRef<string | null>(null);

  const foundation = usePlatformBootstrap({
    appSlug,
    onHydrate: async (storage) => {
      const raw = await storage.getString(SPOOL_LOG_STORAGE_KEY);
      const hydrated = deserializeSpoolLogState(raw);
      hydratedRef.current = true;
      lastPersistedJsonRef.current = serializeSpoolLogState(hydrated);
      setState(hydrated);
    },
  });

  // Pure state updater; side-effect persistence runs serialized inside useEffect below.
  const commitState = useCallback((updater: (prev: SpoolLogState) => SpoolLogState) => {
    setState(updater);
  }, []);

  useEffect(() => {
    if (!foundation.ready || !hydratedRef.current) {
      return;
    }
    const serialized = serializeSpoolLogState(state);
    if (serialized === lastPersistedJsonRef.current) {
      return;
    }
    lastPersistedJsonRef.current = serialized;
    persistQueueRef.current = persistQueueRef.current
      .catch(() => undefined)
      .then(() => foundation.storage.setString(SPOOL_LOG_STORAGE_KEY, serialized));
  }, [foundation.ready, foundation.storage, state]);

  const handleSaveSpool = useCallback(
    (input: SpoolInput) => {
      const nowIso = new Date().toISOString();
      const editing = activeModal?.type === "spoolForm" ? activeModal.editing : null;
      if (editing) {
        commitState((prev) => updateSpool(prev, editing.id, input, nowIso));
      } else {
        commitState((prev) => addSpool(prev, input, createId("spool"), nowIso));
        void foundation.recordCoreTaskCompleted("interstitial_task_complete");
      }
      setActiveModal(null);
    },
    [activeModal, commitState, foundation],
  );

  const handleLoadSamples = useCallback(() => {
    const nowIso = new Date().toISOString();
    commitState((prev) => loadSampleSpools(prev, nowIso));
  }, [commitState]);

  const handleApplyCalibration = useCallback(
    (spoolId: string, grossWeightGrams: number) => {
      const nowIso = new Date().toISOString();
      commitState((prev) => calibrateSpoolByGrossWeight(prev, spoolId, grossWeightGrams, nowIso).state);
      setActiveModal(null);
      void foundation.recordCoreTaskCompleted("interstitial_task_complete");
    },
    [commitState, foundation],
  );

  const handleLogPrint = useCallback(
    (params: {
      jobName: string;
      spoolId: string | null;
      filamentGrams: number;
      printMinutes: number;
      quantity: number;
      status: PrintJobStatus;
      breakdown: PrintCostBreakdown;
    }) => {
      const nowIso = new Date().toISOString();
      commitState((prev) =>
        logPrintJob(prev, {
          id: createId("job"),
          ...params,
          nowIso,
        }),
      );
      void foundation.recordCoreTaskCompleted("interstitial_task_complete");
    },
    [commitState, foundation],
  );

  const handleOpenQuoteRequest = useCallback(
    (draft: QuoteDraftPayload) => {
      if (quoteUnlockedInSession) {
        setActiveModal({ type: "quote", draft });
        return;
      }
      setActiveModal({ type: "rewarded", kind: "quote", pendingDraft: draft });
    },
    [quoteUnlockedInSession],
  );

  const handleConfirmRewarded = useCallback(async () => {
    if (activeModal?.type !== "rewarded") {
      return;
    }
    const { kind, pendingDraft } = activeModal;
    setActiveModal(null);
    const placement = kind === "unlimited" ? "rewarded_unlimited_spools" : "rewarded_quote_export";
    const result = await foundation.showRewardedUnlock(placement);
    if (result?.rewarded) {
      if (kind === "unlimited") {
        commitState((prev) => unlockUnlimitedSpools(prev));
      } else if (kind === "quote") {
        setQuoteUnlockedInSession(true);
        if (pendingDraft) {
          setActiveModal({ type: "quote", draft: pendingDraft });
        }
      }
    }
  }, [activeModal, commitState, foundation]);

  const handleSaveDefaults = useCallback(
    (nextDefaults: CalculatorDefaults) => {
      commitState((prev) => ({ ...prev, defaults: nextDefaults }));
    },
    [commitState],
  );

  const handleImportBackup = useCallback(
    (restoredState: SpoolLogState) => {
      commitState(() => restoredState);
    },
    [commitState],
  );

  const handleDeleteAll = useCallback(async () => {
    await persistQueueRef.current.catch(() => undefined);
    await foundation.clearAllLocalData();
    const emptyState = createInitialSpoolLogState();
    lastPersistedJsonRef.current = serializeSpoolLogState(emptyState);
    setState(emptyState);
    setPreselectedCalcSpoolId(null);
    setQuoteUnlockedInSession(false);
    setActiveModal(null);
  }, [foundation]);

  const clearPreselect = useCallback(() => {
    setPreselectedCalcSpoolId(null);
  }, []);

  if (!foundation.ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.root, { backgroundColor: palette.bg }]} edges={["top", "bottom"]}>
        <StatusBar style={palette.mode === "dark" ? "light" : "dark"} />

        {/* Header */}
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <View style={styles.brandGroup}>
            <View style={[styles.brandDot, { backgroundColor: palette.accent }]} />
            <View style={{ flexShrink: 1 }}>
              <Text style={[styles.appTitle, { color: palette.text }]}>{t("app.title")}</Text>
              <Text style={[styles.appTagline, { color: palette.textMuted }]} numberOfLines={1}>
                {t("app.tagline")}
              </Text>
            </View>
          </View>
          <Pressable
            testID="btn-open-settings"
            accessibilityRole="button"
            onPress={() => setActiveModal({ type: "settings" })}
            style={[
              styles.settingsBtn,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.settingsBtnText, { color: palette.textSecondary }]}>
              {t("home.settingsButton")}
            </Text>
          </Pressable>
        </View>

        {/* Keep all three tabs mounted so unsaved calculator inputs survive tab switches */}
        <View style={styles.content}>
          <View style={[styles.tabPane, activeTab !== "spools" && styles.tabPaneHidden]}>
            <SpoolsScreen
              state={state}
              t={t}
              palette={palette}
              onAddSpool={() => setActiveModal({ type: "spoolForm", editing: null })}
              onLoadSamples={handleLoadSamples}
              onEditSpool={(spool) => setActiveModal({ type: "spoolForm", editing: spool })}
              onCalibrateSpool={(spool) => setActiveModal({ type: "scale", spool })}
              onUseInCalculator={(spool) => {
                setPreselectedCalcSpoolId(spool.id);
                setActiveTab("cost");
              }}
              onUnlockUnlimited={() => setActiveModal({ type: "rewarded", kind: "unlimited" })}
            />
          </View>
          <View style={[styles.tabPane, activeTab !== "cost" && styles.tabPaneHidden]}>
            <CalculatorScreen
              state={state}
              preselectedSpoolId={preselectedCalcSpoolId}
              onConsumedPreselect={clearPreselect}
              t={t}
              palette={palette}
              onLogPrint={handleLogPrint}
              onOpenQuote={handleOpenQuoteRequest}
            />
          </View>
          <View style={[styles.tabPane, activeTab !== "log" && styles.tabPaneHidden]}>
            <HistoryScreen
              state={state}
              t={t}
              palette={palette}
              onOpenCalculator={() => setActiveTab("cost")}
              onRequestDeleteJob={(job) =>
                setActiveModal({
                  type: "deleteJob",
                  job,
                  restoreWeight: Boolean(job.spoolId),
                })
              }
            />
          </View>
        </View>

        {/* Bottom Navigation Bar with icons + labels */}
        <View
          style={[
            styles.tabBar,
            { backgroundColor: palette.surface, borderTopColor: palette.border },
          ]}
        >
          {(
            [
              { id: "spools", label: t("tabs.spools") },
              { id: "cost", label: t("tabs.cost") },
              { id: "log", label: t("tabs.log") },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            const fg = active ? palette.accentText : palette.textMuted;
            return (
              <Pressable
                key={tab.id}
                testID={`tab-${tab.id}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setActiveTab(tab.id)}
                style={[
                  styles.tabItem,
                  active
                    ? { backgroundColor: palette.accentSoft, borderColor: palette.accent }
                    : { borderColor: "transparent" },
                ]}
              >
                <TabIcon id={tab.id} color={fg} />
                <Text style={[styles.tabLabel, { color: fg }]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Adaptive Banner separated cleanly below nav bar to prevent mis-taps */}
        <PlatformBannerSlot
          canRequestAds={foundation.consent.canRequestAds}
          backgroundColor={palette.bg}
          dividerColor={palette.borderStrong}
        />

        {/* Single-slot Modal Outlet */}
        <SpoolFormModal
          visible={activeModal?.type === "spoolForm"}
          editingSpool={activeModal?.type === "spoolForm" ? activeModal.editing : null}
          defaultCurrency={state.defaults.currency}
          t={t}
          palette={palette}
          onSave={handleSaveSpool}
          onToggleArchive={(spool) => {
            try {
              commitState((prev) => toggleArchiveSpool(prev, spool.id, new Date().toISOString()));
              setActiveModal(null);
            } catch {
              setActiveModal({ type: "rewarded", kind: "unlimited" });
            }
          }}
          onDelete={(spool) => setActiveModal({ type: "deleteSpool", spool })}
          onClose={() => setActiveModal(null)}
        />

        <CalibrateScaleModal
          visible={activeModal?.type === "scale"}
          spool={activeModal?.type === "scale" ? activeModal.spool : null}
          t={t}
          palette={palette}
          onApply={handleApplyCalibration}
          onClose={() => setActiveModal(null)}
        />

        <QuoteModal
          visible={activeModal?.type === "quote"}
          jobName={activeModal?.type === "quote" ? activeModal.draft.jobName : ""}
          materialLabel={activeModal?.type === "quote" ? activeModal.draft.materialLabel : "PLA"}
          colorName={activeModal?.type === "quote" ? activeModal.draft.colorName : ""}
          quantity={activeModal?.type === "quote" ? activeModal.draft.quantity : 1}
          unitPrice={activeModal?.type === "quote" ? activeModal.draft.unitPrice : 0}
          totalPrice={activeModal?.type === "quote" ? activeModal.draft.totalPrice : 0}
          currency={activeModal?.type === "quote" ? activeModal.draft.currency : state.defaults.currency}
          estimatedPrintMinutes={
            activeModal?.type === "quote" ? activeModal.draft.estimatedPrintMinutes : 0
          }
          locale={locale}
          t={t}
          palette={palette}
          onBeforeShare={() => foundation.suppressNextAppOpen(5_000)}
          onClose={() => setActiveModal(null)}
        />

        <SettingsModal
          visible={activeModal?.type === "settings"}
          defaults={state.defaults}
          privacyPolicyUrl={privacyPolicyUrl}
          isPrivacyOptionsRequired={foundation.consent.isPrivacyOptionsRequired}
          t={t}
          palette={palette}
          onSaveDefaults={handleSaveDefaults}
          onOpenPrivacyOptions={() => void foundation.openPrivacyOptions()}
          onExportBackup={async () => {
            await foundation.exportLocalBackup();
          }}
          onImportBackupState={handleImportBackup}
          onConfirmDeleteAll={handleDeleteAll}
          onClose={() => setActiveModal(null)}
        />

        <ConfirmModal
          visible={activeModal?.type === "rewarded"}
          title={
            activeModal?.type === "rewarded" && activeModal.kind === "unlimited"
              ? t("rewarded.unlimitedTitle")
              : t("rewarded.quoteTitle")
          }
          body={
            activeModal?.type === "rewarded" && activeModal.kind === "unlimited"
              ? t("rewarded.unlimitedBody")
              : t("rewarded.quoteBody")
          }
          confirmLabel={t("rewarded.watchAction")}
          cancelLabel={t("settings.cancel")}
          onConfirm={() => void handleConfirmRewarded()}
          onCancel={() => setActiveModal(null)}
          palette={palette}
        />

        <ConfirmModal
          visible={activeModal?.type === "deleteSpool"}
          title={t("spools.deleteConfirmTitle")}
          body={t("spools.deleteConfirmBody", {
            name:
              activeModal?.type === "deleteSpool"
                ? `${activeModal.spool.brand} ${activeModal.spool.material}`
                : "",
          })}
          confirmLabel={t("settings.deleteConfirmAction")}
          cancelLabel={t("settings.cancel")}
          destructive
          onConfirm={() => {
            if (activeModal?.type === "deleteSpool") {
              commitState((prev) => deleteSpool(prev, activeModal.spool.id));
            }
            setActiveModal(null);
          }}
          onCancel={() => setActiveModal(null)}
          palette={palette}
        />

        <ConfirmModal
          visible={activeModal?.type === "deleteJob"}
          title={t("log.deleteConfirmTitle")}
          body={t("log.deleteConfirmBody", {
            name: activeModal?.type === "deleteJob" ? activeModal.job.jobName : "",
          })}
          confirmLabel={t("settings.deleteConfirmAction")}
          cancelLabel={t("settings.cancel")}
          destructive
          checkboxLabel={
            activeModal?.type === "deleteJob" && activeModal.job.spoolId
              ? t("log.restoreWeightCheckbox", { grams: activeModal.job.filamentGrams })
              : undefined
          }
          checkboxChecked={activeModal?.type === "deleteJob" ? activeModal.restoreWeight : false}
          onToggleCheckbox={() => {
            setActiveModal((prev) =>
              prev?.type === "deleteJob" ? { ...prev, restoreWeight: !prev.restoreWeight } : prev,
            );
          }}
          onConfirm={() => {
            if (activeModal?.type === "deleteJob") {
              commitState((prev) =>
                deletePrintJob(prev, activeModal.job.id, {
                  restoreSpoolWeight: activeModal.restoreWeight,
                  nowIso: new Date().toISOString(),
                }),
              );
            }
            setActiveModal(null);
          }}
          onCancel={() => setActiveModal(null)}
          palette={palette}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  brandGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  brandDot: {
    width: 10,
    height: 26,
    borderRadius: 5,
  },
  appTitle: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  appTagline: {
    fontSize: 12,
    fontWeight: "500",
  },
  settingsBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  settingsBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  content: {
    flex: 1,
  },
  tabPane: {
    flex: 1,
  },
  tabPaneHidden: {
    display: "none",
  },
  tabBar: {
    flexDirection: "row",
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    flex: 1,
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    paddingVertical: 6,
    gap: 4,
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    textAlign: "center",
  },
  iconSpoolOuter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  iconSpoolInner: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  iconBars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 2,
    height: 13,
  },
  iconBar: {
    width: 3,
    borderRadius: 1,
  },
  iconLines: {
    gap: 2.5,
    justifyContent: "center",
  },
  iconLine: {
    height: 2,
    borderRadius: 1,
  },
});

export default App;
