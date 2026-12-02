import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import type { ThemePalette } from "../theme/tokens";

export function ConfirmModal({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  destructive = false,
  checkboxLabel,
  checkboxChecked = false,
  onToggleCheckbox,
  onConfirm,
  onCancel,
  palette,
}: {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  checkboxLabel?: string;
  checkboxChecked?: boolean;
  onToggleCheckbox?: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  palette: ThemePalette;
}) {
  if (!visible) {
    return null;
  }

  return (
    <Modal visible transparent animationType="none" onRequestClose={onCancel}>
      <Pressable
        style={[styles.backdrop, { backgroundColor: palette.backdrop }]}
        onPress={onCancel}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
        >
          <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{body}</Text>

          {checkboxLabel && onToggleCheckbox ? (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: checkboxChecked }}
              onPress={onToggleCheckbox}
              style={[
                styles.checkboxRow,
                { backgroundColor: palette.inputBg, borderColor: palette.border },
              ]}
            >
              <View
                style={[
                  styles.checkboxBox,
                  {
                    borderColor: checkboxChecked ? palette.accent : palette.borderStrong,
                    backgroundColor: checkboxChecked ? palette.accent : "transparent",
                  },
                ]}
              >
                {checkboxChecked ? <Text style={styles.checkmark}>✓</Text> : null}
              </View>
              <Text style={[styles.checkboxText, { color: palette.text }]}>{checkboxLabel}</Text>
            </Pressable>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              testID="btn-confirm-cancel"
              accessibilityRole="button"
              onPress={onCancel}
              style={[
                styles.button,
                { backgroundColor: palette.inputBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.cancelText, { color: palette.textSecondary }]}>{cancelLabel}</Text>
            </Pressable>
            <Pressable
              testID="btn-confirm-ok"
              accessibilityRole="button"
              onPress={onConfirm}
              style={[
                styles.button,
                {
                  backgroundColor: destructive ? "#B91C1C" : palette.accent,
                  borderColor: destructive ? "#B91C1C" : palette.accent,
                },
              ]}
            >
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 48,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  checkmark: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  checkboxText: {
    fontSize: 14,
    fontWeight: "500",
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  button: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600",
  },
  confirmText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
