import { z } from "zod";
import { apiFetch } from "@/api/client";
import { type HabitCreate, type HabitDto, habitBulkDeleteResult, habitDto, type RewardInput } from "@/shared/schemas";

export type HabitPatchInput = Partial<Omit<HabitCreate, "templateSlug" | "reward">> & {
  archived?: boolean;
  reward?: RewardInput | null;
};

export function createHabit(input: HabitCreate): Promise<HabitDto> {
  return apiFetch("/v1/habits", habitDto, { method: "POST", body: JSON.stringify(input) });
}

export function patchHabit(id: string, patch: HabitPatchInput): Promise<HabitDto> {
  return apiFetch(`/v1/habits/${id}`, habitDto, { method: "PATCH", body: JSON.stringify(patch) });
}

/** Arquiva (padrão) ou exclui de vez (`hard`). */
export async function deleteHabit(id: string, hard = false): Promise<void> {
  await apiFetch(`/v1/habits/${id}?hard=${hard}`, z.object({ ok: z.boolean() }), { method: "DELETE" });
}

/** Volta um hábito arquivado para a lista de ativos. */
export const unarchiveHabit = (id: string): Promise<HabitDto> => patchHabit(id, { archived: false });

/** Exclui de vez vários hábitos (com histórico e anotações). Devolve os ids que o servidor excluiu. */
export async function deleteHabits(ids: string[]): Promise<string[]> {
  const { deleted } = await apiFetch("/v1/habits/bulk-delete", habitBulkDeleteResult, {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
  return deleted;
}
