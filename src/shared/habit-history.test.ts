import { describe, expect, it } from "vitest";
import {
  addMonths,
  cellState,
  type HistoryEntry,
  type HistoryLogs,
  habitScore,
  habitStreaks,
  habitTotals,
  lastOfMonth,
  monthBars,
  monthGrid,
  valueTotals,
} from "./habit-history";
import type { StatHabit } from "./stats";

// 2026-11-01 é domingo; 2026-11-09 é segunda.
const daily: StatHabit = { id: "h", days: [0, 1, 2, 3, 4, 5, 6], createdAt: "2026-10-01" };
const mwf: StatHabit = { id: "h", days: [0, 2, 4], createdAt: "2026-10-01" };
const logs = (entries: Record<string, Partial<HistoryEntry>>): HistoryLogs =>
  new Map(Object.entries(entries).map(([date, e]) => [date, { status: "DONE", value: 1, ...e }]));

describe("meses", () => {
  it("soma meses atravessando o ano", () => {
    expect(addMonths("2026-11", 1)).toBe("2026-12");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-03", -15)).toBe("2024-12");
  });
  it("acha o último dia, inclusive em fevereiro bissexto", () => {
    expect(lastOfMonth("2026-11")).toBe("2026-11-30");
    expect(lastOfMonth("2028-02")).toBe("2028-02-29");
    expect(lastOfMonth("2026-02")).toBe("2026-02-28");
  });
});

describe("cellState", () => {
  const today = "2026-11-10";
  it("cumprido vence mesmo sem agendamento", () => {
    expect(cellState(mwf, logs({ "2026-11-03": {} }), "2026-11-03", today)).toBe("done");
  });
  it("agendado e passado sem registro é falho; hoje é pendente; depois de hoje é próximo", () => {
    expect(cellState(daily, logs({}), "2026-11-05", today)).toBe("missed");
    expect(cellState(daily, logs({}), today, today)).toBe("pending");
    expect(cellState(daily, logs({}), "2026-11-11", today)).toBe("upcoming");
  });
  it("dia fora do agendamento e sem registro é neutro", () => {
    expect(cellState(mwf, logs({}), "2026-11-03", today)).toBe("off");
  });
  it("parcial (PENDING com valor) em dia passado conta como falho", () => {
    expect(cellState(daily, logs({ "2026-11-05": { status: "PENDING", value: 0.5 } }), "2026-11-05", today)).toBe(
      "missed",
    );
  });
  it("pulado é pulado", () => {
    expect(cellState(daily, logs({ "2026-11-05": { status: "SKIPPED" } }), "2026-11-05", today)).toBe("skipped");
  });
  it("antes da criação e depois do arquivamento é neutro", () => {
    expect(cellState(daily, logs({}), "2026-09-30", today)).toBe("off");
    expect(cellState({ ...daily, archivedOn: "2026-11-05" }, logs({}), "2026-11-06", today)).toBe("off");
  });
});

describe("monthGrid", () => {
  it("cobre o mês em semanas de segunda a domingo", () => {
    const grid = monthGrid(daily, logs({}), "2026-11", "2026-11-10");
    // 1º de novembro de 2026 é domingo: a primeira semana começa em 26/10.
    expect(grid[0]?.[0]).toMatchObject({ date: "2026-10-26", inMonth: false });
    expect(grid[0]?.[6]).toMatchObject({ date: "2026-11-01", inMonth: true });
    expect(grid).toHaveLength(6); // 26/10 a 06/12
    expect(grid.every((w) => w.length === 7)).toBe(true);
    expect(grid.flat().filter((c) => c.inMonth)).toHaveLength(30);
  });
  it("fevereiro de 2027 (28 dias, começa na segunda) cabe em 4 semanas", () => {
    expect(monthGrid(daily, logs({}), "2027-02", "2027-02-10")).toHaveLength(4);
  });
  it("dias de fora do mês nunca ganham estado", () => {
    const grid = monthGrid(daily, logs({ "2026-10-30": {} }), "2026-11", "2026-11-10");
    expect(grid.flat().find((c) => c.date === "2026-10-30")?.state).toBe("off");
  });
});

describe("habitScore", () => {
  const today = "2026-11-10";
  it("é null sem dia contável", () => {
    expect(habitScore({ ...daily, createdAt: today }, logs({}), today)).toBeNull();
  });
  it("hoje pendente não derruba a pontuação", () => {
    const all = logs(Object.fromEntries(["2026-11-08", "2026-11-09"].map((d) => [d, {}])));
    expect(habitScore({ ...daily, createdAt: "2026-11-08" }, all, today)).toBe(100);
  });
  it("tudo cumprido dá 100 e nada cumprido dá 0", () => {
    const all = logs(Object.fromEntries(eachDays("2026-10-01", "2026-11-09")));
    expect(habitScore(daily, all, today)).toBe(100);
    expect(habitScore({ ...daily, createdAt: "2026-11-05" }, logs({}), today)).toBe(0);
  });
  it("dias recentes pesam mais que os antigos", () => {
    const habit = { ...daily, createdAt: "2026-10-01" };
    const missedRecently = logs(Object.fromEntries(eachDays("2026-10-01", "2026-11-05")));
    const missedLongAgo = logs(Object.fromEntries(eachDays("2026-10-06", "2026-11-09")));
    expect(habitScore(habit, missedLongAgo, today)).toBeGreaterThan(habitScore(habit, missedRecently, today) ?? 0);
  });
  it("pulados saem do cálculo", () => {
    const habit = { ...daily, createdAt: "2026-11-07" };
    const mixed = logs({ "2026-11-07": {}, "2026-11-08": { status: "SKIPPED" }, "2026-11-09": {} });
    expect(habitScore(habit, mixed, today)).toBe(100);
  });
  it("só considera os dias agendados", () => {
    // seg (02), qua (04), sex (06) cumpridos; os dias sem agendamento não pesam como falha.
    const all = logs({ "2026-11-02": {}, "2026-11-04": {}, "2026-11-06": {}, "2026-11-09": {} });
    expect(habitScore({ ...mwf, createdAt: "2026-11-02" }, all, "2026-11-09")).toBe(100);
  });
});

function eachDays(from: string, to: string): [string, Partial<HistoryEntry>][] {
  const out: [string, Partial<HistoryEntry>][] = [];
  for (let d = from; d <= to; d = new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)) {
    out.push([d, {}]);
  }
  return out;
}

describe("habitTotals", () => {
  it("conta feitos, falhos e pulados e calcula a taxa sem os pulados", () => {
    const h = { ...daily, createdAt: "2026-11-05" };
    const l = logs({ "2026-11-05": {}, "2026-11-06": { status: "SKIPPED" }, "2026-11-07": {} });
    // dias 05–09 passados + hoje (10, pendente): feitos 05 e 07; pulado 06; falhos 08 e 09.
    expect(habitTotals(h, l, "2026-11-10")).toEqual({ done: 2, missed: 2, skipped: 1, rate: 0.5 });
  });
  it("taxa é null sem dia contável", () => {
    expect(habitTotals({ ...daily, createdAt: "2026-11-10" }, logs({}), "2026-11-10").rate).toBeNull();
  });
  it("respeita o início do histórico carregado", () => {
    expect(habitTotals(daily, logs({}), "2026-11-10", "2026-11-08").missed).toBe(2);
  });
});

describe("habitStreaks", () => {
  it("série atual e melhor só deste hábito", () => {
    const l = logs({ "2026-11-01": {}, "2026-11-02": {}, "2026-11-03": {}, "2026-11-05": {}, "2026-11-06": {} });
    const h = { ...daily, createdAt: "2026-11-01" };
    expect(habitStreaks(h, l, "2026-11-06")).toEqual({ current: 2, best: 3 });
  });
  it("hoje pendente não zera a série", () => {
    const l = logs({ "2026-11-08": {}, "2026-11-09": {} });
    expect(habitStreaks({ ...daily, createdAt: "2026-11-08" }, l, "2026-11-10").current).toBe(2);
  });
});

describe("valueTotals", () => {
  it("soma semana, mês, ano e total; ignora pulados e datas futuras", () => {
    const l = logs({
      "2026-11-10": { value: 10 }, // terça: semana, mês, ano
      "2026-11-09": { value: 5 }, // segunda: semana
      "2026-11-02": { value: 7 }, // mês anterior à semana
      "2026-10-20": { value: 3 }, // outro mês, mesmo ano
      "2025-12-31": { value: 100 }, // ano passado
      "2026-11-11": { value: 50 }, // futuro
      "2026-11-08": { value: 9, status: "SKIPPED" },
    });
    expect(valueTotals(l, "2026-11-10")).toEqual({ week: 15, month: 22, year: 25, all: 125 });
  });
});

describe("monthBars", () => {
  it("uma barra por dia, valor ÷ meta limitado a 1", () => {
    const bars = monthBars(logs({ "2026-11-02": { value: 1.25 }, "2026-11-03": { value: 5 } }), "2026-11", 2.5);
    expect(bars).toHaveLength(30);
    expect(bars[0]).toMatchObject({ day: 1, ratio: 0, done: false });
    expect(bars[1]).toMatchObject({ day: 2, ratio: 0.5 });
    expect(bars[2]?.ratio).toBe(1);
  });
  it("pulado não vira barra", () => {
    expect(monthBars(logs({ "2026-11-02": { value: 2, status: "SKIPPED" } }), "2026-11", 2)[1]?.ratio).toBe(0);
  });
});
