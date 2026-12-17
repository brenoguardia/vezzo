export type Lang = "pt-BR" | "en";

export type SceneKey = "hoje" | "timer" | "meta" | "historico" | "lote" | "tema";

interface Copy {
  hookA: string;
  hookB: string[];
  scenes: Record<SceneKey, { title: string; sub: string }>;
  ctaTitle: string;
  ctaSub: string;
  ctaStore: string;
  tagline: string;
}

export const COPY: Record<Lang, Copy> = {
  "pt-BR": {
    hookA: "Sua rotina, sem complicação.",
    hookB: ["Pague uma vez.", "Sem anúncios.", "Sem assinatura."],
    scenes: {
      hoje: { title: "Um toque e está feito.", sub: "Marque o hábito, veja o anel encher e a sequência crescer." },
      timer: {
        title: "Seu timer sempre à vista.",
        sub: "Atualização ao vivo no Android, com contagem e barra de progresso.",
      },
      meta: { title: "Uma meta, um presente.", sub: "Cumpra o hábito e chegue mais perto da sua recompensa." },
      historico: { title: "Veja sua evolução.", sub: "Calendário e estatísticas de cada hábito." },
      lote: { title: "Limpe vários de uma vez.", sub: "Selecione e exclua em lote, sem repetição." },
      tema: { title: "Do seu jeito.", sub: "Sete cores de destaque e modo claro ou escuro." },
    },
    ctaTitle: "Pague uma vez. Use para sempre.",
    ctaSub: "Sem anúncios. Sem assinatura.",
    ctaStore: "Disponível no Google Play",
    tagline: "Pequenos passos, todos os dias.",
  },
  en: {
    hookA: "Your routine, made simple.",
    hookB: ["Pay once.", "No ads.", "No subscription."],
    scenes: {
      hoje: { title: "One tap and it's done.", sub: "Check off a habit, watch the ring fill and your streak grow." },
      timer: {
        title: "Your timer, always in view.",
        sub: "Live updates on Android, with a countdown and progress bar.",
      },
      meta: { title: "One goal, one gift.", sub: "Keep your habit and get closer to your reward." },
      historico: { title: "See your progress.", sub: "A calendar and stats for every habit." },
      lote: { title: "Clear several at once.", sub: "Select and delete in bulk, no repeating." },
      tema: { title: "Make it yours.", sub: "Seven accent colors, light or dark mode." },
    },
    ctaTitle: "Pay once. Use it forever.",
    ctaSub: "No ads. No subscription.",
    ctaStore: "Available on Google Play",
    tagline: "Small steps, every day.",
  },
};
