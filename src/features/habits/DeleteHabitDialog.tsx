import { useState } from "react";
import { deleteHabit } from "@/api/habits";
import { ConfirmDialog } from "@/components/ui";
import { useT } from "@/i18n/useT";
import type { HabitDto } from "@/shared/schemas";
import { useHabitsStore } from "@/store/habits";

interface Props {
  /** Hábito a excluir; `null` mantém o diálogo fechado. */
  habit: HabitDto | null;
  onCancel: () => void;
  /** Depois de excluir no servidor e no store. */
  onDeleted: () => void;
}

/** Exclusão definitiva (`DELETE /v1/habits/:id?hard=true`): apaga o hábito, o histórico e as anotações. */
export function DeleteHabitDialog({ habit, onCancel, onDeleted }: Props) {
  const t = useT();
  const remove = useHabitsStore((s) => s.removeHabit);
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);

  const cancel = () => {
    setFailed(false);
    onCancel();
  };

  async function confirm() {
    if (!habit) return;
    setDeleting(true);
    setFailed(false);
    try {
      await deleteHabit(habit.id, true);
    } catch {
      setFailed(true);
      setDeleting(false);
      return;
    }
    remove(habit.id);
    setDeleting(false);
    onDeleted();
  }

  return (
    <ConfirmDialog
      visible={habit !== null}
      title={t("habit.deleteTitle", { name: habit?.name ?? "" })}
      body={t("habit.deleteBody")}
      confirmLabel={t("habit.deleteConfirm")}
      cancelLabel={t("habit.deleteCancel")}
      destructive
      loading={deleting}
      error={failed ? t("habit.deleteError") : null}
      onConfirm={() => void confirm()}
      onCancel={cancel}
    />
  );
}
