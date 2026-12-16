import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Text } from "@/components/ui";
import type { LandingCopy } from "@/i18n/landing";
import { useTheme } from "@/lib/useTheme";
import { fontFamily, radius } from "@/shared/tokens";
import { DemoShell } from "./DemoShell";
import { clock } from "./TimerDemo";

const TOTAL = 10 * 60;
/** O tempo da demo passa mais rápido que o real, para dar para ver a barra avançar. */
const SPEED = 20;

/**
 * Timer ao vivo no Android: o cartão que o sistema mostra fora do app (tela de bloqueio e barra de status),
 * com contagem e barra de progresso. Começa, pausa e recomeça, como o timer do app.
 */
export function LiveDemo({ copy }: { copy: LandingCopy["liveDemo"] }) {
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

  const phase = finished ? copy.done : running || elapsed === 0 ? copy.focus : copy.paused;

  return (
    <DemoShell hint={copy.hint} testID="live-demo">
      <Text variant="label" tone="mute">
        {copy.label}
      </Text>
      <View
        accessible
        accessibilityLabel={`${copy.name}, ${phase}, ${clock(remaining)}`}
        accessibilityLiveRegion="none"
        style={[styles.notification, { backgroundColor: theme.bg, borderColor: theme.line }]}
      >
        <View style={styles.head}>
          <View style={[styles.icon, { backgroundColor: theme.acc }]}>
            <Text variant="bodyStrong" style={{ color: theme.accInk }}>
              ✓
            </Text>
          </View>
          <View style={styles.flex}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {copy.emoji} {copy.name}
            </Text>
            <Text variant="caption" tone="mute">
              {phase}
            </Text>
          </View>
          <Text testID="live-clock" style={[styles.clock, { color: theme.ink }]}>
            {clock(remaining)}
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: theme.line }]}>
          <View
            testID="live-bar"
            style={[styles.fill, { backgroundColor: theme.acc, width: `${Math.round((elapsed / TOTAL) * 100)}%` }]}
          />
        </View>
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
  flex: { flex: 1 },
  notification: { borderRadius: radius.card, borderWidth: 1, padding: 16, gap: 14 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  clock: { fontFamily: fontFamily.extrabold, fontSize: 24, lineHeight: 30, letterSpacing: -0.5 },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  actions: { flexDirection: "row", gap: 10 },
  action: { flex: 1 },
});
