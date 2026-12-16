// Histórico de UM hábito: calendário mensal, pontuação e totais. Funções puras, sem relógio nem rede.
import { addDays, diffDays, eachDay, startOfWeek, type Ymd } from "./dates";
import { nextDue, type StatusMap } from "./frequency";
import type { LogStatus } from "./logs";
import { type StatHabit, scheduled, streaks } from "./stats";

/** Registro de um dia do hábito (o que o servidor e o store guardam, sem o id). */
export type HistoryEntry = { status: LogStatus; value: number };
export type HistoryLogs = ReadonlyMap<Ymd, HistoryEntry>;

// Os status de um mapa de registros são pedidos a cada célula; guarda-se por mapa.
const statusCache = new WeakMap<HistoryLogs, StatusMap>();
function statusesOf(logs: HistoryLogs): StatusMap {
  let statuses = statusCache.get(logs);
  if (!statuses) {
    statuses = new Map([...logs].map(([date, e]) => [date, e.status]));
    statusCache.set(logs, statuses);
  }
  return statuses;
}

/** `YYYY-MM`. */
export type Month = string;

export const monthOf = (date: Ymd): Month => date.slice(0, 7);
export const firstOfMonth = (month: Month): Ymd => `${month}-01`;

export function addMonths(month: Month, amount: number): Month {
  const [y = 0, m = 1] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + amount;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

export function lastOfMonth(month: Month): Ymd {
  return addDays(firstOfMonth(addMonths(month, 1)), -1);
}

/** Estado visual de um dia do calendário. */
export type CellState =
  | "done" // cumprido
  | "missed" // agendado e passou sem cumprir
  | "skipped" // pulado de propósito
  | "pending" // hoje, ainda não cumprido
  | "upcoming" // agendado para depois de hoje
  | "off"; // sem agendamento e sem registro

export function cellState(habit: StatHabit, logs: HistoryLogs, date: Ymd, today: Ymd): CellState {
  const status = logs.get(date)?.status;
  if (status === "DONE") return "done";
  if (status === "SKIPPED") return "skipped";
  const statuses = statusesOf(logs);
  if (habit.intervalDays && date > today) {
    // Só o próximo vencimento é conhecido; dias depois dele dependem de o hábito ser feito antes.
    const due = nextDue({ createdAt: habit.createdAt, intervalDays: habit.intervalDays }, statuses);
    return !habit.archivedOn && date === due ? "upcoming" : "off";
  }
  if (!scheduled(habit, date, statuses)) return "off";
  if (date > today) return "upcoming";
  return date === today ? "pending" : "missed";
}

export type CalendarCell = { date: Ymd; inMonth: boolean; state: CellState };

/** Semanas (segunda a domingo) que cobrem o mês; dias de fora do mês vêm marcados com `inMonth: false`. */
export function monthGrid(habit: StatHabit, logs: HistoryLogs, month: Month, today: Ymd): CalendarCell[][] {
  const first = firstOfMonth(month);
  const start = startOfWeek(first);
  const weeks = Math.ceil((diffDays(start, lastOfMonth(month)) + 1) / 7);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d);
      const inMonth = monthOf(date) === month;
      return { date, inMonth, state: inMonth ? cellState(habit, logs, date, today) : "off" };
    }),
  );
}

/** Meia-vida da pontuação, em dias agendados: um dia de 14 agendamentos atrás pesa metade do mais recente. */
export const SCORE_HALF_LIFE = 14;
/** Só os últimos dias entram na pontuação, para um hábito antigo não ficar preso ao passado. */
export const SCORE_WINDOW_DAYS = 180;

/**
 * Pontuação do hábito (0–100): média ponderada da conclusão dos dias agendados, com os mais recentes pesando mais.
 * Pulados não contam; hoje só conta se já foi cumprido (hoje pendente ainda pode ser feito).
 * `null` quando ainda não há dia contável.
 */
export function habitScore(habit: StatHabit, logs: HistoryLogs, today: Ymd): number | null {
  const from = addDays(today, -(SCORE_WINDOW_DAYS - 1));
  const counted: boolean[] = [];
  for (const date of eachDay(from, today)) {
    const entry = logs.get(date);
    if (entry?.status === "SKIPPED") continue;
    if (!scheduled(habit, date, statusesOf(logs)) && entry?.status !== "DONE") continue;
    const done = entry?.status === "DONE";
    if (date === today && !done) continue;
    counted.push(done);
  }
  if (counted.length === 0) return null;
  let weighted = 0;
  let total = 0;
  counted.forEach((done, i) => {
    const age = counted.length - 1 - i;
    const weight = 0.5 ** (age / SCORE_HALF_LIFE);
    total += weight;
    if (done) weighted += weight;
  });
  return Math.round((weighted / total) * 100);
}

export type HabitTotals = { done: number; missed: number; skipped: number; rate: number | null };

/** Contagem de dias desde a criação (limitada a `from`, quando o histórico carregado começa depois). */
export function habitTotals(habit: StatHabit, logs: HistoryLogs, today: Ymd, from: Ymd = habit.createdAt): HabitTotals {
  let done = 0;
  let missed = 0;
  let skipped = 0;
  const start = from > habit.createdAt ? from : habit.createdAt;
  for (const date of eachDay(start, today)) {
    const state = cellState(habit, logs, date, today);
    if (state === "done") done += 1;
    else if (state === "missed") missed += 1;
    else if (state === "skipped") skipped += 1;
  }
  const counted = done + missed;
  return { done, missed, skipped, rate: counted ? done / counted : null };
}

/** Série atual e melhor série do hábito (dias agendados seguidos cumpridos; o dia sem agendamento não quebra). */
export function habitStreaks(
  habit: StatHabit,
  logs: HistoryLogs,
  today: Ymd,
  from: Ymd = habit.createdAt,
): { current: number; best: number } {
  const start = from > habit.createdAt ? from : habit.createdAt;
  const entries = [...logs].map(([date, e]) => ({ habitId: habit.id, date, status: e.status }));
  return streaks([{ ...habit, createdAt: start }], entries, today);
}

export type ValueTotals = { week: number; month: number; year: number; all: number };

/** Soma dos valores registrados na semana, no mês e no ano de `today`, e no histórico carregado. */
export function valueTotals(logs: HistoryLogs, today: Ymd): ValueTotals {
  const week = startOfWeek(today);
  const month = `${monthOf(today)}-01`;
  const year = `${today.slice(0, 4)}-01-01`;
  const totals: ValueTotals = { week: 0, month: 0, year: 0, all: 0 };
  for (const [date, entry] of logs) {
    if (date > today || entry.status === "SKIPPED") continue;
    totals.all += entry.value;
    if (date >= year) totals.year += entry.value;
    if (date >= month) totals.month += entry.value;
    if (date >= week) totals.week += entry.value;
  }
  return totals;
}

export type DayBar = { date: Ymd; day: number /** 0–1 em relação à meta do dia. */; ratio: number; done: boolean };

/** Uma barra por dia do mês (valor ÷ meta, limitado a 1), para o gráfico mensal. */
export function monthBars(logs: HistoryLogs, month: Month, goal: number): DayBar[] {
  return eachDay(firstOfMonth(month), lastOfMonth(month)).map((date) => {
    const entry = logs.get(date);
    const value = entry && entry.status !== "SKIPPED" ? entry.value : 0;
    return {
      date,
      day: Number(date.slice(8)),
      ratio: goal > 0 ? Math.min(1, value / goal) : 0,
      done: entry?.status === "DONE",
    };
  });
}
