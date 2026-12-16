import { Stack } from "expo-router";

// Entrar no grupo sem rota específica (ex.: depois de Sair) abre a boas-vindas, não a primeira tela em ordem alfabética.
export const unstable_settings = { anchor: "welcome" };

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
