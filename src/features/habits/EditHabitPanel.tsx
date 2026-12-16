import { useState } from "react";
import { deleteHabit, patchHabit } from "@/api/habits";
import { Button, HabitFormSkeleton, Text } from "@/components/ui";
import { DeleteHabitDialog } from "@/features/habits/DeleteHabitDialog";
import { HabitForm } from "@/features/habits/HabitForm";
import { useHydrating } from "@/features/habits/SyncStatus";
import { useT } from "@/i18n/useT";
import type { GoalUnit } from "@/shared/categories";
import { useHabitsStore } from "@/store/habits";

interface Props {
  id: string | undefined;
  /** Depois de salvar. */
  onSaved: () => void;
  onCancel: () => void;
  /** Depois de arquivar ou excluir: o hábito deixou a lista de ativos. */
  onRemoved: () => void;
}

/** Edição de hábito: tela cheia em `habit/[id]/edit` e painel direito da aba Hábitos no modo dual. */
export function EditHabitPanel({ id, onSaved, onCancel, onRemoved }: Props) {
  const t = useT();
  const habit = useHabitsStore((s) => s.habits.find((h) => h.id === id));
  const upsert = useHabitsStore((s) => s.upsertHabit);
  const archive = useHabitsStore((s) => s.archiveHabit);
  const [archiveFailed, setArchiveFailed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const hydrating = useHydrating();

  if (!habit) return hydrating ? <HabitFormSkeleton /> : <Text tone="mute">{t("habit.notFound")}</Text>;

  return (
    <HabitForm
      key={habit.id}
      title={t("habit.editTitle")}
      defaultValues={{
        name: habit.name,
        emoji: habit.emoji,
        goalValue: habit.goalValue,
        goalUnit: habit.goalUnit as GoalUnit,
        days: habit.days,
        intervalDays: habit.intervalDays ?? null,
        reminders: habit.reminders,
        quickActions: habit.quickActions,
        reward: habit.reward ? { title: habit.reward.title, emoji: habit.reward.emoji, days: habit.reward.days } : null,
      }}
      onCancel={onCancel}
      onSubmit={async (values) => {
        const { templateSlug: _ignored, ...patch } = values;
        upsert(await patchHabit(habit.id, patch));
        onSaved();
      }}
      extra={
        <>
          {archiveFailed ? (
            <Text variant="caption" tone="danger" accessibilityRole="alert">
              {t("habit.archiveError")}
            </Text>
          ) : null}
          <Button
            label={t("habit.archive")}
            variant="secondary"
            onPress={async () => {
              try {
                await deleteHabit(habit.id);
                archive(habit.id);
                onRemoved();
              } catch {
                setArchiveFailed(true);
              }
            }}
          />
          <Button label={t("habit.delete")} variant="danger" onPress={() => setConfirmingDelete(true)} />
          <DeleteHabitDialog
            habit={confirmingDelete ? habit : null}
            onCancel={() => setConfirmingDelete(false)}
            onDeleted={() => {
              setConfirmingDelete(false);
              onRemoved();
            }}
          />
        </>
      }
    />
  );
}
