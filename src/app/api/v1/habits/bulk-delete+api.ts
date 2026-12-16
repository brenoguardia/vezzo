import { prisma } from "@/server/db";
import { json, withSession } from "@/server/http";
import { removeHabits } from "@/server/services/habits";
import { habitBulkDelete } from "@/shared/schemas";

export const POST = withSession(async ({ userId, body }) => {
  const { ids } = await body(habitBulkDelete);
  return json({ deleted: await removeHabits(prisma, userId, ids) });
});
