import { describe, expect, it } from "@jest/globals";
import type { HabitDto } from "@/shared/schemas";
import { activeHabits, todayItems, todaySummary } from "./selectors";

const mk = (id: string, over: Partial<HabitDto> = {}): HabitDto => ({
  id,
  templateId: null,
  name: id,
  emoji: "💧",
  goalValue: 1,
  goalUnit: "BOOLEAN",
  days: [0, 1, 2, 3, 4, 5, 6],
  reminders: [],
  quickActions: true,
  order: 0,
  archivedAt: null,
  createdAt: "2026-10-01T12:00:00.000Z",
  ...over,
});
const D = "2026-11-10"; // terça (índice 1)

describe("todayItems", () => {
  it("filtra por dia agendado, arquivados e ordena", () => {
    const habits = [
      mk("b", { order: 2 }),
      mk("a", { order: 1 }),
      mk("seg", { days: [0] }),
      mk("arq", { archivedAt: "2026-11-01T00:00:00.000Z" }),
    ];
    expect(todayItems(habits, {}, D, "UTC").map((i) => i.habit.id)).toEqual(["a", "b"]);
  });
  it("anexa o log do dia", () => {
    const items = todayItems([mk("a")], { [`a:${D}`]: { value: 1, status: "DONE" } }, D, "UTC");
    expect(items[0]?.log?.status).toBe("DONE");
  });
});

describe("todaySummary", () => {
  it("conta feitos e agendados ignorando arquivados", () => {
    const habits = [mk("a"), mk("b"), mk("arq", { archivedAt: "2026-11-01T00:00:00.000Z" })];
    const s = todaySummary(habits, { [`a:${D}`]: { value: 1, status: "DONE" } }, D, "UTC");
    expect(s).toMatchObject({ done: 1, counted: 2 });
  });
});

describe("activeHabits", () => {
  it("remove arquivados", () => {
    expect(activeHabits([mk("a"), mk("b", { archivedAt: "x" })]).map((h) => h.id)).toEqual(["a"]);
  });
});

describe("todayItems · a cada N dias", () => {
  const every3 = mk("rega", { intervalDays: 3, createdAt: "2026-11-01T12:00:00.000Z" });
  const done = (date: string) => ({ [`rega:${date}`]: { value: 1, status: "DONE" as const } });

  it("só aparece no dia do vencimento (ou depois, atrasado)", () => {
    expect(todayItems([every3], done("2026-11-08"), "2026-11-09", "UTC")).toHaveLength(0);
    expect(todayItems([every3], done("2026-11-08"), "2026-11-10", "UTC")).toHaveLength(0);
    expect(todayItems([every3], done("2026-11-08"), "2026-11-11", "UTC")).toHaveLength(1);
    expect(todayItems([every3], done("2026-11-08"), "2026-11-12", "UTC")).toHaveLength(1);
  });

  it("feito hoje antes do prazo continua na lista do dia, como cumprido", () => {
    const items = todayItems([every3], done("2026-11-09"), "2026-11-09", "UTC");
    expect(items).toHaveLength(1);
    expect(items[0]?.log?.status).toBe("DONE");
  });

  it("o resumo do dia conta só os hábitos que vencem", () => {
    const summary = todaySummary([every3, mk("agua")], done("2026-11-08"), "2026-11-09", "UTC");
    expect(summary.scheduled).toBe(1);
  });
});
