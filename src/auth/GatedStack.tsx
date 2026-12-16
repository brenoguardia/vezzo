import { Stack } from "expo-router";
import type { Gate } from "@/auth/guard";

/**
 * Pilha raiz protegida pelo gate (docs/01): cada grupo só existe para o seu estado.
 *
 * Quando o gate muda com o grupo ativo na tela (Sair, fim do onboarding, excluir conta), o roteador
 * (SDK 58) cai na âncora "/" e o `Redirect` de lá não chega a navegar: a raiz fica em branco até reabrir
 * o app. Por isso cada grupo diz para onde ir quando perde o acesso (`redirectTo`).
 */
export function GatedStack({ gate, backgroundColor }: { gate: Gate; backgroundColor: string }) {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor } }}>
      <Stack.Protected guard={gate === "auth"} redirectTo={gate === "onboarding" ? "(onboarding)" : "(tabs)"}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={gate === "onboarding"} redirectTo="(tabs)">
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={gate === "tabs"} redirectTo="(auth)">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="habit" />
        <Stack.Screen name="streak" />
        <Stack.Screen name="(settings)" />
      </Stack.Protected>
      {/* Recuperação de senha é acessível com ou sem sessão (Perfil → Redefinir senha e deep link). */}
      <Stack.Screen name="(recovery)" />
      {/* Termos de Uso e Política de Privacidade: públicos, links no cadastro e no Perfil. */}
      <Stack.Screen name="(legal)" />
    </Stack>
  );
}
