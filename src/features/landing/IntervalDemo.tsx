import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, EmojiTile, Text } from "@/components/ui";
import type { LandingCopy } from "@/i18n/landing";
import { useTheme } from "@/lib/useTheme";
import { radius } from "@/shared/tokens";
import { DemoShell, fill } from "./DemoShell";

const EVERY = 3;
const DAYS = 12;

/** Próximo vencimento: último feito + N; sem registro, o primeiro dia. */
export function dueDay(done: readonly number[]): number {
  return done.length === 0 ? 0 : Math.max(...done) + EVERY;
}

/** "A cada N dias", ao vivo: marque, passe os dias e veja o prazo recomeçar a partir do último feito. */
export function IntervalDemo({ copy }: { copy: LandingCopy["intervalDemo"] }) {
  const theme = useTheme();
  const [today, setToday] = useState(0);
  const [done, setDone] = useState<number[]>([]);
  const due = dueDay(done);
  const gap = due - today;
  const doneToday = done.includes(today);

  const status =
    gap === 0
      ? copy.dueToday
      : gap > 0
        ? fill(gap === 1 ? copy.dueInOne : copy.dueIn, { n: gap })
        : fill(gap === -1 ? copy.lateOne : copy.late, { n: -gap });

  return (
    <DemoShell hint={copy.hint}>
      <View style={[styles.preview, { backgroundColor: theme.bg }]}>
        <EmojiTile emoji={copy.emoji} size={48} />
        <View style={styles.previewText}>
          <Text variant="bodyStrong">{copy.name}</Text>
          <Text variant="caption" tone="mute">
            {fill(copy.every, { n: EVERY })}
          </Text>
        </View>
      </View>

      <Text
        testID="interval-status"
        variant="bodyStrong"
        tone={gap < 0 ? "danger" : gap === 0 ? "acc" : "ink"}
        accessibilityLiveRegion="polite"
      >
        {status}
      </Text>

      <View style={styles.strip}>
        {Array.from({ length: DAYS }, (_, day) => {
          const checked = done.includes(day);
          const isDue = day === due && day >= today;
          return (
            <View
              key={day}
              accessible
              accessibilityLabel={fill(copy.dayLabel, { n: day + 1 })}
              style={[
                styles.cell,
                checked
                  ? { backgroundColor: theme.acc }
                  : { borderColor: day === today ? theme.ink : isDue ? theme.acc : theme.line },
                day > today && !isDue && { opacity: 0.4 },
              ]}
            >
              <Text variant="caption" tone={checked ? "accInk" : isDue ? "acc" : "mute"}>
                {checked ? "✓" : day + 1}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.actions}>
        <Button
          label={copy.markDone}
          disabled={doneToday}
          onPress={() => setDone((d) => [...d, today])}
          style={styles.action}
        />
        <Button
          label={copy.nextDay}
          variant="secondary"
          disabled={today >= DAYS - 1}
          onPress={() => setToday((d) => d + 1)}
          style={styles.action}
        />
      </View>
    </DemoShell>
  );
}

const styles = StyleSheet.create({
  preview: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: radius.card, padding: 14 },
  previewText: { flex: 1, gap: 2 },
  strip: { flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center" },
  cell: {
    width: 40,
    height: 40,
    borderRadius: radius.cell,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  actions: { flexDirection: "row", gap: 10 },
  action: { flex: 1 },
});
