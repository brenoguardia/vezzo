import { useEffect, useMemo, useState } from "react";
import { fetchLogs } from "@/api/logs";
import { addDays, type Ymd } from "@/shared/dates";
import type { HistoryEntry, HistoryLogs } from "@/shared/habit-history";
import type { LogDto } from "@/shared/schemas";
import { MAX_RANGE_DAYS } from "@/shared/schemas";
import { useHabitsStore } from "@/store/habits";

export type HabitHistory = {
  status: "loading" | "ready" | "error";
  /** Servidor + aparelho (o que está no aparelho vence: tem as mudanças ainda na fila). */
  logs: HistoryLogs;
  /** Primeiro dia coberto pelo histórico carregado. */
  from: Ymd;
  retry: () => void;
};

type Result = { key: string; status: "ready" | "error"; logs: LogDto[] };

/**
 * Registros do hábito desde a criação, limitados aos últimos `MAX_RANGE_DAYS` dias (teto da API).
 * O store só guarda 90 dias; o resto vem de `GET /v1/logs` numa única chamada.
 */
export function useHabitHistory(habitId: string, createdOn: Ymd, today: Ymd): HabitHistory {
  const earliest = addDays(today, -(MAX_RANGE_DAYS - 1));
  const from = createdOn > earliest ? createdOn : earliest;
  const [attempt, setAttempt] = useState(0);
  const key = `${habitId}|${from}|${today}|${attempt}`;
  const [result, setResult] = useState<Result | null>(null);
  const local = useHabitsStore((s) => s.logs);

  useEffect(() => {
    let cancelled = false;
    fetchLogs(from, today)
      .then((logs) => !cancelled && setResult({ key, status: "ready", logs }))
      .catch(() => !cancelled && setResult({ key, status: "error", logs: [] }));
    return () => {
      cancelled = true;
    };
  }, [from, today, key]);

  const current = result && result.key === key ? result : null;
  const logs = useMemo<HistoryLogs>(() => {
    const map = new Map<Ymd, HistoryEntry>();
    for (const l of current?.logs ?? []) {
      if (l.habitId === habitId) map.set(l.date, { status: l.status, value: l.value });
    }
    const prefix = `${habitId}:`;
    for (const [k, v] of Object.entries(local)) {
      if (k.startsWith(prefix)) map.set(k.slice(prefix.length), { status: v.status, value: v.value });
    }
    return map;
  }, [current, local, habitId]);

  return { status: current?.status ?? "loading", logs, from, retry: () => setAttempt((n) => n + 1) };
}
