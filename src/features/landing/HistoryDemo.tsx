import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui";
import type { LandingCopy } from "@/i18n/landing";
import { useTheme } from "@/lib/useTheme";
import { fontFamily, layout, radius } from "@/shared/tokens";
import { DemoShell, fill } from "./DemoShell";

/** Quatro semanas; o dia 25 é "hoje" e os três seguintes ainda não aconteceram. */
const DAYS = 28;
const TODAY = 24;
const INITIAL = new Set([0, 1, 2, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22]);

/** Maior sequência de dias feitos seguidos até hoje. */
export function bestRun(done: ReadonlySet<number>): number {
  let best = 0;
  let run = 0;
  for (let day = 0; day <= TODAY; day++) {
    run = done.has(day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Calendário do hábito, ao vivo: marque e desmarque dias e veja a pontuação e a melhor sequência responderem. */
export function HistoryDemo({ copy, days }: { copy: LandingCopy["historyDemo"]; days: LandingCopy["days"] }) {
  const theme = useTheme();
  const [done, setDone] = useState<ReadonlySet<number>>(INITIAL);
  const score = Math.round(([...done].filter((d) => d <= TODAY).length / (TODAY + 1)) * 100);

  const toggle = (day: number) =>
    setDone((current) => {
      const next = new Set(current);
      if (!next.delete(day)) next.add(day);
      return next;
    });

  return (
    <DemoShell hint={copy.hint}>
      <View style={styles.summary} accessibilityLiveRegion="polite">
        <View style={styles.stat}>
          <Text testID="history-score" style={styles.number}>{`${score}%`}</Text>
          <Text variant="caption" tone="mute">
            {copy.scoreLabel}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text testID="history-best" style={styles.number}>
            {bestRun(done)}
          </Text>
          <Text variant="caption" tone="mute">
            {copy.bestLabel}
          </Text>
        </View>
      </View>

      <View style={styles.group}>
        <Text variant="label" tone="mute">
          {copy.month}
        </Text>
        <View style={styles.week}>
          {days.short.map((label, i) => (
            <Text key={days.full[i]} variant="caption" tone="mute" style={styles.weekday}>
              {label}
            </Text>
          ))}
        </View>
        <View style={styles.grid}>
          {Array.from({ length: DAYS }, (_, day) => {
            const future = day > TODAY;
            const checked = done.has(day);
            return (
              <Pressable
                key={day}
                accessibilityRole="checkbox"
                accessibilityLabel={fill(copy.dayLabel, { n: day + 1 })}
                accessibilityState={{ checked, disabled: future }}
                disabled={future}
                onPress={() => toggle(day)}
                style={styles.cellTarget}
              >
                <View
                  style={[
                    styles.cell,
                    checked ? { backgroundColor: theme.acc } : { borderColor: day === TODAY ? theme.acc : theme.line },
                    future && { opacity: 0.35 },
                  ]}
                >
                  <Text variant="caption" tone={checked ? "accInk" : "ink"}>
                    {day + 1}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </DemoShell>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: "row", justifyContent: "space-around" },
  stat: { alignItems: "center", gap: 2 },
  number: { fontFamily: fontFamily.extrabold, fontSize: 44, lineHeight: 48, letterSpacing: -2 },
  group: { gap: 10 },
  week: { flexDirection: "row" },
  weekday: { flex: 1, textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cellTarget: { width: `${100 / 7}%`, minHeight: layout.minTouch, alignItems: "center", justifyContent: "center" },
  cell: {
    width: 36,
    height: 36,
    borderRadius: radius.cell,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
});
