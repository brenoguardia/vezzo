import { StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/useTheme";
import { Text } from "./Text";

/** Caixa de seleção: o pai (linha ou cartão) é o botão; aqui só o estado e o rótulo de acessibilidade. */
export function SelectBox({ checked, label }: { checked: boolean; label: string }) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      style={[
        styles.box,
        checked ? { backgroundColor: theme.acc, borderColor: theme.acc } : { borderColor: theme.line },
      ]}
    >
      {checked ? (
        <Text variant="bodyStrong" style={{ color: theme.accInk }}>
          ✓
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
