import { useLocalSearchParams } from "expo-router";
import { HistoryView } from "@/features/habits/history/HistoryView";
import { SettingsShell } from "@/features/profile/SettingsShell";

/** Histórico do hábito: calendário mensal e estatísticas. */
export default function HabitHistory() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <SettingsShell back tabBar={false}>
      <HistoryView id={id} />
    </SettingsShell>
  );
}
