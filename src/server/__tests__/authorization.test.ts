import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE as deleteAccount } from "@/app/api/v1/account+api";
import { GET as getCatalog } from "@/app/api/v1/catalog+api";
import { PATCH as editNote, DELETE as removeNote } from "@/app/api/v1/habits/[id]/notes/[noteId]+api";
import { POST as addNote, GET as listNotes } from "@/app/api/v1/habits/[id]/notes/index+api";
import { POST as claimReward } from "@/app/api/v1/habits/[id]/reward/claim+api";
import { GET as getReward } from "@/app/api/v1/habits/[id]/reward+api";
import { PATCH as editHabit, DELETE as removeHabit } from "@/app/api/v1/habits/[id]+api";
import { POST as bulkDeleteHabits } from "@/app/api/v1/habits/bulk-delete+api";
import { POST as createHabit, GET as listHabits } from "@/app/api/v1/habits/index+api";
import { POST as batchLogs } from "@/app/api/v1/logs/batch+api";
import { GET as listLogs, PUT as putLog } from "@/app/api/v1/logs/index+api";
import { POST as completeOnboarding } from "@/app/api/v1/onboarding/complete+api";
import { GET as getProfile, PUT as putProfile } from "@/app/api/v1/profile+api";
import { POST as registerPush, DELETE as unregisterPush } from "@/app/api/v1/push/register+api";
import { GET as getStats } from "@/app/api/v1/stats+api";
import { db, installFakeSession, req, seedHabit, seedProfile, USER_A, USER_B } from "@/server/testing/harness";

vi.mock("@/server/db", async () => {
  const { createFakeDb } = await import("@/server/testing/fake-db");
  return { prisma: createFakeDb() };
});

beforeEach(() => {
  db.$reset();
  installFakeSession();
});

const id = "0000000000000000000000aa";
const uuid = "00000000-0000-4000-8000-000000000001";

describe("sem sessão, toda rota /v1 responde 401", () => {
  const cases: [string, (r: Request, p?: Record<string, string>) => Promise<Response>, string, string][] = [
    ["GET catalog", getCatalog, "GET", "/api/v1/catalog"],
    ["GET profile", getProfile, "GET", "/api/v1/profile"],
    ["PUT profile", putProfile, "PUT", "/api/v1/profile"],
    ["GET habits", listHabits, "GET", "/api/v1/habits"],
    ["POST habits", createHabit, "POST", "/api/v1/habits"],
    ["PATCH habit", editHabit, "PATCH", `/api/v1/habits/${id}`],
    ["DELETE habit", removeHabit, "DELETE", `/api/v1/habits/${id}`],
    ["POST habits/bulk-delete", bulkDeleteHabits, "POST", "/api/v1/habits/bulk-delete"],
    ["GET reward", getReward, "GET", `/api/v1/habits/${id}/reward`],
    ["POST reward/claim", claimReward, "POST", `/api/v1/habits/${id}/reward/claim`],
    ["GET notes", listNotes, "GET", `/api/v1/habits/${id}/notes`],
    ["POST notes", addNote, "POST", `/api/v1/habits/${id}/notes`],
    ["PATCH note", editNote, "PATCH", `/api/v1/habits/${id}/notes/${id}`],
    ["DELETE note", removeNote, "DELETE", `/api/v1/habits/${id}/notes/${id}`],
    ["GET logs", listLogs, "GET", "/api/v1/logs?from=2026-11-01&to=2026-11-02"],
    ["PUT logs", putLog, "PUT", "/api/v1/logs"],
    ["POST logs/batch", batchLogs, "POST", "/api/v1/logs/batch"],
    ["DELETE account", deleteAccount, "DELETE", "/api/v1/account"],
    ["GET stats", getStats, "GET", "/api/v1/stats?from=2026-11-01&to=2026-11-02"],
    ["POST onboarding/complete", completeOnboarding, "POST", "/api/v1/onboarding/complete"],
    ["POST push/register", registerPush, "POST", "/api/v1/push/register"],
    ["DELETE push/register", unregisterPush, "DELETE", "/api/v1/push/register"],
  ];
  it.each(cases)("%s", async (_name, handler, method, url) => {
    const res = await handler(req(url, { method, body: method === "GET" ? undefined : {} }), { id });
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("UNAUTHORIZED");
  });
});

describe("isolamento entre usuários", () => {
  it("B não vê hábitos nem logs de A", async () => {
    const habit = await seedHabit(USER_A);
    await db.habitLog.create({ data: { habitId: habit.id, userId: USER_A, date: "2026-11-05" } });
    const habits = await (await listHabits(req("/api/v1/habits", { user: USER_B }))).json();
    expect(habits.habits).toEqual([]);
    const logs = await (await listLogs(req("/api/v1/logs?from=2026-11-01&to=2026-11-30", { user: USER_B }))).json();
    expect(logs.logs).toEqual([]);
  });
  it("B não edita o hábito de A", async () => {
    const habit = await seedHabit(USER_A, { name: "Original" });
    const res = await editHabit(req("/x", { user: USER_B, method: "PATCH", body: { name: "Invadido" } }), {
      id: habit.id as string,
    });
    expect(res.status).toBe(404);
    expect((await db.habit.findUnique({ where: { id: habit.id } }))?.name).toBe("Original");
  });
  it("B não arquiva nem exclui o hábito de A", async () => {
    const habit = await seedHabit(USER_A);
    await db.habitLog.create({ data: { habitId: habit.id, userId: USER_A, date: "2026-11-05" } });
    for (const url of ["/x", "/x?hard=true"]) {
      const res = await removeHabit(req(url, { user: USER_B, method: "DELETE" }), { id: habit.id as string });
      expect(res.status).toBe(404);
    }
    expect((await db.habit.findUnique({ where: { id: habit.id } }))?.archivedAt ?? null).toBeNull();
    expect(await db.habitLog.count()).toBe(1);
  });
  it("B não exclui em lote os hábitos de A e não descobre que existem", async () => {
    const habit = await seedHabit(USER_A);
    await db.habitLog.create({ data: { habitId: habit.id, userId: USER_A, date: "2026-11-05" } });
    await db.habitNote.create({ data: { habitId: habit.id, userId: USER_A, date: "2026-11-05", text: "nota" } });
    const res = await bulkDeleteHabits(
      req("/x", { user: USER_B, method: "POST", body: { ids: [habit.id, "0000000000000000000000bb"] } }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: [] });
    expect(await db.habit.count()).toBe(1);
    expect(await db.habitLog.count()).toBe(1);
    expect(await db.habitNote.count()).toBe(1);
  });
  it("B não registra progresso no hábito de A", async () => {
    const habit = await seedHabit(USER_A);
    const body = { clientId: uuid, habitId: habit.id, date: "2026-11-09", status: "DONE" };
    expect((await putLog(req("/x", { user: USER_B, method: "PUT", body }))).status).toBe(404);
    const batch = await batchLogs(req("/x", { user: USER_B, method: "POST", body: { items: [body] } }));
    expect((await batch.json()).rejected).toHaveLength(1);
    expect(await db.habitLog.count()).toBe(0);
  });
  it("B não altera o perfil de A", async () => {
    await seedProfile(USER_A, { displayName: "Ana" });
    await seedProfile(USER_B, { displayName: "Bia" });
    await putProfile(req("/x", { user: USER_B, method: "PUT", body: { displayName: "Hack" } }));
    expect((await db.profile.findMany({ where: { userId: USER_A } }))[0]).toMatchObject({ displayName: "Ana" });
  });
});

describe("cobertura da tabela de autorização", () => {
  it("toda rota /v1 está na tabela de 401 (rota nova sem teste de autorização falha aqui)", async () => {
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const { join, relative } = await import("node:path");
    const root = join(process.cwd(), "src/app/api/v1");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (name.endsWith("+api.ts")) files.push(relative(join(process.cwd(), "src/app/api"), full));
      }
    };
    walk(root);
    const source = readFileSync(join(process.cwd(), "src/server/__tests__/authorization.test.ts"), "utf8");
    const missing = files.filter((f) => !source.includes(`@/app/api/${f.replace(/\\/g, "/").replace(/\.ts$/, "")}`));
    expect(missing).toEqual([]);
    expect(files.length).toBeGreaterThan(10);
  });
});
