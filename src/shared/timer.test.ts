import { describe, expect, it } from "vitest";
import {
  creditedMinutes,
  creditedMs,
  elapsedAt,
  formatDuration,
  isFinished,
  minutes as min,
  pauseTimer,
  phaseAt,
  resumeTimer,
  startTimer,
  stepMinutes,
  suggestedMinutes,
  totalMs,
  upcomingBoundaries,
} from "./timer";

const T0 = 1_000_000;
const countdown = (m: number) => startTimer("h", "2026-11-10", { mode: "countdown", focusMs: min(m) }, T0);
const interval = (focus = 25, rest = 5, rounds = 4) =>
  startTimer("h", "2026-11-10", { mode: "interval", focusMs: min(focus), breakMs: min(rest), rounds }, T0);
const stopwatch = () => startTimer("h", "2026-11-10", { mode: "stopwatch" }, T0);

describe("totalMs", () => {
  it("cronômetro não tem fim; intervalos não têm pausa depois da última rodada", () => {
    expect(totalMs({ mode: "stopwatch" })).toBeNull();
    expect(totalMs({ mode: "countdown", focusMs: min(10) })).toBe(min(10));
    expect(totalMs({ mode: "interval", focusMs: min(25), breakMs: min(5), rounds: 4 })).toBe(min(25 * 4 + 5 * 3));
    expect(totalMs({ mode: "interval", focusMs: min(25), breakMs: min(5), rounds: 1 })).toBe(min(25));
  });
});

describe("pausa e retomada", () => {
  it("só conta o tempo em que esteve rodando", () => {
    const running = countdown(10);
    const paused = pauseTimer(running, T0 + min(3));
    expect(paused.running).toBe(false);
    expect(elapsedAt(paused, T0 + min(8))).toBe(min(3));
    const resumed = resumeTimer(paused, T0 + min(8));
    expect(elapsedAt(resumed, T0 + min(10))).toBe(min(5));
  });
  it("pausar duas vezes não muda nada e retomar rodando é inócuo", () => {
    const paused = pauseTimer(countdown(10), T0 + min(1));
    expect(pauseTimer(paused, T0 + min(5))).toBe(paused);
    const running = resumeTimer(paused, T0 + min(2));
    expect(resumeTimer(running, T0 + min(3))).toBe(running);
  });
  it("não retoma um timer que já terminou", () => {
    const done = pauseTimer(countdown(1), T0 + min(5));
    expect(isFinished(done, T0 + min(5))).toBe(true);
    expect(resumeTimer(done, T0 + min(6))).toBe(done);
  });
  it("relógio que anda para trás não gera tempo negativo", () => {
    expect(elapsedAt(countdown(10), T0 - 5000)).toBe(0);
  });
});

describe("contagem regressiva", () => {
  it("mostra o que falta e termina no fim", () => {
    const s = countdown(10);
    expect(phaseAt(s, T0 + min(4))).toMatchObject({ phase: "focus", remainingMs: min(6), progress: 0.4 });
    expect(isFinished(s, T0 + min(10) - 1)).toBe(false);
    expect(phaseAt(s, T0 + min(10))).toMatchObject({ phase: "done", remainingMs: 0 });
  });
  it("registra o que foi cumprido e, ao terminar, a meta exata", () => {
    const s = countdown(10);
    expect(creditedMinutes(s, T0 + min(4))).toBe(4);
    expect(creditedMinutes(s, T0 + min(99))).toBe(10);
  });
  it("fica parado no fim mesmo com o app fechado por horas", () => {
    expect(elapsedAt(countdown(10), T0 + 5 * 3600_000)).toBe(min(10));
  });
});

describe("cronômetro", () => {
  it("sem fim, sem fase e com todo o tempo como foco", () => {
    const s = stopwatch();
    expect(phaseAt(s, T0 + min(70))).toMatchObject({ phase: "focus", remainingMs: null, progress: null });
    expect(isFinished(s, T0 + min(700))).toBe(false);
    expect(creditedMinutes(s, T0 + min(70))).toBe(70);
  });
  it("menos de 30 segundos não vira minuto; 30 segundos arredondam para cima", () => {
    expect(creditedMinutes(stopwatch(), T0 + 29_000)).toBe(0);
    expect(creditedMinutes(stopwatch(), T0 + 30_000)).toBe(1);
  });
  it("não tem próximos avisos", () => {
    expect(upcomingBoundaries(stopwatch(), T0)).toEqual([]);
  });
});

describe("intervalos", () => {
  it("alterna foco e pausa e conta as rodadas", () => {
    const s = interval(25, 5, 4);
    expect(phaseAt(s, T0 + min(10))).toMatchObject({ phase: "focus", round: 1, rounds: 4, remainingMs: min(15) });
    expect(phaseAt(s, T0 + min(27))).toMatchObject({ phase: "break", round: 1, remainingMs: min(3) });
    expect(phaseAt(s, T0 + min(30))).toMatchObject({ phase: "focus", round: 2, progress: 0 });
    expect(phaseAt(s, T0 + min(25 * 4 + 5 * 3) - 1000)).toMatchObject({ phase: "focus", round: 4 });
    expect(phaseAt(s, T0 + min(25 * 4 + 5 * 3))).toMatchObject({ phase: "done" });
  });
  it("a pausa não conta como foco", () => {
    const s = interval(25, 5, 4);
    expect(creditedMinutes(s, T0 + min(27))).toBe(25); // dentro da 1ª pausa
    expect(creditedMinutes(s, T0 + min(40))).toBe(35); // 25 + 10 da 2ª rodada
    expect(creditedMinutes(s, T0 + min(500))).toBe(100);
  });
  it("uma rodada só é uma contagem regressiva", () => {
    const s = interval(25, 5, 1);
    expect(phaseAt(s, T0 + min(25))).toMatchObject({ phase: "done" });
    expect(creditedMs(s, T0 + min(25))).toBe(min(25));
  });
  it("lista os próximos fins de fase e o que começa em cada um", () => {
    const s = interval(25, 5, 2);
    expect(upcomingBoundaries(s, T0 + min(10))).toEqual([
      { at: T0 + min(25), next: "break" },
      { at: T0 + min(30), next: "focus" },
      { at: T0 + min(55), next: "done" },
    ]);
  });
  it("respeita o limite e ignora o que já passou; pausado não agenda nada", () => {
    const s = interval(25, 5, 4);
    expect(upcomingBoundaries(s, T0 + min(28), 2)).toEqual([
      { at: T0 + min(30), next: "focus" },
      { at: T0 + min(55), next: "break" },
    ]);
    expect(upcomingBoundaries(pauseTimer(s, T0 + min(1)), T0 + min(2))).toEqual([]);
  });
  it("depois de uma pausa, os avisos usam o tempo que falta", () => {
    const resumed = resumeTimer(pauseTimer(countdown(10), T0 + min(4)), T0 + min(100));
    expect(upcomingBoundaries(resumed, T0 + min(100))).toEqual([{ at: T0 + min(106), next: "done" }]);
  });
});

describe("seletores de minutos", () => {
  it("passo de 1 até 10 e de 5 depois, dentro de 1–180", () => {
    expect(stepMinutes(9, 1)).toBe(10);
    expect(stepMinutes(10, 1)).toBe(15);
    expect(stepMinutes(15, -1)).toBe(10);
    expect(stepMinutes(10, -1)).toBe(9);
    expect(stepMinutes(1, -1)).toBe(1);
    expect(stepMinutes(180, 1)).toBe(180);
  });
  it("sugere o que falta do dia ou a meta inteira quando já foi cumprida", () => {
    expect(suggestedMinutes(30, 12)).toBe(18);
    expect(suggestedMinutes(10, 10)).toBe(10);
    expect(suggestedMinutes(10, 25)).toBe(10);
    expect(suggestedMinutes(500, 0)).toBe(180);
    expect(suggestedMinutes(0.2, 0)).toBe(1);
  });
});

describe("formatDuration", () => {
  it("formata mm:ss e h:mm:ss, arredondando para cima", () => {
    expect(formatDuration(0)).toBe("00:00");
    expect(formatDuration(1)).toBe("00:01");
    expect(formatDuration(min(5))).toBe("05:00");
    expect(formatDuration(min(65) + 1000)).toBe("1:05:01");
    expect(formatDuration(-500)).toBe("00:00");
    expect(formatDuration(1500, "down")).toBe("00:01");
    expect(formatDuration(5, "down")).toBe("00:00");
  });
});
