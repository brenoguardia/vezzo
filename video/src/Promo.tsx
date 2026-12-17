import { AbsoluteFill, Series } from "remotion";
import { COPY, type Lang, type SceneKey } from "./copy";
import { FeatureScene } from "./Scene";
import { C, FPS } from "./theme";
import { Background, Logo, useIn, useOut } from "./ui";
import "./fonts";

interface SceneDef {
  key: SceneKey;
  seconds: number;
  /** Segundo da gravação em que a cena começa. */
  from: number;
  rate?: number;
}

/** Ordem e recortes das gravações (ver video/README.md). */
export const SCENES: SceneDef[] = [
  { key: "hoje", seconds: 5, from: 0.8 },
  { key: "timer", seconds: 10, from: 4.6 },
  { key: "meta", seconds: 6, from: 0.8 },
  { key: "historico", seconds: 6, from: 1 },
  { key: "lote", seconds: 7, from: 1, rate: 1.3 },
  { key: "tema", seconds: 7, from: 1, rate: 1.5 },
];

const HOOK = 4;
const CTA = 5;
export const TOTAL_SECONDS = HOOK + CTA + SCENES.reduce((s, x) => s + x.seconds, 0);
export const TOTAL_FRAMES = TOTAL_SECONDS * FPS;

function Hook({ lang, duration }: { lang: Lang; duration: number }) {
  const c = COPY[lang];
  const a = useIn(2);
  const out = useOut(duration);
  return (
    <AbsoluteFill style={{ opacity: out, justifyContent: "center", alignItems: "center", textAlign: "center" }}>
      <div style={{ opacity: a, transform: `scale(${0.9 + a * 0.1})` }}>
        <Logo size={150} />
      </div>
      <div
        style={{ color: C.ink, fontSize: 104, fontWeight: 800, letterSpacing: -3, marginTop: 50, opacity: useIn(6) }}
      >
        {c.hookA}
      </div>
      <div style={{ display: "flex", gap: 40, marginTop: 50 }}>
        {c.hookB.map((w, i) => (
          <HookWord key={w} text={w} delay={34 + i * 14} />
        ))}
      </div>
    </AbsoluteFill>
  );
}

function HookWord({ text, delay }: { text: string; delay: number }) {
  const a = useIn(delay);
  return (
    <div
      style={{
        color: C.accInk,
        background: C.accent,
        fontSize: 54,
        fontWeight: 800,
        padding: "16px 36px",
        borderRadius: 999,
        opacity: a,
        transform: `translateY(${(1 - a) * 40}px)`,
      }}
    >
      {text}
    </div>
  );
}

function Cta({ lang, duration }: { lang: Lang; duration: number }) {
  const c = COPY[lang];
  const a = useIn(2);
  const b = useIn(14);
  const d = useIn(28);
  const out = useOut(duration, 12);
  return (
    <AbsoluteFill style={{ opacity: out, justifyContent: "center", alignItems: "center", textAlign: "center" }}>
      <div style={{ opacity: a, transform: `scale(${0.85 + a * 0.15})` }}>
        <Logo size={200} />
      </div>
      <div style={{ color: C.ink, fontSize: 132, fontWeight: 800, letterSpacing: -4, marginTop: 40, opacity: a }}>
        Vezzo
      </div>
      <div style={{ color: C.accent, fontSize: 72, fontWeight: 800, letterSpacing: -2, marginTop: 24, opacity: b }}>
        {c.ctaTitle}
      </div>
      <div style={{ color: C.mute, fontSize: 44, fontWeight: 600, marginTop: 18, opacity: b }}>{c.ctaSub}</div>
      <div
        style={{
          marginTop: 56,
          color: C.ink,
          border: `3px solid ${C.line}`,
          background: C.card,
          fontSize: 44,
          fontWeight: 800,
          padding: "22px 56px",
          borderRadius: 999,
          opacity: d,
          transform: `translateY(${(1 - d) * 30}px)`,
        }}
      >
        {c.ctaStore}
      </div>
    </AbsoluteFill>
  );
}

export function Promo({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  return (
    <Background>
      <Series>
        <Series.Sequence durationInFrames={HOOK * FPS}>
          <Hook lang={lang} duration={HOOK * FPS} />
        </Series.Sequence>
        {SCENES.map((s, i) => (
          <Series.Sequence key={s.key} durationInFrames={s.seconds * FPS}>
            <FeatureScene
              clip={`${lang}-${s.key}`}
              trimBefore={Math.round(s.from * FPS)}
              playbackRate={s.rate}
              title={c.scenes[s.key].title}
              sub={c.scenes[s.key].sub}
              index={i}
              total={SCENES.length}
              duration={s.seconds * FPS}
            />
          </Series.Sequence>
        ))}
        <Series.Sequence durationInFrames={CTA * FPS}>
          <Cta lang={lang} duration={CTA * FPS} />
        </Series.Sequence>
      </Series>
    </Background>
  );
}
