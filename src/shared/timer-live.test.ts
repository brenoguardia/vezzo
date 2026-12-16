import { describe, expect, it } from "vitest";
import { minutes as min, pauseTimer, startTimer } from "./timer";
import { liveView } from "./timer-live";

const T0 = 1_000_000;
const stopwatch = startTimer("h", "2026-11-10", { mode: "stopwatch" }, T0);
const countdown = startTimer("h", "2026-11-10", { mode: "countdown", focusMs: min(10) }, T0);
const interval = startTimer("h", "2026-11-10", { mode: "interval", focusMs: min(25), breakMs: min(5), rounds: 2 }, T0);

describe("liveView", () => {
  it("sem timer não há o que mostrar", () => {
    expect(liveView(null, T0)).toBeNull();
  });

  it("cronômetro correndo: instante de início já desconta o tempo decorrido, sem progresso", () => {
    const v = liveView(stopwatch, T0 + min(3));
    expect(v).toMatchObject({ mode: "stopwatch", phase: "focus", paused: false, endsAt: null, progress: null });
    expect(v?.startedAt).toBe(T0);
  });

  it("regressiva correndo: termina no instante certo e o progresso avança", () => {
    const v = liveView(countdown, T0 + min(4));
    expect(v).toMatchObject({ paused: false, startedAt: null, progress: 40 });
    expect(v?.endsAt).toBe(T0 + min(10));
    // O timer inteiro (10 min) chega a 100% quando a fase termina; é daí que o módulo nativo avança a barra.
    expect(v?.progressEndsAt).toBe(T0 + min(10));
  });

  it("intervalos: a barra vai até o fim do timer inteiro, não da fase", () => {
    const v = liveView(interval, T0 + min(10));
    expect(v?.endsAt).toBe(T0 + min(25));
    expect(v?.progressEndsAt).toBe(T0 + min(55));
  });

  it("cronômetro e pausado: sem avanço automático da barra", () => {
    expect(liveView(stopwatch, T0 + min(3))?.progressEndsAt).toBeNull();
    expect(liveView(pauseTimer(countdown, T0 + min(4)), T0 + min(9))?.progressEndsAt).toBeNull();
  });

  it("intervalos: foco, depois pausa, com a rodada e o fim da fase atual", () => {
    const focus = liveView(interval, T0 + min(10));
    expect(focus).toMatchObject({ phase: "focus", round: 1, rounds: 2 });
    expect(focus?.endsAt).toBe(T0 + min(25));
    const pause = liveView(interval, T0 + min(27));
    expect(pause).toMatchObject({ phase: "break", round: 1, rounds: 2 });
    expect(pause?.endsAt).toBe(T0 + min(30));
    const second = liveView(interval, T0 + min(31));
    expect(second).toMatchObject({ phase: "focus", round: 2 });
    expect(second?.endsAt).toBe(T0 + min(55));
  });

  it("pausado: sem relógio correndo e com o tempo parado (restante, ou decorrido no cronômetro)", () => {
    const paused = liveView(pauseTimer(countdown, T0 + min(4)), T0 + min(9));
    expect(paused).toMatchObject({ paused: true, startedAt: null, endsAt: null, frozenMs: min(6), progress: 40 });
    const pausedStopwatch = liveView(pauseTimer(stopwatch, T0 + min(2)), T0 + min(9));
    expect(pausedStopwatch).toMatchObject({ paused: true, frozenMs: min(2), progress: null });
  });

  it("concluído: nada a mostrar", () => {
    expect(liveView(countdown, T0 + min(10))).toBeNull();
    expect(liveView(interval, T0 + min(55))).toBeNull();
  });
});
