import { useState } from "react";
import { ConfirmDialog } from "@/components/ui";
import { useT } from "@/i18n/useT";
import { deleteHabitsEverywhere } from "./bulk-delete";

interface Props {
  /** Ids a excluir; lista vazia mantém o diálogo fechado. */
  ids: string[];
  onCancel: () => void;
  /** Depois de excluir no servidor e no cliente. */
  onDeleted: () => void;
}

/** Exclusão definitiva de vários hábitos de uma vez (`POST /v1/habits/bulk-delete`). */
export function BulkDeleteDialog({ ids, onCancel, onDeleted }: Props) {
  const t = useT();
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);

  const cancel = () => {
    setFailed(false);
    onCancel();
  };

  async function confirm() {
    setDeleting(true);
    setFailed(false);
    try {
      await deleteHabitsEverywhere(ids);
    } catch {
      setFailed(true);
      setDeleting(false);
      return;
    }
    setDeleting(false);
    onDeleted();
  }

  return (
    <ConfirmDialog
      visible={ids.length > 0}
      title={t("manage.bulkDeleteTitle", { count: ids.length })}
      body={t("manage.bulkDeleteBody")}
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
