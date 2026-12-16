import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Ring, Text } from "@/components/ui";
import type { LandingCopy } from "@/i18n/landing";
import { useTheme } from "@/lib/useTheme";
import { fontFamily } from "@/shared/tokens";
import { DemoShell, fill } from "./DemoShell";

const FOCUS_MINUTES = 25;
const TOTAL = FOCUS_MINUTES * 60;
/** O tempo da demo passa mais rápido que o real, para dar para ver o anel esvaziar. */
const SPEED = 30;

export const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** Timer de foco, ao vivo: comece, pause e veja o anel esvaziar até registrar os minutos. */
export function TimerDemo({ copy }: { copy: LandingCopy["timerDemo"] }) {
  const theme = useTheme();
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const remaining = Math.max(0, TOTAL - elapsed);
  const finished = remaining === 0;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setElapsed((e) => {
        const next = Math.min(TOTAL, e + SPEED);
        if (next >= TOTAL) setRunning(false);
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const label = finished ? copy.done : running ? copy.focus : elapsed > 0 ? copy.paused : copy.ready;

  return (
    <DemoShell hint={copy.hint} testID="timer-demo">
      <View style={styles.center}>
        <Ring progress={1 - remaining / TOTAL} size={200} strokeWidth={12} accessibilityLabel={label}>
          <Text testID="timer-clock" style={[styles.clock, { color: theme.ink }]}>
            {clock(remaining)}
          </Text>
          <Text variant="bodyStrong" tone="mute">
            {label}
          </Text>
        </Ring>
        {finished ? (
          <Text variant="bodyStrong" tone="acc" accessibilityLiveRegion="polite">
            {fill(copy.logged, { n: FOCUS_MINUTES })}
          </Text>
        ) : null}
      </View>
      <View style={styles.actions}>
        <Button
          label={running ? copy.pause : elapsed > 0 && !finished ? copy.resume : copy.start}
          disabled={finished}
          onPress={() => setRunning((r) => !r)}
          style={styles.action}
        />
        <Button
          label={copy.reset}
          variant="secondary"
          disabled={elapsed === 0}
          onPress={() => {
            setRunning(false);
            setElapsed(0);
          }}
          style={styles.action}
        />
      </View>
    </DemoShell>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", gap: 12 },
  clock: { fontFamily: fontFamily.extrabold, fontSize: 40, lineHeight: 46, letterSpacing: -1 },
  actions: { flexDirection: "row", gap: 10 },
  action: { flex: 1 },
});
