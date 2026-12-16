import {
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
} from "expo-notifications";
import { t } from "@/i18n";
import { creditedMinutes, MINUTE_MS, type TimerState, upcomingBoundaries } from "@/shared/timer";
import { ensureChannel, HABITS_CHANNEL } from "./permission";

/** Marca as notificações do timer (os lembretes usam `reminder`; `rescheduleAll` não mexe nestas). */
export const KIND_TIMER = "timer";

let chain: Promise<void> = Promise.resolve();

async function cancelPending(): Promise<void> {
  const pending = await getAllScheduledNotificationsAsync();
  await Promise.all(
    pending
      .filter((n) => n.content.data?.kind === KIND_TIMER)
      .map((n) => cancelScheduledNotificationAsync(n.identifier)),
  );
}

function copy(state: TimerState, habitName: string, at: number, next: "focus" | "break" | "done") {
  const breakMinutes = state.config.mode === "interval" ? Math.round(state.config.breakMs / MINUTE_MS) : 0;
  if (next === "break") {
    return { title: t("timer.notif.focusEndTitle"), body: t("timer.notif.focusEndBody", { minutes: breakMinutes }) };
  }
  if (next === "focus") {
    return { title: t("timer.notif.breakEndTitle"), body: t("timer.notif.breakEndBody", { habit: habitName }) };
  }
  return {
    title: t("timer.notif.doneTitle"),
    body: t("timer.notif.doneBody", { habit: habitName, minutes: creditedMinutes(state, at) }),
  };
}

/**
 * Cancela os avisos do timer e agenda os próximos fins de fase do timer em andamento (com o app fechado, a
 * notificação é o único sinal). Chamadas concorrentes são serializadas; sem permissão, só cancela.
 */
export function syncTimerNotifications(state: TimerState | null, habitName: string, now = Date.now()): Promise<void> {
  const run = async () => {
    try {
      await cancelPending();
      if (!state?.running) return;
      if (!(await getPermissionsAsync()).granted) return;
      await ensureChannel();
      for (const { at, next } of upcomingBoundaries(state, now)) {
        await scheduleNotificationAsync({
          content: {
            ...copy(state, habitName, at, next),
            sound: "default",
            data: { kind: KIND_TIMER, habitId: state.habitId },
          },
          trigger: {
            type: SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: Math.max(1, Math.round((at - now) / 1000)),
            channelId: HABITS_CHANNEL,
          },
        });
      }
    } catch {
      // Sem módulo nativo (web) ou sem permissão: o timer segue, só sem aviso externo.
    }
  };
  chain = chain.then(run, run);
  return chain;
}
