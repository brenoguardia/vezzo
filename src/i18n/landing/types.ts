export interface LandingDemoHabit {
  emoji: string;
  name: string;
  detail: string;
}

/** Singular e plural; `{count}` é o número. */
export interface LandingPlural {
  one: string;
  other: string;
}

export interface LandingRow {
  id:
    | "reminders"
    | "create"
    | "interval"
    | "timer"
    | "live"
    | "reward"
    | "streak"
    | "history"
    | "notes"
    | "bulk"
    | "theme";
  title: string;
  body: string;
}

export interface LandingPreset {
  emoji: string;
  name: string;
  /** Unidade da meta ("min", "pág."). */
  unit: string;
  start: number;
  step: number;
}

/** Sete textos, de segunda (0) a domingo (6). */
export type Week = [string, string, string, string, string, string, string];

export interface LandingCopy {
  nav: { language: string; theme: string };
  hero: { title: string; subtitle: string; price: string; cta: string };
  promise: { items: { title: string; body: string }[] };
  try: { title: string; body: string };
  explorer: { title: string; subtitle: string; label: string };
  faq: { title: string; items: { q: string; a: string }[] };
  video: { title: string; play: string; open: string };
  demo: {
    greeting: string;
    name: string;
    doneLabel: string;
    habitsTitle: string;
    hint: string;
    /** `{count}` é o número de dias. */
    streak: string;
    /** `{done}` e `{total}`. */
    progress: string;
    messages: { none: string; some: string; all: string };
    habits: LandingDemoHabit[];
  };
  stores: { appStore: string; playStore: string; appStoreLabel: string; playStoreLabel: string; soon: string };
  rows: LandingRow[];
  days: { short: Week; abbr: Week; full: Week };
  reminder: {
    app: string;
    when: string;
    title: string;
    body: string;
    actions: [string, string, string];
    /** Resultado de cada ação: concluir, adiar, pular. */
    results: [string, string, string];
    hint: string;
  };
  create: {
    presets: LandingPreset[];
    presetsLabel: string;
    goalLabel: string;
    daysLabel: string;
    everyDay: string;
    decrease: string;
    increase: string;
    hint: string;
  };
  reward: {
    giftLabel: string;
    /** Presentes de exemplo (emoji + nome). */
    gifts: { emoji: string; name: string }[];
    durationLabel: string;
    /** Opções de duração em dias. */
    durations: number[];
    /** `{n}` é o número de dias. */
    durationOption: string;
    cardTitle: string;
    /** `{run}` e `{total}`. */
    progress: string;
    /** `{n}` dias que faltam. */
    daysLeft: string;
    daysLeftOne: string;
    /** `{n}` é o número da tentativa. */
    restarted: string;
    doneTitle: string;
    /** `{gift}` é o presente. */
    doneSub: string;
    claim: string;
    claimed: string;
    completeDay: string;
    missDay: string;
    hint: string;
  };
  notes: {
    textLabel: string;
    placeholder: string;
    save: string;
    /** Anotações de exemplo, de quantos dias atrás. */
    seed: { daysAgo: number; text: string }[];
    hint: string;
  };
  streakDemo: {
    unit: string;
    weekLabel: string;
    startToday: string;
    keepGoing: string;
    milestonesTitle: string;
    /** `{target}` é a meta em dias. */
    milestone: string;
    /** `{n}` e `{target}`. */
    progress: string;
    hint: string;
  };
  historyDemo: {
    /** Mês de exemplo, já escrito ("Novembro de 2026"). */
    month: string;
    scoreLabel: string;
    bestLabel: string;
    /** `{n}` é o dia do mês. */
    dayLabel: string;
    hint: string;
  };
  intervalDemo: {
    emoji: string;
    name: string;
    /** `{n}` é o intervalo em dias. */
    every: string;
    /** `{n}` é o dia da demo. */
    dayLabel: string;
    dueToday: string;
    /** `{n}` dias até o vencimento / de atraso. */
    dueIn: string;
    dueInOne: string;
    late: string;
    lateOne: string;
    markDone: string;
    nextDay: string;
    hint: string;
  };
  timerDemo: {
    ready: string;
    focus: string;
    paused: string;
    done: string;
    /** `{n}` são os minutos registrados. */
    logged: string;
    start: string;
    pause: string;
    resume: string;
    reset: string;
    hint: string;
  };
  liveDemo: {
    /** Legenda do cartão ("Atualização ao vivo · Android"). */
    label: string;
    emoji: string;
    name: string;
    focus: string;
    paused: string;
    done: string;
    start: string;
    pause: string;
    resume: string;
    reset: string;
    hint: string;
  };
  bulkDemo: {
    title: string;
    habits: LandingDemoHabit[];
    select: string;
    cancel: string;
    selectAll: string;
    clearSelection: string;
    /** `{count}` é o número de hábitos marcados. */
    selectedCount: LandingPlural;
    deleteSelected: string;
    /** `{name}` é o hábito. */
    rowLabel: string;
    confirmTitle: LandingPlural;
    confirmBody: string;
    confirm: string;
    keep: string;
    /** `{count}` hábitos excluídos (a lista ficou vazia). */
    deleted: LandingPlural;
    restore: string;
    hint: string;
  };
  themeDemo: {
    modeLabel: string;
    modes: { dark: string; light: string; system: string };
    accentTitle: string;
    /** Rótulo do botão de exemplo na prévia. */
    sample: string;
    /** `{n}` é a posição da cor (1 a 7). */
    accentLabel: string;
    hint: string;
  };
  privacy: { title: string; body: string; points: string[]; link: string };
  cta: { title: string; subtitle: string };
  footer: { privacy: string; terms: string; deletion: string; contact: string; rights: string; madeBy: string };
}
