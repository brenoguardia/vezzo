import { describe, expect, it } from "vitest";
import type { Ymd } from "./dates";
import { intervalScheduled, nextDue, type StatusMap } from "./frequency";
import type { LogStatus } from "./logs";

const habit = { createdAt: "2026-11-01", intervalDays: 3 };
const map = (entries: Record<Ymd, LogStatus>): StatusMap => new Map(Object.entries(entries));
const scheduledDays = (statuses: StatusMap, from: Ymd, to: Ymd) => {
  const out: Ymd[] = [];
  for (let d = from; d <= to; d = `2026-11-${String(Number(d.slice(8)) + 1).padStart(2, "0")}`) {
    if (intervalScheduled(habit, statuses, d)) out.push(d);
  }
  return out;
};

describe("frequência a cada N dias", () => {
  it("sem registro, vence na criação e segue atrasado até ser feito", () => {
    const s = map({});
    expect(scheduledDays(s, "2026-11-01", "2026-11-04")).toEqual([
      "2026-11-01",
      "2026-11-02",
      "2026-11-03",
      "2026-11-04",
    ]);
    expect(nextDue(habit, s)).toBe("2026-11-01");
  });

  it("feito no dia: o próximo vencimento é daqui a N dias", () => {
    const s = map({ "2026-11-01": "DONE" });
    expect(scheduledDays(s, "2026-11-01", "2026-11-05")).toEqual(["2026-11-01", "2026-11-04", "2026-11-05"]);
    expect(nextDue(habit, s)).toBe("2026-11-04");
  });

  it("feito antes do prazo reinicia o ciclo a partir daquele dia", () => {
    const s = map({ "2026-11-01": "DONE", "2026-11-02": "DONE" });
    expect(intervalScheduled(habit, s, "2026-11-02")).toBe(true); // o dia feito conta como agendado
    expect(intervalScheduled(habit, s, "2026-11-04")).toBe(false); // o vencimento antigo não vale mais
    expect(intervalScheduled(habit, s, "2026-11-05")).toBe(true);
    expect(nextDue(habit, s)).toBe("2026-11-05");
  });

  it("atrasado: depois do vencimento todo dia é agendado, e feito tarde reinicia daquele dia", () => {
    const s = map({ "2026-11-01": "DONE", "2026-11-06": "DONE" });
    expect(scheduledDays(s, "2026-11-04", "2026-11-09")).toEqual([
      "2026-11-04",
      "2026-11-05",
      "2026-11-06",
      "2026-11-09",
    ]);
    expect(nextDue(habit, s)).toBe("2026-11-09");
  });

  it("pular também reinicia o ciclo", () => {
    const s = map({ "2026-11-01": "DONE", "2026-11-04": "SKIPPED" });
    expect(intervalScheduled(habit, s, "2026-11-04")).toBe(true);
    expect(intervalScheduled(habit, s, "2026-11-06")).toBe(false);
    expect(nextDue(habit, s)).toBe("2026-11-07");
  });

  it("antes da criação nada é agendado", () => {
    expect(intervalScheduled(habit, map({}), "2026-10-31")).toBe(false);
  });

  it("consultar fora de ordem dá o mesmo resultado", () => {
    const s = map({ "2026-11-01": "DONE" });
    expect(intervalScheduled(habit, s, "2026-11-05")).toBe(true);
    expect(intervalScheduled(habit, s, "2026-11-02")).toBe(false);
    expect(intervalScheduled(habit, s, "2026-11-04")).toBe(true);
  });
});
