import type { GenerateMetadataFunction } from "expo-server";
import { LegalScreen } from "@/features/legal/LegalScreen";
import { pageMetadata } from "@/shared/seo";

export const generateMetadata: GenerateMetadataFunction = () => pageMetadata("terms");

export default function Terms() {
  return <LegalScreen kind="terms" />;
}
