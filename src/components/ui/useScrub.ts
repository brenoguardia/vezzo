import * as Haptics from "expo-haptics";
import { useRef, useState } from "react";
import type { GestureResponderEvent, LayoutChangeEvent } from "react-native";

/** Movimento (pt) acima do qual o toque deixa de ser um "toque" e vira arrasto. */
const TAP_SLOP = 8;

/**
 * Seleção de colunas de um gráfico por toque ou arrasto do dedo. Usa o sistema de responder do próprio
 * React Native (sem gesture handler): a camada transparente que recebe `responder` precisa cobrir só as colunas,
 * porque a coluna é calculada por `locationX ÷ largura`. Tocar numa coluna a seleciona; tocar de novo na mesma a
 * limpa; arrastar troca de coluna (com um toque de haptics a cada troca). O ScrollView pai pode assumir o gesto
 * (arrasto vertical) a qualquer momento.
 */
export function useScrub(count: number) {
  const [selected, setSelected] = useState<number | null>(null);
  const width = useRef(0);
  const current = useRef<number | null>(null);
  const before = useRef<number | null>(null);
  const startX = useRef(0);
  const moved = useRef(false);

  const indexAt = (x: number): number | null =>
    width.current <= 0 || count <= 0 ? null : Math.min(count - 1, Math.max(0, Math.floor((x / width.current) * count)));

  const select = (index: number | null) => {
    if (index === current.current) return;
    current.current = index;
    setSelected(index);
    if (index !== null) void Haptics.selectionAsync().catch(() => {});
  };

  const responder = {
    onLayout: (e: LayoutChangeEvent) => {
      width.current = e.nativeEvent.layout.width;
    },
    onStartShouldSetResponder: () => count > 0,
    onMoveShouldSetResponder: () => count > 0,
    onResponderTerminationRequest: () => true,
    onResponderGrant: (e: GestureResponderEvent) => {
      before.current = current.current;
      startX.current = e.nativeEvent.locationX;
      moved.current = false;
      select(indexAt(startX.current));
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const x = e.nativeEvent.locationX;
      if (Math.abs(x - startX.current) > TAP_SLOP) moved.current = true;
      select(indexAt(x));
    },
    // O ScrollView pai assumiu o gesto (rolagem vertical): descarta a seleção do toque inicial.
    onResponderTerminate: () => select(before.current),
    onResponderRelease: () => {
      if (!moved.current && before.current !== null && before.current === current.current) {
        current.current = null;
        setSelected(null);
      }
    },
  };

  return { selected: selected !== null && selected < count ? selected : null, responder };
}
