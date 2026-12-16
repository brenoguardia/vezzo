import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui";
import { useTheme } from "@/lib/useTheme";
import type { DayBar } from "@/shared/habit-history";

const HEIGHT = 110;

interface Props {
  bars: DayBar[];
  accessibilityLabel: string;
}

/** Uma barra fina por dia do mês (valor ÷ meta); dia cumprido em destaque. Rótulos só no 1º, 10º, 20º e último dia. */
export function MonthBars({ bars, accessibilityLabel }: Props) {
  const theme = useTheme();
  const last = bars.at(-1)?.day ?? 0;
  const marks = [1, 10, 20, last].filter((d, i, all) => d <= last && all.indexOf(d) === i);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={styles.wrap}>
      <View style={[styles.row, { height: HEIGHT }]}>
        {bars.map((b) => (
          <View key={b.date} style={styles.col}>
            <View
              style={[
                styles.bar,
                { height: Math.max(b.ratio * HEIGHT, 3), backgroundColor: b.done ? theme.acc : theme.line },
              ]}
            />
          </View>
        ))}
      </View>
      <View style={styles.marks}>
        {marks.map((d) => (
          <Text key={d} variant="captionStrong" tone="mute">
            {d}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 2 },
  col: { flex: 1, justifyContent: "flex-end" },
  bar: { borderRadius: 2 },
  marks: { flexDirection: "row", justifyContent: "space-between" },
});
