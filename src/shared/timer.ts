// Timer de foco de um hábito em minutos: cronômetro, contagem regressiva e intervalos (foco/pausa).
// Tudo é calculado a partir de instantes (`now` em ms), nunca por contagem de ticks: o resultado é o mesmo com o
// app em segundo plano, depois de fechado ou com o relógio atrasado pelo JavaScript. Sem relógio nem rede aqui.
import type { Ymd } from "./dates";

export type TimerMode = "stopwatch" | "countdown" | "interval";
export type TimerPhase = "focus" | "break" | "done";

export type TimerConfig =
  | { mode: "stopwatch" }
  | { mode: "countdown"; focusMs: number }
  | { mode: "interval"; focusMs: number; breakMs: number; rounds: number };

export interface TimerState {
  habitId: string;
  /** Data local de início (fuso do perfil): o dia que recebe os minutos, mesmo se o timer cruzar a meia-noite. */
  startDate: Ymd;
  config: TimerConfig;
  running: boolean;
  /** Instante (ms) da última retomada; `null` com o timer pausado. */
  resumedAt: number | null;
  /** Tempo acumulado (ms) antes da última retomada. */
  elapsedMs: number;
}

export const MINUTE_MS = 60_000;
export const MIN_MINUTES = 1;
export const MAX_MINUTES = 180;
export const MAX_ROUNDS = 12;

export const DEFAULT_FOCUS_MINUTES = 25;
export const DEFAULT_BREAK_MINUTES = 5;
export const DEFAULT_ROUNDS = 4;

export const minutes = (n: number) => n * MINUTE_MS;

/** Passo do seletor de minutos: de 1 em 1 até 10 e de 5 em 5 depois, dentro de 1–180. */
export function stepMinutes(value: number, direction: 1 | -1): number {
  const next = direction === 1 ? (value < 10 ? value + 1 : value + 5) : value <= 10 ? value - 1 : value - 5;
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, next));
}

/** Meta de uma contagem regressiva para o que falta no dia (ou a meta inteira se já foi cumprida), em 1–180 min. */
export function suggestedMinutes(goal: number, doneToday: number): number {
  const left = goal - doneToday;
  const value = Math.round(left > 0 ? left : goal);
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, value));
}

/** Duração total (ms) de um timer com fim; `null` no cronômetro. */
export function totalMs(config: TimerConfig): number | null {
  switch (config.mode) {
    case "stopwatch":
      return null;
    case "countdown":
      return config.focusMs;
    case "interval":
      return config.rounds * config.focusMs + (config.rounds - 1) * config.breakMs;
  }
}

export function startTimer(habitId: string, startDate: Ymd, config: TimerConfig, now: number): TimerState {
  return { habitId, startDate, config, running: true, resumedAt: now, elapsedMs: 0 };
}

/** Tempo decorrido (ms); nos timers com fim, nunca passa da duração total. */
export function elapsedAt(state: TimerState, now: number): number {
  const live = state.running && state.resumedAt !== null ? Math.max(0, now - state.resumedAt) : 0;
  const elapsed = state.elapsedMs + live;
  const total = totalMs(state.config);
  return total === null ? elapsed : Math.min(elapsed, total);
}

export function pauseTimer(state: TimerState, now: number): TimerState {
  if (!state.running) return state;
  return { ...state, running: false, resumedAt: null, elapsedMs: elapsedAt(state, now) };
}

export function resumeTimer(state: TimerState, now: number): TimerState {
  if (state.running || isFinished(state, now)) return state;
  return { ...state, running: true, resumedAt: now };
}

type Segment = { phase: "focus" | "break"; round: number; start: number; end: number };

/** Trechos em ordem: foco 1, pausa 1, …, foco N (não há pausa depois da última rodada). */
function segments(config: TimerConfig): Segment[] {
  if (config.mode === "stopwatch") return [];
  if (config.mode === "countdown") return [{ phase: "focus", round: 1, start: 0, end: config.focusMs }];
  const out: Segment[] = [];
  let at = 0;
  for (let round = 1; round <= config.rounds; round += 1) {
    out.push({ phase: "focus", round, start: at, end: at + config.focusMs });
    at += config.focusMs;
    if (round < config.rounds) {
      out.push({ phase: "break", round, start: at, end: at + config.breakMs });
      at += config.breakMs;
    }
  }
  return out;
}

export type PhaseInfo = {
  phase: TimerPhase;
  /** Rodada atual (1 no cronômetro e na contagem regressiva). */
  round: number;
  rounds: number;
  /** Tempo que falta na fase (ms); `null` no cronômetro. */
  remainingMs: number | null;
  /** Avanço da fase, de 0 a 1; `null` no cronômetro. */
  progress: number | null;
};

export function phaseAt(state: TimerState, now: number): PhaseInfo {
  const { config } = state;
  const rounds = config.mode === "interval" ? config.rounds : 1;
  if (config.mode === "stopwatch") return { phase: "focus", round: 1, rounds, remainingMs: null, progress: null };
  const elapsed = elapsedAt(state, now);
  const current = segments(config).find((s) => elapsed < s.end);
  if (!current) return { phase: "done", round: rounds, rounds, remainingMs: 0, progress: 1 };
  const length = current.end - current.start;
  return {
    phase: current.phase,
    round: current.round,
    rounds,
    remainingMs: current.end - elapsed,
    progress: (elapsed - current.start) / length,
  };
}

export const isFinished = (state: TimerState, now: number): boolean => phaseAt(state, now).phase === "done";

/** Tempo de foco (ms) já cumprido: tudo no cronômetro; só as fases de foco nos demais. */
export function creditedMs(state: TimerState, now: number): number {
  const elapsed = elapsedAt(state, now);
  if (state.config.mode === "stopwatch") return elapsed;
  return segments(state.config)
    .filter((s) => s.phase === "focus")
    .reduce((sum, s) => sum + Math.max(0, Math.min(elapsed, s.end) - s.start), 0);
}

/** Minutos a registrar no hábito: o foco cumprido arredondado ao minuto (menos de 30 s não conta). */
export const creditedMinutes = (state: TimerState, now: number): number =>
  Math.round(creditedMs(state, now) / MINUTE_MS);

export type Boundary = {
  /** Instante (ms) em que a fase atual termina. */
  at: number;
  /** Fase que começa nesse instante. */
  next: TimerPhase;
};

/** Próximos fins de fase de um timer em andamento, para agendar avisos com o app fechado. */
export function upcomingBoundaries(state: TimerState, now: number, limit = 4): Boundary[] {
  if (!state.running) return [];
  const elapsed = elapsedAt(state, now);
  const all = segments(state.config);
  return all
    .map((s, i) => ({ end: s.end, next: (all[i + 1]?.phase ?? "done") as TimerPhase }))
    .filter((b) => b.end > elapsed)
    .slice(0, limit)
    .map((b) => ({ at: now + (b.end - elapsed), next: b.next }));
}

/**
 * "05:00" ou "1:05:00". Contagem regressiva arredonda para cima (mostra 00:01 até zerar de verdade);
 * o cronômetro, para baixo (começa em 00:00).
 */
export function formatDuration(ms: number, rounding: "up" | "down" = "up"): string {
  const seconds = Math.max(0, ms) / 1000;
  const total = rounding === "up" ? Math.ceil(seconds) : Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}
