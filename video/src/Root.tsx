import { Composition } from "remotion";
import type { Lang } from "./copy";
import { Promo, TOTAL_FRAMES } from "./Promo";
import { FPS, HEIGHT, WIDTH } from "./theme";

const LANGS: Lang[] = ["pt-BR", "en"];

export function Root() {
  return (
    <>
      {LANGS.map((lang) => (
        <Composition
          key={lang}
          id={`promo-${lang}`}
          component={Promo}
          durationInFrames={TOTAL_FRAMES}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
          defaultProps={{ lang }}
        />
      ))}
    </>
  );
}
