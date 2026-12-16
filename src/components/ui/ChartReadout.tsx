import { StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/useTheme";
import { Text } from "./Text";

interface Props {
  /** Detalhe da coluna selecionada; sem seleção mostra a dica. */
  text?: string | null;
  hint?: string;
}

/** Linha fixa acima do gráfico com o valor da coluna selecionada (altura constante: o gráfico não pula). */
export function ChartReadout({ text, hint }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.wrap} accessibilityLiveRegion="polite">
      {text ? (
        <View style={[styles.pill, { backgroundColor: theme.line }]}>
          <Text variant="captionStrong">{text}</Text>
        </View>
      ) : hint ? (
        <Text variant="caption" tone="mute">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { minHeight: 32, justifyContent: "center", alignItems: "flex-start" },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
});
