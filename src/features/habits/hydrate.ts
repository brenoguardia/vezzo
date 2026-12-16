import { fetchLogs } from "@/api/logs";
import { fetchHabits } from "@/api/summary";
import { reportError } from "@/lib/monitoring";
import { syncTimerLive } from "@/lib/notifications/live";
import { syncTimerNotifications } from "@/lib/notifications/timer";
import { addDays, localDate } from "@/shared/dates";
import { useHabitsStore } from "@/store/habits";
import { useHydrationStore } from "@/store/hydration";
import { useNotesStore } from "@/store/notes";
import { useRewardsStore } from "@/store/rewards";
import { syncEpoch, useSyncStore } from "@/store/sync";
import { useTimerStore } from "@/store/timer";

export const HISTORY_DAYS = 90;
/** Tentativas de baixar um snapshot que não ficou obsoleto durante o GET. */
const MAX_SNAPSHOT_TRIES = 3;

/**
 * Sincroniza e hidrata (docs/09): primeiro envia a fila local, depois baixa hábitos e os últimos 90 dias.
 * Sem rede, mantém o cache persistido. Devolve `true` se hidratou.
 */
export async function hydrateHabits(timeZone: string, now = new Date()): Promise<boolean> {
  const status = useHydrationStore.getState().set;
  status("loading");
  try {
    const today = localDate(now, timeZone);
    for (let attempt = 1; ; attempt += 1) {
      if (!(await useSyncStore.getState().flush())) {
        status("error");
        return false;
      }
      const epoch = syncEpoch();
      const [habits, logs] = await Promise.all([fetchHabits(), fetchLogs(addDays(today, -HISTORY_DAYS), today)]);
      // O usuário agiu (ou um lote foi aplicado) durante o GET: o snapshot pode ser mais antigo que o estado local.
      // Baixa de novo; na última tentativa aplica mesmo assim (o store preserva o que ainda está na fila).
      if (epoch !== syncEpoch() && attempt < MAX_SNAPSHOT_TRIES) continue;
      useHabitsStore.getState().hydrate(habits, logs);
      dropOrphanTimer();
      status("ready");
      return true;
    }
  } catch (error) {
    // Sem isso a faixa de erro não diz o motivo (rede, servidor, resposta fora do schema).
    if (__DEV__) console.warn("[hydrate] falhou:", error);
    reportError(error);
    status("error");
    return false;
  }
}

/**
 * Timer em andamento de um hábito que não existe mais (excluído em outro aparelho ou no servidor): a tela do timer
 * só diria "Hábito não encontrado", sem como descartá-lo, e ele bloquearia qualquer outro timer. Descarta junto dos
 * avisos agendados e da notificação ao vivo.
 */
function dropOrphanTimer() {
  const active = useTimerStore.getState().active;
  if (!active || useHabitsStore.getState().habits.some((h) => h.id === active.habitId)) return;
  useTimerStore.getState().clear();
  void syncTimerNotifications(null, "");
  syncTimerLive(null, null);
}

/** Logout: limpa dados do usuário (não o tema). */
export function clearHabitData() {
  useHabitsStore.getState().clear();
  useSyncStore.getState().clear();
  useRewardsStore.getState().clear();
  useNotesStore.getState().clear();
  useTimerStore.getState().clear();
  syncTimerLive(null, null);
  useHydrationStore.getState().set("idle");
}
