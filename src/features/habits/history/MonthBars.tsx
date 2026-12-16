import { StyleSheet, View } from "react-native";
import { AnimatedBar, ChartReadout, Text, useScrub } from "@/components/ui";
import { useTheme } from "@/lib/useTheme";
import type { DayBar } from "@/shared/habit-history";

const HEIGHT = 110;

interface Props {
  bars: DayBar[];
  accessibilityLabel: string;
  /** Texto do dia ao tocar na barra; sem ele o gráfico é só de leitura. */
  detailFor?: (bar: DayBar) => string;
  hint?: string;
  testID?: string;
}

/**
 * Uma barra fina por dia do mês (valor ÷ meta); dia cumprido em destaque. Rótulos só no 1º, 10º, 20º e último dia.
 * Toque ou arraste o dedo sobre as barras para ler o valor de cada dia (a faixa tem ~10 pt por dia, então o gesto
 * cobre a faixa toda em vez de tornar cada barra um alvo de toque).
 */
export function MonthBars({ bars, accessibilityLabel, detailFor, hint, testID }: Props) {
  const theme = useTheme();
  const { selected, responder } = useScrub(detailFor ? bars.length : 0);
  const last = bars.at(-1)?.day ?? 0;
  const marks = [1, 10, 20, last].filter((d, i, all) => d <= last && all.indexOf(d) === i);
  const picked = selected === null ? undefined : bars[selected];
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={styles.wrap}
      testID={testID}
    >
      {detailFor ? <ChartReadout text={picked ? detailFor(picked) : null} hint={hint} /> : null}
      <View>
        <View style={[styles.row, { height: HEIGHT }]}>
          {bars.map((b, i) => (
            <View key={b.date} style={styles.col}>
              <AnimatedBar
                value={b.ratio}
                height={HEIGHT}
                color={b.done || selected === i ? theme.acc : theme.line}
                radius={2}
                minHeight={3}
                dim={selected !== null && selected !== i}
                delay={i * 12}
              />
            </View>
          ))}
        </View>
        {detailFor ? (
          <View testID={testID ? `${testID}-touch` : undefined} style={StyleSheet.absoluteFill} {...responder} />
        ) : null}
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
  marks: { flexDirection: "row", justifyContent: "space-between" },
});
