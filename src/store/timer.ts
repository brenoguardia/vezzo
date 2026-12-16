import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persistStorage } from "@/lib/storage";
import type { TimerState } from "@/shared/timer";

interface TimerStoreState {
  /** Timer em andamento ou pausado; só existe um por vez. */
  active: TimerState | null;
  setActive: (state: TimerState | null) => void;
  clear: () => void;
}

/** Persistido para o timer sobreviver ao app em segundo plano ou fechado: o tempo vem de instantes, não de ticks. */
export const useTimerStore = create<TimerStoreState>()(
  persist(
    (set) => ({
      active: null,
      setActive: (active) => set({ active }),
      clear: () => set({ active: null }),
    }),
    { name: "vezzo-timer", storage: persistStorage, partialize: (s) => ({ active: s.active }) },
  ),
);
