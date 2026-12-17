import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  OffthreadVideo,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { C, FONT } from "./theme";

/** Entrada com mola (0→1) começando em `delay` quadros. */
export function useIn(delay = 0, damping = 18): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, stiffness: 120 } });
}

/** Saída suave (1→0) nos últimos `len` quadros da cena. */
export function useOut(total: number, len = 10): number {
  const frame = useCurrentFrame();
  return interpolate(frame, [total - len, total], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.quad),
  });
}

export function Background({ children }: { children?: ReactNode }) {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 90) * 40;
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily: FONT }}>
      <div
        style={{
          position: "absolute",
          width: 1100,
          height: 1100,
          right: -260 + drift,
          top: -120,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${C.accent}33 0%, ${C.accent}00 65%)`,
        }}
      />
      {children}
    </AbsoluteFill>
  );
}

/** Ícone do app: quadrado lima com o check. */
export function Logo({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Vezzo">
      <rect width="100" height="100" rx="30" fill={C.accent} />
      <path
        d="M27 52 L44 68 L74 32"
        fill="none"
        stroke={C.accInk}
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface PhoneProps {
  clip: string;
  trimBefore: number;
  playbackRate?: number;
  style?: CSSProperties;
}

const PHONE_H = 940;
const PHONE_W = Math.round((PHONE_H * 1080) / 2424);

/** Moldura de celular (mesmas proporções do emulador, 1080×2424) com a gravação real. */
export function Phone({ clip, trimBefore, playbackRate = 1, style }: PhoneProps) {
  return (
    <div
      style={{
        width: PHONE_W + 20,
        height: PHONE_H + 20,
        borderRadius: 74,
        border: `10px solid ${C.line}`,
        boxShadow: "0 40px 120px rgba(0,0,0,0.6), 0 0 0 2px #0a0b0a",
        overflow: "hidden",
        background: C.bg,
        position: "relative",
        ...style,
      }}
    >
      <OffthreadVideo
        src={staticFile(`clips/${clip}.cfr.mp4`)}
        trimBefore={trimBefore}
        playbackRate={playbackRate}
        muted
        style={{ width: PHONE_W, height: PHONE_H, objectFit: "cover" }}
      />
    </div>
  );
}
