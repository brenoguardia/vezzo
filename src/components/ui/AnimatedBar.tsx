import { useEffect } from "react";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

interface Props {
  /** 0–1 */
  value: number;
  /** Altura da trilha (a barra cheia). */
  height: number;
  color: string;
  radius?: number;
  minHeight?: number;
  /** Esmaece a barra (outra está selecionada). */
  dim?: boolean;
  /** Atraso (ms) da animação de entrada, para as barras subirem em sequência. */
  delay?: number;
}

/** Barra que cresce até o valor na entrada e a cada mudança, e esmaece suavemente quando outra é selecionada. */
export function AnimatedBar({ value, height, color, radius = 10, minHeight = 4, dim = false, delay = 0 }: Props) {
  const ratio = useSharedValue(0);
  const opacity = useSharedValue(1);
  const clamped = Math.min(1, Math.max(0, value));

  useEffect(() => {
    ratio.value = withDelay(
      delay,
      withTiming(clamped, { duration: 450, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }),
    );
  }, [clamped, delay, ratio]);

  useEffect(() => {
    opacity.value = withTiming(dim ? 0.4 : 1, { duration: 150, reduceMotion: ReduceMotion.System });
  }, [dim, opacity]);

  const style = useAnimatedStyle(() => ({ height: Math.max(ratio.value * height, minHeight), opacity: opacity.value }));
  return <Animated.View style={[{ borderRadius: radius, backgroundColor: color }, style]} />;
}
