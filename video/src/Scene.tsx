import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C } from "./theme";
import { Logo, Phone, useIn, useOut } from "./ui";

interface SceneProps {
  clip: string;
  trimBefore: number;
  playbackRate?: number;
  title: string;
  sub: string;
  index: number;
  total: number;
  duration: number;
}

/** Cena de função: legenda grande à esquerda, gravação real do app à direita. */
export function FeatureScene({ clip, trimBefore, playbackRate, title, sub, index, total, duration }: SceneProps) {
  const frame = useCurrentFrame();
  const a = useIn(2);
  const b = useIn(10);
  const p = useIn(0, 16);
  const out = useOut(duration);
  const slide = interpolate(a, [0, 1], [70, 0]);
  const progress = interpolate(frame, [0, duration], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: out }}>
      <div style={{ position: "absolute", left: 120, top: 80, display: "flex", alignItems: "center", gap: 22 }}>
        <Logo size={64} />
        <div style={{ color: C.ink, fontSize: 44, fontWeight: 800, letterSpacing: -1 }}>Vezzo</div>
      </div>

      <div style={{ position: "absolute", left: 120, top: 300, width: 900 }}>
        <div
          style={{
            color: C.ink,
            fontSize: 112,
            fontWeight: 800,
            lineHeight: 1.04,
            letterSpacing: -3,
            opacity: a,
            transform: `translateY(${slide}px)`,
          }}
        >
          {title}
        </div>
        <div
          style={{
            marginTop: 36,
            color: C.mute,
            fontSize: 42,
            fontWeight: 600,
            lineHeight: 1.3,
            width: 760,
            opacity: b,
            transform: `translateY(${interpolate(b, [0, 1], [40, 0])}px)`,
          }}
        >
          {sub}
        </div>
      </div>

      <div style={{ position: "absolute", left: 120, bottom: 90, display: "flex", gap: 12 }}>
        {Array.from({ length: total }).map((_, i) => (
          <div key={i} style={{ width: 70, height: 8, borderRadius: 4, background: C.line, overflow: "hidden" }}>
            <div
              style={{
                width: `${i < index ? 100 : i === index ? progress * 100 : 0}%`,
                height: "100%",
                background: C.accent,
              }}
            />
          </div>
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          right: 190,
          top: 55,
          opacity: p,
          transform: `translateY(${interpolate(p, [0, 1], [120, 0])}px) rotate(${interpolate(p, [0, 1], [3, 0])}deg)`,
        }}
      >
        <Phone clip={clip} trimBefore={trimBefore} playbackRate={playbackRate} />
      </div>
    </AbsoluteFill>
  );
}
