// Frequência "a cada N dias" (docs/02): o ciclo recomeça no último dia feito ou pulado. Funções puras.
import { addDays, type Ymd } from "./dates";
import type { LogStatus } from "./logs";

/** Status do hábito por data local (só os dias com registro). */
export type StatusMap = ReadonlyMap<Ymd, LogStatus>;

export const MIN_INTERVAL_DAYS = 2;
/** O cliente guarda 90 dias de registros; com até 60 dias o último "feito" sempre cabe na janela. */
export const MAX_INTERVAL_DAYS = 60;

export type IntervalHabit = { createdAt: Ymd; intervalDays: number };

type Walk = { through: Ymd; due: Ymd; dates: Set<Ymd> };

// A caminhada de um hábito é cara de refazer a cada dia consultado; guarda-se por mapa de status.
const cache = new WeakMap<StatusMap, Map<string, Walk>>();

function walkOf(habit: IntervalHabit, statuses: StatusMap): Walk {
  let perMap = cache.get(statuses);
  if (!perMap) {
    perMap = new Map();
    cache.set(statuses, perMap);
  }
  const key = `${habit.createdAt}|${habit.intervalDays}`;
  let walk = perMap.get(key);
  if (!walk) {
    walk = { through: addDays(habit.createdAt, -1), due: habit.createdAt, dates: new Set() };
    perMap.set(key, walk);
  }
  return walk;
}

function extend(walk: Walk, habit: IntervalHabit, statuses: StatusMap, upto: Ymd): void {
  while (walk.through < upto) {
    const date = addDays(walk.through, 1);
    const status = statuses.get(date);
    const closed = status === "DONE" || status === "SKIPPED";
    // Dia com registro conta como agendado (feito antes do prazo também vale); vencido segue agendado até ser feito.
    if (date >= walk.due || closed) walk.dates.add(date);
    if (closed) walk.due = addDays(date, habit.intervalDays);
    walk.through = date;
  }
}

/**
 * O dia está agendado? Vale a partir do vencimento (último feito/pulado + N; sem registro, a criação) e continua
 * valendo, como atraso, até o hábito ser feito ou pulado. Registros anteriores ao vencimento reiniciam o ciclo.
 */
export function intervalScheduled(habit: IntervalHabit, statuses: StatusMap, date: Ymd): boolean {
  if (date < habit.createdAt) return false;
  const walk = walkOf(habit, statuses);
  extend(walk, habit, statuses, date);
  return walk.dates.has(date);
}

/** Próximo vencimento a partir dos registros existentes (pode estar no passado: hábito atrasado). */
export function nextDue(habit: IntervalHabit, statuses: StatusMap): Ymd {
  let last: Ymd = addDays(habit.createdAt, -1);
  for (const date of statuses.keys()) if (date > last) last = date;
  const walk = walkOf(habit, statuses);
  extend(walk, habit, statuses, last);
  return walk.due;
}
