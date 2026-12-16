import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { deleteHabits } from "@/api/habits";
import { syncTimerNotifications } from "@/lib/notifications/timer";
import type { HabitDto } from "@/shared/schemas";
import { minutes, startTimer } from "@/shared/timer";
import { useHabitsStore } from "@/store/habits";
import { useSyncStore } from "@/store/sync";
import { useTimerStore } from "@/store/timer";
import { deleteHabitsEverywhere } from "./bulk-delete";

jest.mock("@/api/habits", () => ({ deleteHabits: jest.fn() }));
jest.mock("@/lib/notifications/timer", () => ({ syncTimerNotifications: jest.fn(async () => {}) }));
jest.mock("@/auth/client", () => ({ authClient: {} }));
jest.mock("@/api/logs", () => ({ postLogBatch: jest.fn(() => new Promise(() => {})), fetchLogs: jest.fn() }));
jest.mock("expo-crypto", () => ({ randomUUID: () => "00000000-0000-4000-8000-000000000001" }));
jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(async () => {}),
  NotificationFeedbackType: { Success: "success", Warning: "warning" },
}));

const mockDelete = deleteHabits as jest.Mock<typeof deleteHabits>;

const A = "a".repeat(24);
const B = "b".repeat(24);
const C = "c".repeat(24);

const habit = (id: string): HabitDto => ({
  id,
  templateId: null,
  name: id.slice(0, 1),
  emoji: "🧘",
  goalValue: 10,
  goalUnit: "MINUTES",
  days: [0, 1, 2, 3, 4, 5, 6],
  reminders: [],
  quickActions: true,
  order: 0,
  archivedAt: null,
  createdAt: "2026-10-01T00:00:00.000Z",
});

beforeEach(() => {
  jest.clearAllMocks();
  useHabitsStore.getState().clear();
  useSyncStore.setState({ queue: [], failed: false });
  useTimerStore.setState({ active: null });
  useHabitsStore.getState().hydrate([habit(A), habit(B), habit(C)], []);
});

describe("deleteHabitsEverywhere", () => {
  it("remove hábitos, logs, lembretes agendados e fila de sincronização só dos hábitos excluídos", async () => {
    const store = useHabitsStore.getState();
    store.applyLog(A, "2026-11-10", { status: "DONE" });
    store.applyLog(B, "2026-11-10", { status: "DONE" });
    store.setScheduledIds(A, ["n1"]);
    store.setScheduledIds(B, ["n2"]);
    mockDelete.mockResolvedValue([A, C]);

    await deleteHabitsEverywhere([A, C]);

    expect(mockDelete).toHaveBeenCalledWith([A, C]);
    const after = useHabitsStore.getState();
    expect(after.habits.map((h) => h.id)).toEqual([B]);
    expect(Object.keys(after.logs)).toEqual([`${B}:2026-11-10`]);
    expect(after.scheduledIds).toEqual({ [B]: ["n2"] });
    expect(useSyncStore.getState().queue.map((q) => q.habitId)).toEqual([B]);
  });

  it("encerra o timer em andamento do hábito excluído, mas não o de outro hábito", async () => {
    useTimerStore.setState({ active: startTimer(A, "2026-11-10", { mode: "stopwatch" }, 1000) });
    mockDelete.mockResolvedValue([A]);
    await deleteHabitsEverywhere([A]);
    expect(useTimerStore.getState().active).toBeNull();
    expect(syncTimerNotifications).toHaveBeenCalledWith(null, "");

    const other = startTimer(B, "2026-11-10", { mode: "countdown", focusMs: minutes(10) }, 1000);
    useTimerStore.setState({ active: other });
    mockDelete.mockResolvedValue([C]);
    await deleteHabitsEverywhere([C]);
    expect(useTimerStore.getState().active).toEqual(other);
  });

  it("não mexe em nada local quando o servidor falha", async () => {
    mockDelete.mockRejectedValue(new Error("offline"));
    await expect(deleteHabitsEverywhere([A])).rejects.toThrow("offline");
    expect(useHabitsStore.getState().habits).toHaveLength(3);
  });
});
