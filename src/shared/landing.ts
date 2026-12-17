/** Links das lojas. `null` mostra o selo "Em breve"; preencha com a URL pública quando o app for publicado. */
export const STORE_LINKS: {
  appStore: string | null;
  playStore: string | null;
} = {
  appStore: null,
  playStore: "https://play.google.com/apps/testing/com.itbuilder.vezzo",
};

/**
 * Vídeo promocional (YouTube, "não listado" serve) por idioma. `null` esconde o botão "Assistir ao vídeo" da página
 * de vendas. O mesmo link vai no Play Console (Presença na loja → Vídeo promocional). Veja `video/README.md`.
 */
export const PROMO_VIDEO: { "pt-BR": string | null; en: string | null } = {
  "pt-BR": "https://youtu.be/J9c1iCFjjko",
  en: "https://youtu.be/KaBbPWZsmaU",
};

/** URL pública do site (landing, Termos e Privacidade). */
export const SITE_URL = process.env.EXPO_PUBLIC_API_URL || "https://app.vezzo.cloud";
