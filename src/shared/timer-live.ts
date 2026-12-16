// Modelo da notificação ao vivo do timer (Live Updates do Android / Now Bar). Puro: sem relógio, rede nem i18n.
// O texto (título, fase, rodada) é montado no cliente com i18n; aqui só os instantes e o avanço.
import { elapsedAt, phaseAt, type TimerState, totalMs } from "./timer";

export type LiveView = {
  phase: "focus" | "break";
  mode: TimerState["config"]["mode"];
  round: number;
  rounds: number;
  /** Timer pausado: sem relógio correndo; `frozenMs` é o tempo parado (restante, ou decorrido no cronômetro). */
  paused: boolean;
  frozenMs: number | null;
  /** Cronômetro correndo: instante (ms) em que "começou" (já descontado o tempo acumulado). */
  startedAt: number | null;
  /** Contagem regressiva correndo: instante (ms) em que a fase atual termina. */
  endsAt: number | null;
  /** Avanço do timer inteiro, de 0 a 100; `null` no cronômetro. */
  progress: number | null;
};

/** O que mostrar agora; `null` quando não há o que mostrar (sem timer ou já concluído). */
export function liveView(state: TimerState | null, now: number): LiveView | null {
  if (!state) return null;
  const info = phaseAt(state, now);
  if (info.phase === "done") return null;
  const { mode } = state.config;
  const elapsed = elapsedAt(state, now);
  const total = totalMs(state.config);
  const base = {
    phase: info.phase,
    mode,
    round: info.round,
    rounds: info.rounds,
    progress: total === null ? null : Math.min(100, Math.max(0, Math.round((elapsed / total) * 100))),
  };
  if (!state.running) {
    return { ...base, paused: true, frozenMs: info.remainingMs ?? elapsed, startedAt: null, endsAt: null };
  }
  if (info.remainingMs === null) {
    return { ...base, paused: false, frozenMs: null, startedAt: now - elapsed, endsAt: null };
  }
  return { ...base, paused: false, frozenMs: null, startedAt: null, endsAt: now + info.remainingMs };
}
