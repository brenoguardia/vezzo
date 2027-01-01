/** Links das lojas. `null` mostra o selo "Em breve"; preencha com a URL pública quando o app for publicado. */
export const STORE_LINKS: {
  appStore: string | null;
  playStore: string | null;
} = {
  appStore: null,
  playStore: "https://play.google.com/store/apps/details?id=com.itbuilder.vezzo",
};

/**
 * Vídeo promocional (YouTube, "não listado" serve) por idioma. `null` esconde a seção do vídeo na página de vendas. O mesmo link vai no Play Console (Presença na loja → Vídeo promocional). Veja `video/README.md`.
 */
export const PROMO_VIDEO: { "pt-BR": string | null; en: string | null } = {
  "pt-BR": "https://youtu.be/J9c1iCFjjko",
  en: "https://youtu.be/KaBbPWZsmaU",
};

/** Extrai o id de um link do YouTube (`youtu.be/ID`, `watch?v=ID` ou `embed/ID`); `null` se não for válido. */
export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|[?&]v=|\/embed\/)([\w-]{11})(?![\w-])/);
  return m ? m[1] : null;
}

/** Site da IT Builder, que criou o app, no idioma da página. */
export const MAKER_URL: { "pt-BR": string; en: string } = {
  "pt-BR": "https://itbuilder.com.br/pt-BR",
  en: "https://itbuilder.com.br/en-US",
};

/** URL pública do site (landing, Termos e Privacidade). */
export const SITE_URL = process.env.EXPO_PUBLIC_API_URL || "https://app.vezzo.cloud";
