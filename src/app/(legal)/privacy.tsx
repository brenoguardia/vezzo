import type { GenerateMetadataFunction } from "expo-server";
import { LegalScreen } from "@/features/legal/LegalScreen";
import { pageMetadata } from "@/shared/seo";

export const generateMetadata: GenerateMetadataFunction = () => pageMetadata("privacy");

export default function Privacy() {
  return <LegalScreen kind="privacy" />;
}
