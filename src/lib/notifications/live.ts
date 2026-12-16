import { createURL } from "expo-linking";
import { t } from "@/i18n";
import type { TimerState } from "@/shared/timer";
import { formatDuration } from "@/shared/timer";
import { type LiveView, liveView } from "@/shared/timer-live";
import { endLive, showLive } from "../../../modules/vezzo-live";

/**
 * Atualização ao vivo do timer (Android 16+: notificação promovida, que a Now Bar da Samsung exibe; antes disso, uma
 * notificação em andamento comum). O relógio é do sistema, então não há ticks de JS. Sem timer, concluído ou sem o
 * módulo nativo (iOS, web), encerra ou não faz nada.
 */
export function syncTimerLive(
  state: TimerState | null,
  habit: { name: string; emoji: string } | null,
  now = Date.now(),
): void {
  try {
    const view = habit ? liveView(state, now) : null;
    if (!state || !habit || !view) {
      endLive();
      return;
    }
    const phase = phaseLabel(view);
    const rounds = view.mode === "interval" ? t("timer.round", { round: view.round, rounds: view.rounds }) : null;
    const frozen =
      view.frozenMs === null ? null : formatDuration(view.frozenMs, view.mode === "stopwatch" ? "down" : "up");
    showLive({
      title: `${habit.emoji} ${habit.name}`,
      text: [phase, rounds, frozen].filter(Boolean).join(" · "),
      startedAt: view.startedAt,
      endsAt: view.endsAt,
      progress: view.progress,
      progressEndsAt: view.progressEndsAt,
      shortText: phase,
      deepLink: createURL(`/habit/${state.habitId}/timer`),
      channelName: t("timer.running"),
      // O app fechado não troca de fase: some no fim dela (o aviso agendado e a reabertura retomam).
      timeoutAfterMs: view.endsAt === null ? null : Math.max(1000, view.endsAt - now),
    });
  } catch {
    // Sem módulo nativo ou sem permissão: o timer segue, só sem a notificação ao vivo.
  }
}

function phaseLabel(view: LiveView): string {
  if (view.paused) return t("timer.phase.paused");
  if (view.mode === "stopwatch") return t("timer.phase.stopwatch");
  return t(view.phase === "focus" ? "timer.phase.focus" : "timer.phase.break");
}
