import React, { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  COLOR_SWATCHES,
  MATERIAL_PRESETS,
  TARE_PRESETS,
  getMaterialPreset,
  validateSpoolInput,
  type CurrencyCode,
  type FilamentDiameterMm,
  type FilamentMaterial,
  type Spool,
  type SpoolInput,
  type StorageStatus,
} from "@seorilabs/product-core";
import type { ThemePalette } from "../theme/tokens";

const WEIGHT_PRESETS = [250, 500, 1000, 2000] as const;

export function SpoolFormModal({
  visible,
  editingSpool,
  defaultCurrency,
  t,
  palette,
  onSave,
  onDelete,
  onToggleArchive,
  onClose,
}: {
  visible: boolean;
  editingSpool: Spool | null;
  defaultCurrency: CurrencyCode;
  t: (key: string, params?: Record<string, string | number>) => string;
  palette: ThemePalette;
  onSave: (input: SpoolInput) => void;
  onDelete?: (spool: Spool) => void;
  onToggleArchive?: (spool: Spool) => void;
  onClose: () => void;
}) {
  const [brand, setBrand] = useState("");
  const [material, setMaterial] = useState<FilamentMaterial>("PLA");
  const [colorName, setColorName] = useState("Signal Orange");
  const [colorHex, setColorHex] = useState("#F97316");
  const [diameterMm, setDiameterMm] = useState<FilamentDiameterMm>(1.75);
  const [initialWeightStr, setInitialWeightStr] = useState("1000");
  const [remainingStr, setRemainingStr] = useState("1000");
  const [tareStr, setTareStr] = useState("200");
  const [priceStr, setPriceStr] = useState("22");
  const [storageStatus, setStorageStatus] = useState<StorageStatus>("dry");
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setTouched(false);
    if (editingSpool) {
      setBrand(editingSpool.brand);
      setMaterial(editingSpool.material);
      setColorName(editingSpool.colorName);
      setColorHex(editingSpool.colorHex);
      setDiameterMm(editingSpool.diameterMm);
      setInitialWeightStr(String(editingSpool.initialWeightGrams));
      setRemainingStr(String(editingSpool.remainingGrams));
      setTareStr(String(editingSpool.tareWeightGrams));
      setPriceStr(String(editingSpool.pricePaid));
      setStorageStatus(editingSpool.storageStatus);
      setNotes(editingSpool.notes);
    } else {
      setBrand("");
      setMaterial("PLA");
      setColorName(COLOR_SWATCHES[2]!.name);
      setColorHex(COLOR_SWATCHES[2]!.hex);
      setDiameterMm(1.75);
      setInitialWeightStr("1000");
      setRemainingStr("1000");
      setTareStr("200");
      setPriceStr("22");
      setStorageStatus("dry");
      setNotes("");
    }
  }, [editingSpool, visible]);

  const parsedInput = useMemo<SpoolInput>(() => {
    const parseNum = (s: string) => {
      const normalized = s.replace(",", ".").trim();
      if (normalized.length === 0) {
        return Number.NaN;
      }
      return Number(normalized);
    };
    return {
      brand,
      material,
      colorName,
      colorHex,
      diameterMm,
      initialWeightGrams: parseNum(initialWeightStr),
      remainingGrams: parseNum(remainingStr),
      tareWeightGrams: parseNum(tareStr),
      pricePaid: parseNum(priceStr),
      currency: editingSpool?.currency ?? defaultCurrency,
      storageStatus,
      notes,
    };
  }, [
    brand,
    material,
    colorName,
    colorHex,
    diameterMm,
    initialWeightStr,
    remainingStr,
    tareStr,
    priceStr,
    editingSpool?.currency,
    defaultCurrency,
    storageStatus,
    notes,
  ]);

  const errors = useMemo(() => validateSpoolInput(parsedInput), [parsedInput]);
  const preset = useMemo(() => getMaterialPreset(material), [material]);

  if (!visible) {
    return null;
  }

  const handleSubmit = () => {
    setTouched(true);
    if (errors.length > 0) {
      return;
    }
    onSave(parsedInput);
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
              <Text style={[styles.title, { color: palette.text }]}>
                {editingSpool ? t("spoolForm.editTitle") : t("spoolForm.addTitle")}
              </Text>
              <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeBtn}>
                <Text style={[styles.closeText, { color: palette.textMuted }]}>{t("settings.close")}</Text>
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.scrollBody} keyboardShouldPersistTaps="handled">
              <View style={styles.field}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>{t("spoolForm.brand")}</Text>
                <TextInput
                  testID="input-spool-brand"
                  value={brand}
                  onChangeText={setBrand}
                  placeholder="Bambu Lab, Prusament, eSUN..."
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                  ]}
                />
                {touched && errors.includes("brand_required") ? (
                  <Text style={[styles.errorText, { color: palette.danger }]}>
                    {t("spoolForm.errBrand")}
                  </Text>
                ) : null}
              </View>

              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={[styles.label, { color: palette.textSecondary }]}>
                    {t("spoolForm.material")}
                  </Text>
                  <Text style={[styles.hintText, { color: palette.textMuted }]}>
                    {`${preset.densityGPerCm3} g/cm³ · ${preset.nozzleTempRangeC[0]}-${preset.nozzleTempRangeC[1]}°C`}
                  </Text>
                </View>
                <View style={styles.chipWrap}>
                  {MATERIAL_PRESETS.map((item) => {
                    const active = item.id === material;
                    return (
                      <Pressable
                        key={item.id}
                        accessibilityRole="button"
                        onPress={() => setMaterial(item.id)}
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
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>{t("spoolForm.color")}</Text>
                <View style={styles.swatchRow}>
                  {COLOR_SWATCHES.map((swatch) => {
                    const active = swatch.hex === colorHex;
                    return (
                      <Pressable
                        key={swatch.hex}
                        accessibilityRole="button"
                        accessibilityLabel={swatch.name}
                        onPress={() => {
                          setColorHex(swatch.hex);
                          setColorName(swatch.name);
                        }}
                        style={styles.swatchTouch}
                      >
                        <View
                          style={[
                            styles.swatch,
                            {
                              backgroundColor: swatch.hex,
                              borderColor: active ? palette.accent : palette.borderStrong,
                              borderWidth: active ? 3 : 1.5,
                            },
                          ]}
                        />
                      </Pressable>
                    );
                  })}
                </View>
                <TextInput
                  testID="input-spool-color"
                  value={colorName}
                  onChangeText={setColorName}
                  placeholder="Signal Orange"
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                  ]}
                />
                {touched && errors.includes("color_required") ? (
                  <Text style={[styles.errorText, { color: palette.danger }]}>
                    {t("spoolForm.errColor")}
                  </Text>
                ) : null}
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>
                  {t("spoolForm.initialWeight")}
                </Text>
                <View style={styles.chipWrap}>
                  {WEIGHT_PRESETS.map((w) => {
                    const active = Number(initialWeightStr) === w;
                    return (
                      <Pressable
                        key={w}
                        accessibilityRole="button"
                        onPress={() => {
                          setInitialWeightStr(String(w));
                          if (!editingSpool) {
                            setRemainingStr(String(w));
                          }
                        }}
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
                          {`${w}g`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={styles.row2}>
                  <View style={styles.col}>
                    <Text style={[styles.subLabel, { color: palette.textMuted }]}>
                      {t("spoolForm.initialGrams")}
                    </Text>
                    <TextInput
                      testID="input-spool-initial"
                      value={initialWeightStr}
                      onChangeText={setInitialWeightStr}
                      keyboardType="numeric"
                      style={[
                        styles.input,
                        { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                      ]}
                    />
                  </View>
                  <View style={styles.col}>
                    <Text style={[styles.subLabel, { color: palette.textMuted }]}>
                      {t("spoolForm.remainingGrams")}
                    </Text>
                    <TextInput
                      testID="input-spool-remaining"
                      value={remainingStr}
                      onChangeText={setRemainingStr}
                      keyboardType="numeric"
                      style={[
                        styles.input,
                        { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                      ]}
                    />
                  </View>
                </View>
                {touched &&
                (errors.includes("initial_weight_positive") ||
                  errors.includes("remaining_non_negative")) ? (
                  <Text style={[styles.errorText, { color: palette.danger }]}>
                    {t("spoolForm.errWeights")}
                  </Text>
                ) : null}
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>
                  {t("spoolForm.tarePreset")}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.horizontalChips}>
                    {TARE_PRESETS.map((tp) => {
                      const active = Number(tareStr) === tp.tareGrams;
                      return (
                        <Pressable
                          key={tp.id}
                          accessibilityRole="button"
                          onPress={() => setTareStr(String(tp.tareGrams))}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: active ? palette.accentSoft : palette.inputBg,
                              borderColor: active ? palette.accent : palette.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              { color: active ? palette.accentText : palette.textSecondary },
                            ]}
                          >
                            {`${tp.label} (${tp.tareGrams}g)`}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>
                <View style={styles.row2}>
                  <View style={styles.col}>
                    <Text style={[styles.subLabel, { color: palette.textMuted }]}>
                      {t("spoolForm.tareGrams")}
                    </Text>
                    <TextInput
                      testID="input-spool-tare"
                      value={tareStr}
                      onChangeText={setTareStr}
                      keyboardType="numeric"
                      style={[
                        styles.input,
                        { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                      ]}
                    />
                  </View>
                  <View style={styles.col}>
                    <Text style={[styles.subLabel, { color: palette.textMuted }]}>
                      {`${t("spoolForm.pricePaid")} (${editingSpool?.currency ?? defaultCurrency})`}
                    </Text>
                    <TextInput
                      testID="input-spool-price"
                      value={priceStr}
                      onChangeText={setPriceStr}
                      keyboardType="decimal-pad"
                      style={[
                        styles.input,
                        { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                      ]}
                    />
                  </View>
                </View>
                {touched &&
                (errors.includes("tare_non_negative") || errors.includes("price_non_negative")) ? (
                  <Text style={[styles.errorText, { color: palette.danger }]}>
                    {t("spoolForm.errPriceTare")}
                  </Text>
                ) : null}
              </View>

              {/* Separate rows for Diameter and Storage so 360px / large font never cramps */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>
                  {t("spoolForm.diameter")}
                </Text>
                <View style={styles.chipWrap}>
                  {([1.75, 2.85] as const).map((d) => {
                    const active = diameterMm === d;
                    return (
                      <Pressable
                        key={d}
                        accessibilityRole="button"
                        onPress={() => setDiameterMm(d)}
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
                          {`${d}mm`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>
                  {t("spoolForm.storage")}
                </Text>
                <View style={styles.chipWrap}>
                  {(["dry", "open", "damp"] as const).map((st) => {
                    const active = storageStatus === st;
                    return (
                      <Pressable
                        key={st}
                        accessibilityRole="button"
                        onPress={() => setStorageStatus(st)}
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
                          {t(`storage.${st}`)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>{t("spoolForm.notes")}</Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder={t("spoolForm.notesPlaceholder")}
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </View>

              <Pressable
                testID="btn-save-spool"
                accessibilityRole="button"
                onPress={handleSubmit}
                style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
              >
                <Text style={styles.primaryBtnText}>
                  {editingSpool ? t("spoolForm.saveChanges") : t("spoolForm.saveNew")}
                </Text>
              </Pressable>

              {editingSpool ? (
                <View style={styles.editSecondaryRow}>
                  {onToggleArchive ? (
                    <Pressable
                      testID="btn-toggle-archive"
                      accessibilityRole="button"
                      onPress={() => onToggleArchive(editingSpool)}
                      style={[
                        styles.secondaryBtn,
                        { backgroundColor: palette.inputBg, borderColor: palette.border },
                      ]}
                    >
                      <Text style={[styles.secondaryBtnText, { color: palette.textSecondary }]}>
                        {editingSpool.archived ? t("spoolForm.unarchive") : t("spoolForm.archive")}
                      </Text>
                    </Pressable>
                  ) : null}
                  {onDelete ? (
                    <Pressable
                      testID="btn-delete-spool"
                      accessibilityRole="button"
                      onPress={() => onDelete(editingSpool)}
                      style={[
                        styles.secondaryBtn,
                        { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                      ]}
                    >
                      <Text style={[styles.secondaryBtnText, { color: palette.danger }]}>
                        {t("common.delete")}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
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
    paddingBottom: 12,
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
  scrollBody: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  field: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
  },
  subLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },
  hintText: {
    fontSize: 12,
    fontWeight: "500",
  },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  horizontalChips: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  swatchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginBottom: 4,
  },
  swatchTouch: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 999,
  },
  row2: {
    flexDirection: "row",
    gap: 10,
  },
  col: {
    flex: 1,
    gap: 4,
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
  },
  primaryBtn: {
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  editSecondaryRow: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
