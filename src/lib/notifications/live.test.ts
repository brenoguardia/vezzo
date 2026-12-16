import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { setLocale } from "@/i18n";
import { minutes as min, pauseTimer, startTimer } from "@/shared/timer";
import { endLive, showLive } from "../../../modules/vezzo-live";
import { syncTimerLive } from "./live";

jest.mock("../../../modules/vezzo-live", () => ({ showLive: jest.fn(), endLive: jest.fn() }));
jest.mock("expo-linking", () => ({ createURL: (path: string) => `vezzo://${path.replace(/^\//, "")}` }));

const show = showLive as jest.Mock<typeof showLive>;
const end = endLive as jest.Mock<typeof endLive>;

const T0 = 1_000_000;
const habit = { name: "Ler", emoji: "📚" };
const interval = startTimer("h1", "2026-11-10", { mode: "interval", focusMs: min(25), breakMs: min(5), rounds: 4 }, T0);

beforeEach(() => {
  jest.clearAllMocks();
  setLocale("pt-BR");
});

describe("syncTimerLive", () => {
  it("intervalos correndo: título, fase com rodada, fim da fase e link para o timer", () => {
    syncTimerLive(interval, habit, T0 + min(10));
    expect(end).not.toHaveBeenCalled();
    expect(show).toHaveBeenCalledWith({
      title: "📚 Ler",
      text: "Foco · Rodada 1 de 4",
      startedAt: null,
      endsAt: T0 + min(25),
      progress: 9,
      progressEndsAt: T0 + min(115),
      shortText: "Foco",
      deepLink: "vezzo://habit/h1/timer",
      channelName: "Timer em andamento",
      timeoutAfterMs: min(15),
    });
  });

  it("cronômetro correndo: conta para cima, sem barra nem auto-remoção", () => {
    const stopwatch = startTimer("h1", "2026-11-10", { mode: "stopwatch" }, T0);
    syncTimerLive(stopwatch, habit, T0 + min(3));
    expect(show.mock.calls[0]?.[0]).toMatchObject({
      text: "Cronômetro",
      startedAt: T0,
      endsAt: null,
      progress: null,
      progressEndsAt: null,
      timeoutAfterMs: null,
    });
  });

  it("pausado: mostra o tempo parado e nenhum relógio correndo", () => {
    const countdown = startTimer("h1", "2026-11-10", { mode: "countdown", focusMs: min(10) }, T0);
    syncTimerLive(pauseTimer(countdown, T0 + min(4)), habit, T0 + min(9));
    expect(show.mock.calls[0]?.[0]).toMatchObject({
      text: "Pausado · 06:00",
      startedAt: null,
      endsAt: null,
      timeoutAfterMs: null,
    });
  });

  it("encerra sem timer, concluído ou sem hábito", () => {
    syncTimerLive(null, null);
    syncTimerLive(interval, habit, T0 + min(500));
    syncTimerLive(interval, null, T0 + min(10));
    expect(show).not.toHaveBeenCalled();
    expect(end).toHaveBeenCalledTimes(3);
  });

  it("falha do módulo nativo não derruba o timer", () => {
    show.mockImplementation(() => {
      throw new Error("sem módulo");
    });
    expect(() => syncTimerLive(interval, habit, T0 + min(10))).not.toThrow();
  });
});
