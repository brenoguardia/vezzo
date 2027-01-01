import { ScrollView, type ScrollViewProps } from "react-native";

/**
 * Versão web: o navegador já cuida do teclado. O `KeyboardAwareScrollView` exige o `KeyboardProvider`,
 * que o layout da web não tem, e sem ele registra `PromiseResolve called on non-object` no console.
 */
export function KeyboardScrollView(props: ScrollViewProps) {
  return <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} {...props} />;
}
