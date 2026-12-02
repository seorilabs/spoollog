import React, { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Spool } from "@seorilabs/product-core";
import type { ThemePalette } from "../theme/tokens";

export function CalibrateScaleModal({
  visible,
  spool,
  t,
  palette,
  onApply,
  onClose,
}: {
  visible: boolean;
  spool: Spool | null;
  t: (key: string, params?: Record<string, string | number>) => string;
  palette: ThemePalette;
  onApply: (spoolId: string, grossWeightGrams: number) => void;
  onClose: () => void;
}) {
  const [grossStr, setGrossStr] = useState("");

  useEffect(() => {
    if (visible && spool) {
      setGrossStr(String(spool.remainingGrams + spool.tareWeightGrams));
    }
  }, [visible, spool]);

  const parsedGross = useMemo(() => {
    const num = Number(grossStr.replace(",", ".").trim());
    return Number.isFinite(num) && num >= 0 ? num : Number.NaN;
  }, [grossStr]);

  if (!visible || !spool) {
    return null;
  }

  const valid = Number.isFinite(parsedGross);
  const nextRemaining = valid ? Math.max(0, Math.round(parsedGross - spool.tareWeightGrams)) : 0;
  const delta = nextRemaining - spool.remainingGrams;
  const belowTare = valid && parsedGross < spool.tareWeightGrams;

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
            style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: palette.text }]}>{t("scale.title")}</Text>
                <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                  {`${spool.brand} · ${spool.material} (${spool.colorName})`}
                </Text>
              </View>
              <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeBtn}>
                <Text style={[styles.closeText, { color: palette.textMuted }]}>{t("settings.close")}</Text>
              </Pressable>
            </View>

            <Text style={[styles.label, { color: palette.textSecondary }]}>
              {t("scale.grossInputLabel")}
            </Text>
            <TextInput
              testID="input-scale-gross"
              value={grossStr}
              onChangeText={setGrossStr}
              keyboardType="numeric"
              placeholder="640"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
              ]}
            />

            <View
              style={[
                styles.formulaBox,
                { backgroundColor: palette.inputBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.formulaLine, { color: palette.textSecondary }]}>
                {valid
                  ? `${Math.round(parsedGross)}g − ${spool.tareWeightGrams}g (${t("scale.tareLabel")}) = ${nextRemaining}g`
                  : t("scale.enterValidWeight")}
              </Text>
              {valid ? (
                <Text
                  style={[
                    styles.deltaLine,
                    { color: belowTare ? palette.warning : palette.healthy },
                  ]}
                >
                  {belowTare
                    ? t("scale.belowTareNotice")
                    : t("scale.deltaLabel", {
                        delta: delta >= 0 ? `+${delta}` : String(delta),
                      })}
                </Text>
              ) : null}
            </View>

            <Pressable
              testID="btn-apply-scale"
              accessibilityRole="button"
              disabled={!valid}
              onPress={() => {
                if (valid) {
                  onApply(spool.id, parsedGross);
                }
              }}
              style={[
                styles.applyBtn,
                { backgroundColor: valid ? palette.accent : palette.borderStrong },
              ]}
            >
              <Text style={styles.applyText}>{t("scale.applyAction")}</Text>
            </Pressable>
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
    justifyContent: "center",
    padding: 20,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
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
  label: {
    fontSize: 13,
    fontWeight: "700",
  },
  input: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 18,
    fontWeight: "700",
  },
  formulaBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  formulaLine: {
    fontSize: 14,
    fontWeight: "700",
  },
  deltaLine: {
    fontSize: 12,
    fontWeight: "600",
  },
  applyBtn: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  applyText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
