import { useEffect } from "react";
import { AppState } from "react-native";
import { syncTimerLive } from "@/lib/notifications/live";
import { syncTimerNotifications } from "@/lib/notifications/timer";
import { useHabitsStore } from "@/store/habits";
import { useTimerStore } from "@/store/timer";
import { habitInfo, settleFinishedTimer } from "./actions";

/**
 * Enquanto há sessão: ao abrir e ao voltar ao primeiro plano, encerra o timer que terminou com o app em segundo plano
 * (registrando os minutos) e reagenda os avisos do que ainda corre.
 */
export function useTimerRuntime(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const check = () => {
      if (settleFinishedTimer()) return;
      const active = useTimerStore.getState().active;
      if (!active) return;
      const name = useHabitsStore.getState().habits.find((h) => h.id === active.habitId)?.name ?? "";
      void syncTimerNotifications(active, name);
      syncTimerLive(active, habitInfo(active.habitId));
    };
    check();
    const sub = AppState.addEventListener("change", (s) => s === "active" && check());
    return () => sub.remove();
  }, [enabled]);
}
