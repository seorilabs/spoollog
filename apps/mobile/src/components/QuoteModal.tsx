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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  buildCustomerQuoteHtml,
  formatCustomerQuote,
  type CurrencyCode,
  type QuoteLabels,
} from "@seorilabs/product-core";
import { shareQuoteDocument } from "../platform/runtime";
import type { ThemePalette } from "../theme/tokens";

export function QuoteModal({
  visible,
  jobName,
  materialLabel,
  colorName,
  quantity,
  unitPrice,
  totalPrice,
  currency,
  estimatedPrintMinutes,
  locale,
  t,
  palette,
  onBeforeShare,
  onClose,
}: {
  visible: boolean;
  jobName: string;
  materialLabel: string;
  colorName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  currency: CurrencyCode;
  estimatedPrintMinutes: number;
  locale: string;
  t: (key: string, params?: Record<string, string | number>) => string;
  palette: ThemePalette;
  onBeforeShare?: () => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [customerName, setCustomerName] = useState("");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setFeedback(null);
    }
  }, [visible]);

  const quoteId = useMemo(() => {
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
    return `QT-${stamp}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
  }, [visible]);

  const quoteLabels = useMemo<QuoteLabels>(
    () => ({
      title: t("quote.docTitle"),
      quoteNo: t("quote.docQuoteNo"),
      date: t("quote.docDate"),
      customer: t("quote.docCustomer"),
      item: t("quote.docItem"),
      material: t("quote.docMaterial"),
      quantity: t("quote.docQuantity"),
      unitPrice: t("quote.docUnitPrice"),
      totalPrice: t("quote.docTotalPrice"),
      estPrintTime: t("quote.docEstTime"),
      validFor: t("quote.docValidFor"),
      validDaysSuffix: t("quote.docDaysSuffix"),
      lang: locale,
      notes: t("quote.docNotes"),
      footer: t("quote.docFooter"),
    }),
    [locale, t],
  );

  const quoteInput = useMemo(
    () => ({
      quoteId,
      dateIso: new Date().toISOString(),
      jobName: jobName.trim() || t("calc.defaultJobName"),
      customerName,
      materialLabel,
      colorName,
      quantity,
      unitPrice,
      totalPrice,
      currency,
      estimatedPrintMinutes,
      validDays: 14,
      notes,
    }),
    [
      quoteId,
      jobName,
      customerName,
      materialLabel,
      colorName,
      quantity,
      unitPrice,
      totalPrice,
      currency,
      estimatedPrintMinutes,
      notes,
      t,
    ],
  );

  const previewText = useMemo(
    () => formatCustomerQuote(quoteInput, quoteLabels),
    [quoteInput, quoteLabels],
  );

  if (!visible) {
    return null;
  }

  const handleShare = async (format: "text" | "html") => {
    const html = buildCustomerQuoteHtml(quoteInput, quoteLabels);
    onBeforeShare?.();
    try {
      await shareQuoteDocument({ quoteId, text: previewText, html, format });
    } finally {
      onBeforeShare?.();
    }
    setFeedback(format === "html" ? t("quote.exportedHtml") : t("quote.sharedText"));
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
              <Text style={[styles.title, { color: palette.text }]}>{t("quote.title")}</Text>
              <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeBtn}>
                <Text style={[styles.closeText, { color: palette.textMuted }]}>{t("settings.close")}</Text>
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
              <View style={styles.col}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>
                  {t("quote.customerLabel")}
                </Text>
                <TextInput
                  testID="input-quote-customer"
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholder={t("quote.customerPlaceholder")}
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </View>

              <View style={styles.col}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>{t("quote.notesLabel")}</Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder={t("quote.notesPlaceholder")}
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </View>

              <View
                testID="quote-preview-box"
                style={[
                  styles.previewBox,
                  { backgroundColor: palette.inputBg, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.previewText, { color: palette.text }]}>{previewText}</Text>
              </View>

              {feedback ? (
                <Text style={[styles.feedbackText, { color: palette.healthy }]}>{feedback}</Text>
              ) : null}
            </ScrollView>

            <View
              style={[
                styles.footerActions,
                {
                  borderTopColor: palette.border,
                  backgroundColor: palette.surface,
                  paddingBottom: Math.max(16, insets.bottom + 12),
                },
              ]}
            >
              <Pressable
                testID="btn-share-quote-text"
                accessibilityRole="button"
                onPress={() => void handleShare("text")}
                style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
              >
                <Text style={styles.primaryBtnText}>{t("quote.shareText")}</Text>
              </Pressable>
              <Pressable
                testID="btn-export-quote-html"
                accessibilityRole="button"
                onPress={() => void handleShare("html")}
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: palette.inputBg, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.secondaryBtnText, { color: palette.text }]}>
                  {t("quote.exportHtml")}
                </Text>
              </Pressable>
            </View>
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
    paddingTop: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 8,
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
    paddingBottom: 14,
    gap: 10,
  },
  col: {
    gap: 5,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  previewBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  previewText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: "monospace",
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  footerActions: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "700",
    textAlign: "center",
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
    textAlign: "center",
  },
});
