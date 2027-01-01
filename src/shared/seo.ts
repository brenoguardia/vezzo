import type { Metadata } from "expo-server";
import { MAKER_URL, SITE_URL, STORE_LINKS } from "./landing";
import { LEGAL_CONFIG } from "./legal/config";

/**
 * Metadados das páginas públicas da web. Saem no HTML do servidor pelo `generateMetadata` de cada rota,
 * sem depender do JavaScript. Em português, o idioma padrão do site: as páginas não têm endereço por idioma.
 * Página nova entra aqui e em `public/sitemap.xml`.
 */
export const PUBLIC_PAGES = {
  home: {
    path: "/",
    title: "Vezzo: Hábitos Diários",
    description:
      "Crie hábitos, receba lembretes na hora certa e acompanhe sua sequência. Marque como feito direto na notificação.",
  },
  privacy: {
    path: "/privacy",
    title: "Política de Privacidade | Vezzo",
    description:
      "Quais dados pessoais o aplicativo de hábitos Vezzo trata, por quê, com quem compartilha e quais são os seus direitos pela LGPD.",
  },
  terms: {
    path: "/terms",
    title: "Termos de Uso | Vezzo",
    description: "As regras de uso do Vezzo, aplicativo de hábitos da IT Builder.",
  },
  accountDeletion: {
    path: "/account-deletion",
    title: "Excluir conta e dados | Vezzo",
    description: "Como excluir a sua conta e os seus dados no aplicativo de hábitos Vezzo.",
  },
} as const;

export type PublicPage = keyof typeof PUBLIC_PAGES;

/** Título, descrição, canônica e cartão de compartilhamento de uma página pública. */
export function pageMetadata(page: PublicPage): Metadata {
  const { path, title, description } = PUBLIC_PAGES[page];
  const url = `${SITE_URL}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "Vezzo",
      locale: "pt_BR",
      title,
      description,
      url,
      images: `${SITE_URL}/og.png`,
    },
    twitter: { card: "summary_large_image" },
  };
}

/** Preço no Google Play do Brasil. Mudou na loja? Atualize aqui. */
const PRICE_BRL = "1.99";

/** Dados estruturados do app (schema.org) para buscadores e assistentes de IA. */
export const APP_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "MobileApplication",
  "@id": `${SITE_URL}/#app`,
  name: "Vezzo",
  url: `${SITE_URL}/`,
  description: PUBLIC_PAGES.home.description,
  image: `${SITE_URL}/og.png`,
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Android",
  inLanguage: ["pt-BR", "en"],
  installUrl: STORE_LINKS.playStore ?? undefined,
  offers: { "@type": "Offer", price: PRICE_BRL, priceCurrency: "BRL", url: STORE_LINKS.playStore ?? undefined },
  author: {
    "@type": "Organization",
    "@id": "https://itbuilder.com.br/#organization",
    name: LEGAL_CONFIG.controllerName ?? "IT Builder",
    url: MAKER_URL["pt-BR"],
  },
};
