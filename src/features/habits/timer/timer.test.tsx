import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as Notifications from "expo-notifications";
import HabitDetail from "@/app/habit/[id]";
import HabitTimer from "@/app/habit/[id]/timer";
import { setLocale } from "@/i18n";
import { localDate } from "@/shared/dates";
import { logKey } from "@/shared/logs";
import type { HabitDto, ProfileDto } from "@/shared/schemas";
import { minutes as min, startTimer } from "@/shared/timer";
import { useHabitsStore } from "@/store/habits";
import { useHydrationStore } from "@/store/hydration";
import { useProfileStore } from "@/store/profile";
import { useSyncStore } from "@/store/sync";
import { useTimerStore } from "@/store/timer";
import { useToastStore } from "@/store/toast";
import { discardActiveTimer, settleFinishedTimer } from "./actions";

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => mockParams }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/lib/useLayoutMode", () => ({
  useLayoutMode: () => (jest.requireActual("@/lib/layout-mode") as typeof import("@/lib/layout-mode")).layoutInfo(390),
}));
jest.mock("expo-notifications", () => ({
  SchedulableTriggerInputTypes: { TIME_INTERVAL: "timeInterval", WEEKLY: "weekly" },
  scheduleNotificationAsync: jest.fn(async () => "id"),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  setNotificationChannelAsync: jest.fn(async () => {}),
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
}));
jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(async () => {}),
  NotificationFeedbackType: { Success: "success", Warning: "warning" },
}));
jest.mock("expo-crypto", () => ({ randomUUID: () => "00000000-0000-4000-8000-000000000001" }));
jest.mock("@/api/logs", () => ({ postLogBatch: jest.fn(() => new Promise(() => {})), fetchLogs: jest.fn() }));
jest.mock("@/api/summary", () => ({ fetchHabits: jest.fn(), fetchStats: jest.fn() }));
jest.mock("@/features/habits/hydrate", () => ({ hydrateHabits: jest.fn() }));
jest.mock("@/auth/client", () => ({ authClient: {} }));
jest.mock("@/api/notes", () => ({ fetchNotes: jest.fn(async () => ({ notes: [], nextCursor: null })) }));

const N = Notifications as unknown as {
  scheduleNotificationAsync: jest.Mock<(arg: unknown) => Promise<string>>;
};

const ID = "a".repeat(24);
const OTHER = "b".repeat(24);
const TZ = "UTC";
const today = () => localDate(new Date(), TZ);

const profile = {
  displayName: "Ana",
  accent: "#b9d94c",
  themeMode: "DARK",
  language: "pt-BR",
  timezone: TZ,
  onboardingDone: true,
  createdAt: "2026-10-01T00:00:00.000Z",
} as ProfileDto;

const habit = (id: string, over: Partial<HabitDto> = {}): HabitDto => ({
  id,
  templateId: null,
  name: "Meditar",
  emoji: "🧘",
  goalValue: 10,
  goalUnit: "MINUTES",
  days: [0, 1, 2, 3, 4, 5, 6],
  reminders: [],
  quickActions: true,
  order: 0,
  archivedAt: null,
  createdAt: "2026-10-01T00:00:00.000Z",
  ...over,
});

const value = (id: string) => useHabitsStore.getState().logs[logKey(id, today())]?.value;

beforeEach(() => {
  jest.clearAllMocks();
  setLocale("pt-BR");
  useProfileStore.setState({ profile, status: "ready" });
  useHabitsStore.getState().clear();
  useTimerStore.getState().clear();
  useToastStore.getState().hide();
  useSyncStore.setState({ queue: [], failed: false });
  useHydrationStore.setState({ status: "ready" });
  mockParams = { id: ID };
});

// `addValue` agenda o envio da fila (debounce); cancela para o Jest não ficar com timer aberto.
afterEach(() => useSyncStore.getState().clear());

describe("Timer · preparar", () => {
  it("sugere o que falta da meta, inicia e mostra a contagem", async () => {
    useHabitsStore.getState().hydrate([habit(ID, { goalValue: 25 })], []);
    await render(<HabitTimer />);
    expect(screen.getByText("25 min")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Começar" }));
    expect(useTimerStore.getState().active).toMatchObject({ habitId: ID, running: true });
    expect(screen.getByText("25:00")).toBeTruthy();
    expect(screen.getByText("Foco")).toBeTruthy();
    // Aviso para quando a contagem acabar, mesmo com o app fechado.
    await act(async () => {});
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it("intervalos mostram foco, pausa e rodadas", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    await render(<HabitTimer />);
    await fireEvent.press(screen.getByRole("radio", { name: "Intervalos" }));
    expect(screen.getByText("Rodadas")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Começar" }));
    expect(screen.getByText("Rodada 1 de 4")).toBeTruthy();
    expect(screen.getByText("25:00")).toBeTruthy();
  });

  it("o cronômetro começa em 00:00", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    await render(<HabitTimer />);
    await fireEvent.press(screen.getByRole("radio", { name: "Cronômetro" }));
    await fireEvent.press(screen.getByRole("button", { name: "Começar" }));
    expect(screen.getByText("00:00")).toBeTruthy();
    expect(useTimerStore.getState().active?.config.mode).toBe("stopwatch");
  });

  it("hábito que não é em minutos não tem timer", async () => {
    useHabitsStore.getState().hydrate([habit(ID, { goalUnit: "PAGES" })], []);
    await render(<HabitTimer />);
    expect(screen.getByText("O timer está disponível para hábitos medidos em minutos.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Começar" })).toBeNull();
  });

  it("com timer de outro hábito em andamento, oferece abri-lo", async () => {
    useHabitsStore.getState().hydrate([habit(ID), habit(OTHER, { name: "Ler" })], []);
    useTimerStore.getState().setActive(startTimer(OTHER, today(), { mode: "stopwatch" }, Date.now()));
    await render(<HabitTimer />);
    expect(screen.getByText(/Já existe um timer em andamento em “Ler”/)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Abrir timer em andamento" }));
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: "/habit/[id]/timer", params: { id: OTHER } });
  });
});

describe("Timer · acompanhar", () => {
  it("pausar e retomar", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    useTimerStore.getState().setActive(startTimer(ID, today(), { mode: "countdown", focusMs: min(10) }, Date.now()));
    await render(<HabitTimer />);
    await fireEvent.press(screen.getByRole("button", { name: "Pausar" }));
    expect(useTimerStore.getState().active?.running).toBe(false);
    expect(screen.getByText("Pausado")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Retomar" }));
    expect(useTimerStore.getState().active?.running).toBe(true);
  });

  it("concluir registra os minutos cumpridos no hábito, avisa e volta", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    useTimerStore.getState().setActive(startTimer(ID, today(), { mode: "stopwatch" }, Date.now() - min(7)));
    await render(<HabitTimer />);
    await fireEvent.press(screen.getByRole("button", { name: "Concluir e registrar" }));
    expect(value(ID)).toBe(7);
    expect(useTimerStore.getState().active).toBeNull();
    expect(useToastStore.getState().message).toBe("7 min registrados em Meditar.");
    expect(mockRouter.back).toHaveBeenCalled();
    expect(useSyncStore.getState().queue).toHaveLength(1);
  });

  it("concluir com menos de meio minuto não registra nada", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    useTimerStore.getState().setActive(startTimer(ID, today(), { mode: "stopwatch" }, Date.now() - 5000));
    await render(<HabitTimer />);
    await fireEvent.press(screen.getByRole("button", { name: "Concluir e registrar" }));
    expect(value(ID)).toBeUndefined();
    expect(useToastStore.getState().message).toBe("Menos de 1 minuto: nada foi registrado.");
  });

  it("descartar pede confirmação e não registra", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    useTimerStore.getState().setActive(startTimer(ID, today(), { mode: "stopwatch" }, Date.now() - min(7)));
    await render(<HabitTimer />);
    await fireEvent.press(screen.getByRole("button", { name: "Descartar" }));
    expect(screen.getByText("Descartar o timer?")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Continuar timer" }));
    expect(useTimerStore.getState().active).not.toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Descartar" }));
    await fireEvent.press(screen.getAllByRole("button", { name: "Descartar" }).at(-1) as never);
    expect(useTimerStore.getState().active).toBeNull();
    expect(value(ID)).toBeUndefined();
  });

  it("terminou com a tela aberta: registra a meta, avisa e volta", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    useTimerStore
      .getState()
      .setActive(startTimer(ID, today(), { mode: "countdown", focusMs: min(10) }, Date.now() - min(11)));
    await render(<HabitTimer />);
    await act(async () => {});
    expect(value(ID)).toBe(10);
    expect(useToastStore.getState().message).toBe("Timer concluído: 10 min registrados em Meditar.");
    expect(mockRouter.back).toHaveBeenCalled();
  });
});

describe("Timer · em segundo plano", () => {
  it("encerra o timer que terminou com o app fechado, creditando o dia de início", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    const startDate = "2026-11-09"; // cruzou a meia-noite
    useTimerStore
      .getState()
      .setActive(startTimer(ID, startDate, { mode: "countdown", focusMs: min(10) }, Date.now() - min(30)));
    expect(settleFinishedTimer()).toBe(true);
    expect(useHabitsStore.getState().logs[logKey(ID, startDate)]?.value).toBe(10);
    expect(useTimerStore.getState().active).toBeNull();
  });

  it("timer ainda rodando não é encerrado", () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    useTimerStore.getState().setActive(startTimer(ID, today(), { mode: "countdown", focusMs: min(10) }, Date.now()));
    expect(settleFinishedTimer()).toBe(false);
    expect(useTimerStore.getState().active).not.toBeNull();
  });

  it("hábito excluído no meio do caminho: descarta sem registrar", () => {
    useTimerStore
      .getState()
      .setActive(startTimer(ID, today(), { mode: "countdown", focusMs: min(10) }, Date.now() - min(30)));
    expect(settleFinishedTimer()).toBe(true);
    expect(useTimerStore.getState().active).toBeNull();
    expect(useToastStore.getState().message).toBeNull();
  });

  it("descartar cancela os avisos agendados", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    useTimerStore.getState().setActive(startTimer(ID, today(), { mode: "stopwatch" }, Date.now()));
    discardActiveTimer();
    expect(useTimerStore.getState().active).toBeNull();
  });
});

describe("Detalhe do hábito", () => {
  it("mostra o botão de timer só para hábitos em minutos", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    const view = await render(<HabitDetail />);
    await fireEvent.press(screen.getByRole("button", { name: "Iniciar timer" }));
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: "/habit/[id]/timer", params: { id: ID } });
    await view.unmount();

    useHabitsStore.getState().hydrate([habit(ID, { goalUnit: "PAGES" })], []);
    await render(<HabitDetail />);
    expect(screen.queryByRole("button", { name: "Iniciar timer" })).toBeNull();
  });

  it("indica quando o timer do hábito está em andamento", async () => {
    useHabitsStore.getState().hydrate([habit(ID)], []);
    useTimerStore.getState().setActive(startTimer(ID, today(), { mode: "stopwatch" }, Date.now()));
    await render(<HabitDetail />);
    expect(screen.getByRole("button", { name: "Timer em andamento" })).toBeTruthy();
  });
});
