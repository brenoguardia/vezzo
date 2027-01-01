import type { GenerateMetadataFunction } from "expo-server";
import { LegalScreen } from "@/features/legal/LegalScreen";
import { pageMetadata } from "@/shared/seo";

export const generateMetadata: GenerateMetadataFunction = () => pageMetadata("accountDeletion");

/** Página pública exigida pelo Google Play: como excluir a conta e os dados (URL: /account-deletion). */
export default function AccountDeletion() {
  return <LegalScreen kind="account-deletion" />;
}
