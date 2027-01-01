import { Redirect } from "expo-router";
import type { GenerateMetadataFunction } from "expo-server";
import { PUBLIC_PAGES } from "@/shared/seo";

/** O título é o da landing porque o visitante é levado para ela; o `noindex` vale para o endereço inexistente. */
export const generateMetadata: GenerateMetadataFunction = () => ({
  title: PUBLIC_PAGES.home.title,
  robots: { index: false },
});

/** Qualquer endereço que não seja landing, termos/privacidade ou API volta para a raiz (na web, a landing; no app, o gate de sessão). */
export default function NotFound() {
  return <Redirect href="/" />;
}
