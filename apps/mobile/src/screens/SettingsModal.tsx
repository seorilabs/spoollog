import React, { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CURRENCY_CONFIGS,
  CURRENCY_LIST,
  parseSpoolLogBackupJson,
  type CalculatorDefaults,
  type CurrencyCode,
  type SpoolLogState,
} from "@seorilabs/product-core";
import type { ThemePalette } from "../theme/tokens";

export function SettingsModal({
  visible,
  defaults,
  privacyPolicyUrl,
  isPrivacyOptionsRequired,
  t,
  palette,
  onSaveDefaults,
  onOpenPrivacyOptions,
  onExportBackup,
  onImportBackupState,
  onConfirmDeleteAll,
  onClose,
}: {
  visible: boolean;
  defaults: CalculatorDefaults;
  privacyPolicyUrl: string;
  isPrivacyOptionsRequired: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
  palette: ThemePalette;
  onSaveDefaults: (next: CalculatorDefaults) => void;
  onOpenPrivacyOptions: () => void;
  onExportBackup: () => Promise<void>;
  onImportBackupState: (nextState: SpoolLogState) => void;
  onConfirmDeleteAll: () => Promise<void>;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [currency, setCurrency] = useState<CurrencyCode>(defaults.currency);
  const [kwhRate, setKwhRate] = useState(String(defaults.electricityRatePerKwh));
  const [watts, setWatts] = useState(String(defaults.printerWatts));
  const [machineRate, setMachineRate] = useState(String(defaults.machineRatePerHour));
  const [failureRate, setFailureRate] = useState(String(defaults.failureRatePercent));
  const [markup, setMarkup] = useState(String(defaults.markupPercent));
  const [lowThreshold, setLowThreshold] = useState(String(defaults.lowStockThresholdPercent));
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [backupJsonText, setBackupJsonText] = useState("");
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (confirmDeleteOpen || restoreOpen) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 40);
    }
  }, [confirmDeleteOpen, restoreOpen]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setCurrency(defaults.currency);
    setKwhRate(String(defaults.electricityRatePerKwh));
    setWatts(String(defaults.printerWatts));
    setMachineRate(String(defaults.machineRatePerHour));
    setFailureRate(String(defaults.failureRatePercent));
    setMarkup(String(defaults.markupPercent));
    setLowThreshold(String(defaults.lowStockThresholdPercent));
  }, [defaults, visible]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setStatusMessage(null);
    setRestoreError(null);
    setRestoreOpen(false);
    setConfirmDeleteOpen(false);
  }, [visible]);

  if (!visible) {
    return null;
  }

  const currencySymbol = CURRENCY_CONFIGS[currency]?.symbol ?? "$";

  const parseNum = (s: string, fallback: number) => {
    const num = Number(s.replace(",", ".").trim());
    return Number.isFinite(num) && num >= 0 ? num : fallback;
  };

  const handleSave = () => {
    onSaveDefaults({
      currency,
      electricityRatePerKwh: parseNum(kwhRate, defaults.electricityRatePerKwh),
      printerWatts: parseNum(watts, defaults.printerWatts),
      machineRatePerHour: parseNum(machineRate, defaults.machineRatePerHour),
      failureRatePercent: parseNum(failureRate, defaults.failureRatePercent),
      markupPercent: parseNum(markup, defaults.markupPercent),
      lowStockThresholdPercent: Math.min(
        90,
        Math.max(5, Math.round(parseNum(lowThreshold, defaults.lowStockThresholdPercent))),
      ),
    });
    setStatusMessage(t("settings.savedNotice"));
  };

  const handleRestore = () => {
    try {
      const nextState = parseSpoolLogBackupJson(backupJsonText);
      onImportBackupState(nextState);
      setBackupJsonText("");
      setRestoreError(null);
      setRestoreOpen(false);
      setStatusMessage(t("settings.restoredNotice"));
    } catch {
      setRestoreError(t("settings.restoreInvalid"));
    }
  };

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <Pressable
          style={[styles.backdrop, { backgroundColor: palette.backdrop }]}
          onPress={onClose}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.sheet, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <View style={styles.header}>
              <Text style={[styles.title, { color: palette.text }]}>{t("settings.title")}</Text>
              <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeBtn}>
                <Text style={[styles.closeText, { color: palette.textMuted }]}>{t("settings.close")}</Text>
              </Pressable>
            </View>

            <ScrollView
              ref={scrollRef}
              contentContainerStyle={[
                styles.body,
                { paddingBottom: Math.max(30, insets.bottom + 20) },
              ]}
              keyboardShouldPersistTaps="handled"
            >
              <View
                style={[styles.offlinePill, { backgroundColor: palette.inputBg, borderColor: palette.border }]}
              >
                <Text style={[styles.offlineText, { color: palette.healthy }]}>
                  {t("common.offlineBadge")}
                </Text>
              </View>

              <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
                {t("settings.defaultsSection")}
              </Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipRow}>
                  {CURRENCY_LIST.map((item) => {
                    const active = item.code === currency;
                    return (
                      <Pressable
                        key={item.code}
                        testID={`currency-chip-${item.code}`}
                        accessibilityRole="button"
                        onPress={() => setCurrency(item.code)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? palette.accent : palette.inputBg,
                            borderColor: active ? palette.accent : palette.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? "#FFFFFF" : palette.textSecondary },
                          ]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>

              <View style={styles.row2}>
                <View style={styles.col}>
                  <Text style={[styles.label, { color: palette.textMuted }]}>
                    {`${t("calc.kwhRate")} (${currencySymbol})`}
                  </Text>
                  <TextInput
                    value={kwhRate}
                    onChangeText={setKwhRate}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                </View>
                <View style={styles.col}>
                  <Text style={[styles.label, { color: palette.textMuted }]}>{t("calc.watts")}</Text>
                  <TextInput
                    value={watts}
                    onChangeText={setWatts}
                    keyboardType="numeric"
                    style={[
                      styles.input,
                      { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.row2}>
                <View style={styles.col}>
                  <Text style={[styles.label, { color: palette.textMuted }]}>
                    {`${t("calc.machineRate")} (${currencySymbol})`}
                  </Text>
                  <TextInput
                    value={machineRate}
                    onChangeText={setMachineRate}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                </View>
                <View style={styles.col}>
                  <Text style={[styles.label, { color: palette.textMuted }]}>{t("calc.markupRate")}</Text>
                  <TextInput
                    value={markup}
                    onChangeText={setMarkup}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.row2}>
                <View style={styles.col}>
                  <Text style={[styles.label, { color: palette.textMuted }]}>{t("calc.failureRate")}</Text>
                  <TextInput
                    value={failureRate}
                    onChangeText={setFailureRate}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                </View>
                <View style={styles.col}>
                  <Text style={[styles.label, { color: palette.textMuted }]}>
                    {t("settings.lowStockPct")}
                  </Text>
                  <TextInput
                    value={lowThreshold}
                    onChangeText={setLowThreshold}
                    keyboardType="numeric"
                    style={[
                      styles.input,
                      { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                </View>
              </View>

              <Pressable
                testID="btn-save-defaults"
                accessibilityRole="button"
                onPress={handleSave}
                style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
              >
                <Text style={styles.primaryBtnText}>{t("settings.saveDefaults")}</Text>
              </Pressable>

              {statusMessage ? (
                <Text testID="settings-status-notice" style={[styles.statusNotice, { color: palette.healthy }]}>
                  {statusMessage}
                </Text>
              ) : null}

              <Text style={[styles.sectionTitle, { color: palette.textSecondary, marginTop: 8 }]}>
                {t("settings.dataSection")}
              </Text>

              {isPrivacyOptionsRequired ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={onOpenPrivacyOptions}
                  style={[styles.menuBtn, { backgroundColor: palette.inputBg, borderColor: palette.border }]}
                >
                  <Text style={[styles.menuBtnText, { color: palette.text }]}>
                    {t("settings.privacyOptions")}
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                testID="btn-export-backup"
                accessibilityRole="button"
                onPress={async () => {
                  await onExportBackup();
                  setStatusMessage(t("settings.exportedNotice"));
                }}
                style={[styles.menuBtn, { backgroundColor: palette.inputBg, borderColor: palette.border }]}
              >
                <Text style={[styles.menuBtnText, { color: palette.text }]}>
                  {t("settings.exportBackup")}
                </Text>
              </Pressable>

              <Pressable
                testID="btn-toggle-restore"
                accessibilityRole="button"
                onPress={() => setRestoreOpen((v) => !v)}
                style={[styles.menuBtn, { backgroundColor: palette.inputBg, borderColor: palette.border }]}
              >
                <Text style={[styles.menuBtnText, { color: palette.text }]}>
                  {t("settings.restoreBackup")}
                </Text>
              </Pressable>

              {restoreOpen ? (
                <View style={[styles.restoreBox, { backgroundColor: palette.inputBg, borderColor: palette.border }]}>
                  <TextInput
                    testID="input-restore-json"
                    multiline
                    numberOfLines={4}
                    value={backupJsonText}
                    onChangeText={setBackupJsonText}
                    placeholder={t("settings.restorePlaceholder")}
                    placeholderTextColor={palette.textMuted}
                    style={[styles.restoreInput, { color: palette.text, borderColor: palette.border }]}
                  />
                  {restoreError ? (
                    <Text testID="restore-error-text" style={[styles.errorText, { color: palette.danger }]}>
                      {restoreError}
                    </Text>
                  ) : null}
                  <Pressable
                    testID="btn-apply-restore"
                    accessibilityRole="button"
                    onPress={handleRestore}
                    style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
                  >
                    <Text style={styles.primaryBtnText}>{t("settings.restoreApply")}</Text>
                  </Pressable>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                onPress={() => void Linking.openURL(privacyPolicyUrl)}
                style={[styles.menuBtn, { backgroundColor: palette.inputBg, borderColor: palette.border }]}
              >
                <Text style={[styles.menuBtnText, { color: palette.text }]}>
                  {t("settings.privacyPolicy")}
                </Text>
              </Pressable>

              {/* Inline destructive confirmation inside Settings sheet — avoids stacked Modal on iOS */}
              {!confirmDeleteOpen ? (
                <Pressable
                  testID="btn-delete-all-data"
                  accessibilityRole="button"
                  onPress={() => setConfirmDeleteOpen(true)}
                  style={[
                    styles.menuBtn,
                    { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                  ]}
                >
                  <Text style={[styles.menuBtnText, { color: palette.danger, fontWeight: "700" }]}>
                    {t("settings.deleteAll")}
                  </Text>
                </Pressable>
              ) : (
                <View
                  testID="inline-delete-all-confirm"
                  style={[
                    styles.dangerPanel,
                    { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                  ]}
                >
                  <Text style={[styles.dangerTitle, { color: palette.text }]}>
                    {t("settings.deleteConfirmTitle")}
                  </Text>
                  <Text style={[styles.dangerBody, { color: palette.textSecondary }]}>
                    {t("settings.deleteConfirmBody")}
                  </Text>
                  <View style={styles.row2}>
                    <Pressable
                      testID="btn-cancel-delete-all"
                      accessibilityRole="button"
                      onPress={() => setConfirmDeleteOpen(false)}
                      style={[
                        styles.confirmBtn,
                        { backgroundColor: palette.surface, borderColor: palette.border },
                      ]}
                    >
                      <Text style={[styles.menuBtnText, { color: palette.textSecondary }]}>
                        {t("settings.cancel")}
                      </Text>
                    </Pressable>
                    <Pressable
                      testID="btn-confirm-delete-all"
                      accessibilityRole="button"
                      onPress={() => void onConfirmDeleteAll()}
                      style={[
                        styles.confirmBtn,
                        { backgroundColor: "#B91C1C", borderColor: "#B91C1C" },
                      ]}
                    >
                      <Text style={styles.primaryBtnText}>{t("settings.deleteConfirmAction")}</Text>
                    </Pressable>
                  </View>
                </View>
              )}

              <Text style={[styles.supportText, { color: palette.textMuted }]}>
                {t("settings.support")}
              </Text>
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    maxHeight: "90%",
    paddingTop: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  closeBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  closeText: {
    fontSize: 14,
    fontWeight: "600",
  },
  body: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    gap: 10,
  },
  offlinePill: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  offlineText: {
    fontSize: 12,
    fontWeight: "700",
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 13,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  row2: {
    flexDirection: "row",
    gap: 10,
  },
  col: {
    flex: 1,
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
  },
  input: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: "600",
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  statusNotice: {
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  menuBtn: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  menuBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  restoreBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  restoreInput: {
    minHeight: 88,
    borderRadius: 8,
    borderWidth: 1,
    padding: 10,
    fontSize: 12,
    textAlignVertical: "top",
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
  },
  dangerPanel: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  dangerTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  dangerBody: {
    fontSize: 13,
    lineHeight: 18,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  supportText: {
    fontSize: 12,
    textAlign: "center",
    marginTop: 4,
  },
});
