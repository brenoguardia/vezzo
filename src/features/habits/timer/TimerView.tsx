import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  ConfirmDialog,
  EmojiTile,
  HabitDetailSkeleton,
  Ring,
  SegmentedControl,
  Stepper,
  Text,
} from "@/components/ui";
import { useHydrating } from "@/features/habits/SyncStatus";
import { useToday } from "@/features/habits/useToday";
import { useT } from "@/i18n/useT";
import { useTheme } from "@/lib/useTheme";
import type { HabitDto } from "@/shared/schemas";
import {
  DEFAULT_BREAK_MINUTES,
  DEFAULT_FOCUS_MINUTES,
  DEFAULT_ROUNDS,
  elapsedAt,
  formatDuration,
  MAX_ROUNDS,
  minutes,
  phaseAt,
  stepMinutes,
  suggestedMinutes,
  type TimerConfig,
  type TimerMode,
  type TimerState,
} from "@/shared/timer";
import { useHabitsStore } from "@/store/habits";
import { useTimerStore } from "@/store/timer";
import { useToastStore } from "@/store/toast";
import {
  beginTimer,
  discardActiveTimer,
  finishActiveTimer,
  pauseActiveTimer,
  resumeActiveTimer,
  settleFinishedTimer,
} from "./actions";

/** Timer de foco de um hábito medido em minutos: preparar, acompanhar, concluir ou descartar. */
export function TimerView({ id }: { id: string | undefined }) {
  const t = useT();
  const router = useRouter();
  const habit = useHabitsStore((s) => s.habits.find((h) => h.id === id));
  const busyWith = useHabitsStore((s) => s.habits.find((h) => h.id === useTimerStore.getState().active?.habitId));
  const active = useTimerStore((s) => s.active);
  const hydrating = useHydrating();

  if (!habit) return hydrating ? <HabitDetailSkeleton /> : <Text tone="mute">{t("habit.notFound")}</Text>;

  const header = (
    <View style={styles.titleRow}>
      <EmojiTile emoji={habit.emoji} size={48} />
      <View style={styles.flex}>
        <Text variant="screenTitle" accessibilityRole="header" numberOfLines={2}>
          {habit.name}
        </Text>
        <Text variant="caption" tone="mute">
          {t("timer.title")}
        </Text>
      </View>
    </View>
  );

  if (habit.goalUnit !== "MINUTES") {
    return (
      <>
        {header}
        <Text tone="mute">{t("timer.minutesOnly")}</Text>
      </>
    );
  }

  if (active && active.habitId !== habit.id) {
    return (
      <>
        {header}
        <Card radius={20} padding={16} style={styles.stack}>
          <Text>{t("timer.busy", { habit: busyWith?.name ?? "" })}</Text>
          <Button
            label={t("timer.openBusy")}
            variant="secondary"
            onPress={() => router.replace({ pathname: "/habit/[id]/timer", params: { id: active.habitId } })}
          />
        </Card>
      </>
    );
  }

  return (
    <>
      {header}
      {active ? (
        <RunningTimer habit={habit} state={active} onDone={() => router.back()} />
      ) : (
        <SetupTimer habit={habit} />
      )}
    </>
  );
}

function SetupTimer({ habit }: { habit: HabitDto }) {
  const t = useT();
  const today = useToday();
  const doneToday = useHabitsStore((s) => s.logs[`${habit.id}:${today}`]?.value ?? 0);
  const [mode, setMode] = useState<TimerMode>("countdown");
  const [countdown, setCountdown] = useState(() => suggestedMinutes(habit.goalValue, doneToday));
  const [focus, setFocus] = useState(DEFAULT_FOCUS_MINUTES);
  const [rest, setRest] = useState(DEFAULT_BREAK_MINUTES);
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);

  const config = (): TimerConfig =>
    mode === "stopwatch"
      ? { mode }
      : mode === "countdown"
        ? { mode, focusMs: minutes(countdown) }
        : { mode, focusMs: minutes(focus), breakMs: minutes(rest), rounds };

  const field = (
    label: string,
    value: string,
    onDec: () => void,
    onInc: () => void,
    decOff?: boolean,
    incOff?: boolean,
  ) => (
    <View style={styles.fieldRow}>
      <Text variant="bodyMedium">{label}</Text>
      <Stepper
        value={value}
        onDecrement={onDec}
        onIncrement={onInc}
        decrementDisabled={decOff}
        incrementDisabled={incOff}
        decrementLabel={t("timer.decrease", { field: label })}
        incrementLabel={t("timer.increase", { field: label })}
      />
    </View>
  );
  const min = (n: number) => t("timer.minutesValue", { count: n });

  return (
    <>
      <SegmentedControl
        accessibilityLabel={t("timer.modesLabel")}
        value={mode}
        onChange={setMode}
        options={[
          { value: "stopwatch", label: t("timer.modes.stopwatch") },
          { value: "countdown", label: t("timer.modes.countdown") },
          { value: "interval", label: t("timer.modes.interval") },
        ]}
      />
      <Card radius={24} padding={20} style={styles.stack}>
        <Text tone="mute">{t(`timer.modeHint.${mode}`)}</Text>
        {mode === "countdown"
          ? field(
              t("timer.fieldTime"),
              min(countdown),
              () => setCountdown(stepMinutes(countdown, -1)),
              () => setCountdown(stepMinutes(countdown, 1)),
              countdown <= 1,
            )
          : null}
        {mode === "interval" ? (
          <>
            {field(
              t("timer.fieldFocus"),
              min(focus),
              () => setFocus(stepMinutes(focus, -1)),
              () => setFocus(stepMinutes(focus, 1)),
              focus <= 1,
            )}
            {field(
              t("timer.fieldBreak"),
              min(rest),
              () => setRest(stepMinutes(rest, -1)),
              () => setRest(stepMinutes(rest, 1)),
              rest <= 1,
            )}
            {field(
              t("timer.fieldRounds"),
              String(rounds),
              () => setRounds(Math.max(1, rounds - 1)),
              () => setRounds(Math.min(MAX_ROUNDS, rounds + 1)),
              rounds <= 1,
              rounds >= MAX_ROUNDS,
            )}
          </>
        ) : null}
      </Card>
      <Button label={t("timer.begin")} onPress={() => beginTimer(habit.id, config())} />
    </>
  );
}

/** Instante atual; só avança (a cada 250 ms) enquanto o timer roda. Pausado, o tempo vem do acumulado do estado. */
function useNow(running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [running]);
  return now;
}

function RunningTimer({ habit, state, onDone }: { habit: HabitDto; state: TimerState; onDone: () => void }) {
  const t = useT();
  const theme = useTheme();
  const showToast = useToastStore((s) => s.show);
  const doneToday = useHabitsStore((s) => s.logs[`${habit.id}:${state.startDate}`]?.value ?? 0);
  const [discarding, setDiscarding] = useState(false);
  const now = useNow(state.running);
  const info = phaseAt(state, now);
  const elapsed = elapsedAt(state, now);
  const finished = info.phase === "done";

  // Terminou com a tela aberta: registra, avisa (toast e vibração) e volta para o hábito.
  useEffect(() => {
    if (finished && settleFinishedTimer()) onDone();
  }, [finished, onDone]);

  const stopwatch = state.config.mode === "stopwatch";
  const ring = stopwatch
    ? Math.min(1, habit.goalValue ? (doneToday + elapsed / 60_000) / habit.goalValue : 0)
    : 1 - (info.progress ?? 0);
  const phaseLabel = !state.running
    ? t("timer.phase.paused")
    : stopwatch
      ? t("timer.phase.stopwatch")
      : t(`timer.phase.${info.phase}`);

  return (
    <>
      <Card radius={28} padding={24} style={styles.runCard}>
        <Ring progress={ring} size={248} strokeWidth={14} accessibilityLabel={phaseLabel}>
          <Text accessibilityRole="timer" style={[styles.clock, { color: theme.ink }]}>
            {info.remainingMs === null ? formatDuration(elapsed, "down") : formatDuration(info.remainingMs)}
          </Text>
          <Text variant="bodyStrong" tone="mute">
            {phaseLabel}
          </Text>
        </Ring>
        {state.config.mode === "interval" ? (
          <Text tone="mute">{t("timer.round", { round: info.round, rounds: info.rounds })}</Text>
        ) : null}
      </Card>

      <Button
        label={state.running ? t("timer.pause") : t("timer.resume")}
        onPress={() => (state.running ? pauseActiveTimer() : resumeActiveTimer())}
      />
      <Button
        label={t("timer.finish")}
        variant="secondary"
        onPress={() => {
          const logged = finishActiveTimer();
          showToast(logged > 0 ? t("timer.recorded", { minutes: logged, habit: habit.name }) : t("timer.nothing"));
          onDone();
        }}
      />
      <Button label={t("timer.discard")} variant="secondary" onPress={() => setDiscarding(true)} />

      <ConfirmDialog
        visible={discarding}
        title={t("timer.discardTitle")}
        body={t("timer.discardBody", { habit: habit.name })}
        confirmLabel={t("timer.discard")}
        cancelLabel={t("timer.keep")}
        destructive
        onConfirm={() => {
          setDiscarding(false);
          discardActiveTimer();
          onDone();
        }}
        onCancel={() => setDiscarding(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  stack: { gap: 16 },
  fieldRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  runCard: { alignItems: "center", gap: 16 },
  clock: { fontFamily: "Manrope_800ExtraBold", fontSize: 48, lineHeight: 56, letterSpacing: -1 },
});
