import { deleteHabits } from "@/api/habits";
import { useHabitsStore } from "@/store/habits";
import { useSyncStore } from "@/store/sync";
import { useTimerStore } from "@/store/timer";
import { discardActiveTimer } from "./timer/actions";

/**
 * Exclui os hábitos no servidor e limpa o que o cliente guarda deles: hábitos, logs, lembretes agendados, fila de
 * sincronização e o timer em andamento. Lança se o servidor falhar (nada é removido localmente nesse caso).
 */
export async function deleteHabitsEverywhere(ids: string[]): Promise<void> {
  const deleted = await deleteHabits(ids);
  // Ids que o servidor ignorou (já não existem) também saem do cliente: não há o que preservar.
  const gone = [...new Set([...deleted, ...ids])];
  const active = useTimerStore.getState().active;
  if (active && gone.includes(active.habitId)) discardActiveTimer();
  useSyncStore.getState().dropHabits(gone);
  useHabitsStore.getState().removeHabits(gone);
}
