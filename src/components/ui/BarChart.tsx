import { StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/useTheme";
import { AnimatedBar } from "./AnimatedBar";
import { ChartReadout } from "./ChartReadout";
import { Text } from "./Text";
import { useScrub } from "./useScrub";

export interface BarDatum {
  label: string;
  /** 0–1 */
  value: number;
  /** Dia atual: usa `acc`. */
  highlight?: boolean;
  /** Texto do valor ao tocar na coluna. Com algum `detail` o gráfico fica interativo. */
  detail?: string;
}

interface Props {
  data: BarDatum[];
  height?: number;
  accessibilityLabel?: string;
  /** Dica exibida acima do gráfico enquanto nada está selecionado (só no modo interativo). */
  hint?: string;
  testID?: string;
}

/**
 * Gráfico de barras. Com `detail` nas colunas: toque ou arraste para ler o valor (painel acima, haptics a cada
 * troca, colunas não selecionadas esmaecem). Leitores de tela recebem todos os detalhes no rótulo.
 */
export function BarChart({ data, height = 150, accessibilityLabel, hint, testID }: Props) {
  const theme = useTheme();
  const interactive = data.some((d) => d.detail);
  const { selected, responder } = useScrub(interactive ? data.length : 0);
  const label = [accessibilityLabel, ...data.map((d) => d.detail)].filter(Boolean).join(". ");
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label || undefined} testID={testID}>
      {interactive ? <ChartReadout text={selected === null ? null : data[selected]?.detail} hint={hint} /> : null}
      <View>
        <View style={styles.row}>
          {data.map((d, i) => {
            const isSelected = selected === i;
            return (
              <View key={`${d.label}-${i}`} style={styles.col}>
                <View style={[styles.track, { height }]}>
                  <AnimatedBar
                    value={d.value}
                    height={height}
                    color={d.highlight || isSelected ? theme.acc : theme.line}
                    dim={selected !== null && !isSelected}
                    delay={i * 35}
                  />
                </View>
                <Text variant="captionStrong" tone={d.highlight || isSelected ? "ink" : "mute"} style={styles.label}>
                  {d.label}
                </Text>
              </View>
            );
          })}
        </View>
        {interactive ? (
          <View testID={testID ? `${testID}-touch` : undefined} style={StyleSheet.absoluteFill} {...responder} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  col: { flex: 1, alignItems: "stretch" },
  track: { justifyContent: "flex-end" },
  label: { fontSize: 11, lineHeight: 15, textAlign: "center", marginTop: 8 },
});
