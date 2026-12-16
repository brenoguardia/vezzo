import * as Haptics from "expo-haptics";
import { t } from "@/i18n";
import { DEFAULT_TIMEZONE } from "@/lib/habit-stats";
import { syncTimerLive } from "@/lib/notifications/live";
import { syncTimerNotifications } from "@/lib/notifications/timer";
import { localDate } from "@/shared/dates";
import {
  creditedMinutes,
  isFinished,
  pauseTimer,
  resumeTimer,
  startTimer,
  type TimerConfig,
  type TimerState,
} from "@/shared/timer";
import { useHabitsStore } from "@/store/habits";
import { useProfileStore } from "@/store/profile";
import { useTimerStore } from "@/store/timer";
import { useToastStore } from "@/store/toast";

const habitName = (habitId: string) => useHabitsStore.getState().habits.find((h) => h.id === habitId)?.name ?? "";

/** Nome e emoji para a notificação ao vivo; `null` se o hábito não existe mais. */
export function habitInfo(habitId: string | undefined): { name: string; emoji: string } | null {
  const habit = habitId ? useHabitsStore.getState().habits.find((h) => h.id === habitId) : undefined;
  return habit ? { name: habit.name, emoji: habit.emoji } : null;
}

function apply(next: TimerState | null) {
  useTimerStore.getState().setActive(next);
  const name = next ? habitName(next.habitId) : "";
  void syncTimerNotifications(next, name);
  syncTimerLive(next, habitInfo(next?.habitId));
}

/** Inicia o timer do hábito (só há um por vez). O dia que recebe os minutos é o local de início. */
export function beginTimer(habitId: string, config: TimerConfig, now = Date.now()): void {
  if (useTimerStore.getState().active) return;
  const timeZone = useProfileStore.getState().profile?.timezone ?? DEFAULT_TIMEZONE;
  apply(startTimer(habitId, localDate(new Date(now), timeZone), config, now));
}

export function pauseActiveTimer(now = Date.now()): void {
  const active = useTimerStore.getState().active;
  if (active) apply(pauseTimer(active, now));
}

export function resumeActiveTimer(now = Date.now()): void {
  const active = useTimerStore.getState().active;
  if (active) apply(resumeTimer(active, now));
}

/** Descarta sem registrar nada. */
export function discardActiveTimer(): void {
  apply(null);
}

/**
 * Registra o foco cumprido no hábito (`addValue`, a regra única de gravação) e encerra o timer.
 * Devolve os minutos registrados; 0 quando não completou nem meio minuto.
 */
export function finishActiveTimer(now = Date.now()): number {
  const active = useTimerStore.getState().active;
  if (!active) return 0;
  const minutes = creditedMinutes(active, now);
  if (minutes > 0) useHabitsStore.getState().addValue(active.habitId, active.startDate, minutes);
  apply(null);
  return minutes;
}

/**
 * Timer que chegou ao fim (na tela ou com o app em segundo plano): registra, avisa e encerra.
 * Hábito excluído no meio do caminho: só descarta. Devolve `true` se encerrou algo.
 */
export function settleFinishedTimer(now = Date.now()): boolean {
  const active = useTimerStore.getState().active;
  if (!active || !isFinished(active, now)) return false;
  const name = habitName(active.habitId);
  if (!name) {
    apply(null);
    return true;
  }
  const minutes = finishActiveTimer(now);
  if (minutes > 0) useToastStore.getState().show(t("timer.settled", { minutes, habit: name }));
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  return true;
}
