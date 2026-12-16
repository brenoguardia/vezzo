/** Modelo da notificação ao vivo. Tempos em ms desde a época (`Date.now()`). */
export type LiveModel = {
  title: string;
  text: string;
  /** Cronômetro (conta para cima) a partir deste instante; ignorado se `endsAt` existir. */
  startedAt?: number | null;
  /** Contagem regressiva até este instante. */
  endsAt?: number | null;
  /** Progresso de 0 a 100; nulo sem barra. */
  progress?: number | null;
  /**
   * Instante em que o progresso chega a 100 (timer com fim e correndo). O módulo avança a barra linearmente de
   * `progress` (agora) até aí, reenviando a notificação; sem isso a barra fica parada no valor inicial.
   */
  progressEndsAt?: number | null;
  /** Texto curto para a Now Bar / chip de status. */
  shortText?: string | null;
  /** Link aberto ao tocar; sem ele, abre o app. */
  deepLink?: string | null;
  /** Nome do canal de notificação (traduzido). */
  channelName: string;
  /** Remove a notificação sozinha depois deste tempo (ms). */
  timeoutAfterMs?: number | null;
};
