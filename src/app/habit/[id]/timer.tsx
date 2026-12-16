import { useLocalSearchParams } from "expo-router";
import { TimerView } from "@/features/habits/timer/TimerView";
import { SettingsShell } from "@/features/profile/SettingsShell";

/** Timer de foco do hábito (cronômetro, contagem regressiva e intervalos). */
export default function HabitTimer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <SettingsShell back tabBar={false}>
      <TimerView id={id} />
    </SettingsShell>
  );
}
