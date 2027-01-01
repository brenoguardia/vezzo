import type { GenerateMetadataFunction } from "expo-server";
import { LandingScreen } from "@/features/landing/LandingScreen";
import { pageMetadata } from "@/shared/seo";

export const generateMetadata: GenerateMetadataFunction = () => pageMetadata("home");

/** Web: a raiz é a página de vendas. O app em si só roda instalado (iOS/Android); ver `_layout.web.tsx`. */
export default function Index() {
  return <LandingScreen />;
}
