import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/useTheme";
import { radius } from "@/shared/tokens";
import { Button } from "./Button";
import { Text } from "./Text";

interface Props {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Ação destrutiva: o botão de confirmação usa a cor de perigo. */
  destructive?: boolean;
  loading?: boolean;
  /** Mensagem de falha mostrada dentro do diálogo. */
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmação em modal (não usa `Alert.alert`, que não existe na web). */
export function ConfirmDialog({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  destructive,
  loading,
  error,
  onConfirm,
  onCancel,
}: Props) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={loading ? undefined : onCancel}>
      <View style={styles.center}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
          disabled={loading}
          onPress={onCancel}
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg, opacity: 0.8 }]}
        />
        <View
          accessibilityViewIsModal
          style={[styles.card, { backgroundColor: theme.card, borderColor: theme.line, borderRadius: radius.card }]}
        >
          <Text variant="sectionTitle" accessibilityRole="header">
            {title}
          </Text>
          <Text tone="mute">{body}</Text>
          {error ? (
            <Text variant="caption" tone="danger" accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
          <View style={styles.actions}>
            <Button
              label={confirmLabel}
              variant={destructive ? "danger" : "primary"}
              loading={loading}
              onPress={onConfirm}
            />
            <Button label={cancelLabel} variant="secondary" disabled={loading} onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 420, padding: 20, gap: 12, borderWidth: 1 },
  actions: { gap: 10, marginTop: 6 },
});
