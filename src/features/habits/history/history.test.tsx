import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { fetchLogs } from "@/api/logs";
import HabitHistory from "@/app/habit/[id]/history";
import { setLocale } from "@/i18n";
import { formatLongDate } from "@/lib/format";
import { addDays, localDate } from "@/shared/dates";
import type { HabitDto, LogDto, ProfileDto } from "@/shared/schemas";
import { useHabitsStore } from "@/store/habits";
import { useHydrationStore } from "@/store/hydration";
import { useProfileStore } from "@/store/profile";
import { useSyncStore } from "@/store/sync";

let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => mockParams,
}));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/lib/useLayoutMode", () => ({
  useLayoutMode: () => (jest.requireActual("@/lib/layout-mode") as typeof import("@/lib/layout-mode")).layoutInfo(390),
}));
jest.mock("@/features/habits/hydrate", () => ({ hydrateHabits: jest.fn() }));
jest.mock("expo-crypto", () => ({ randomUUID: () => "00000000-0000-4000-8000-000000000001" }));
jest.mock("@/api/logs", () => ({ postLogBatch: jest.fn(() => new Promise(() => {})), fetchLogs: jest.fn() }));
jest.mock("@/api/summary", () => ({ fetchHabits: jest.fn(), fetchStats: jest.fn() }));
jest.mock("@/auth/client", () => ({ authClient: {} }));

const mockFetchLogs = fetchLogs as jest.Mock<typeof fetchLogs>;

const ID = "a".repeat(24);
const today = localDate(new Date(), "UTC");

const profile = {
  displayName: "Ana",
  accent: "#b9d94c",
  themeMode: "DARK",
  language: "pt-BR",
  timezone: "UTC",
  onboardingDone: true,
  createdAt: "2026-10-01T00:00:00.000Z",
} as ProfileDto;

const habit = (over: Partial<HabitDto> = {}): HabitDto => ({
  id: ID,
  templateId: null,
  name: "Meditar",
  emoji: "🧘",
  goalValue: 1,
  goalUnit: "BOOLEAN",
  days: [0, 1, 2, 3, 4, 5, 6],
  reminders: [],
  quickActions: true,
  order: 0,
  archivedAt: null,
  createdAt: `${addDays(today, -5)}T00:00:00.000Z`,
  ...over,
});

const done = (date: string): LogDto => ({
  id: "b".repeat(24),
  habitId: ID,
  date,
  value: 1,
  status: "DONE",
  source: "APP",
  completedAt: null,
  clientId: null,
});

beforeEach(() => {
  jest.clearAllMocks();
  setLocale("pt-BR");
  mockFetchLogs.mockResolvedValue([]);
  useProfileStore.setState({ profile, status: "ready" });
  useHabitsStore.getState().clear();
  useSyncStore.setState({ queue: [], failed: false });
  useHydrationStore.setState({ status: "ready" });
  mockParams = { id: ID };
});

describe("Histórico do hábito", () => {
  it("o calendário mostra o dia cumprido e pede o histórico do hábito até hoje", async () => {
    useHabitsStore.getState().hydrate([habit()], [done(today)]);
    await render(<HabitHistory />);
    expect(screen.getByText("Meditar")).toBeTruthy();
    expect(screen.getByLabelText(`${formatLongDate(today, "pt-BR")}, feito`)).toBeTruthy();
    expect(screen.getByText("1 dia cumprido neste mês")).toBeTruthy();
    await waitFor(() => expect(mockFetchLogs).toHaveBeenCalledWith(addDays(today, -5), today));
  });

  it("usa os registros do servidor para meses fora do cache do aparelho", async () => {
    const old = addDays(today, -3);
    mockFetchLogs.mockResolvedValue([done(old)]);
    useHabitsStore.getState().hydrate([habit()], []);
    await render(<HabitHistory />);
    // Nos dias 1 a 3, o registro cai no mês anterior ao exibido.
    if (old.slice(0, 7) !== today.slice(0, 7))
      await fireEvent.press(screen.getByRole("button", { name: "Mês anterior" }));
    await waitFor(() => expect(screen.getByLabelText(`${formatLongDate(old, "pt-BR")}, feito`)).toBeTruthy());
  });

  it("Estatísticas mostra a pontuação do hábito", async () => {
    const logs = [-5, -4, -3, -2, -1].map((n) => done(addDays(today, n)));
    useHabitsStore.getState().hydrate([habit()], logs);
    await render(<HabitHistory />);
    await fireEvent.press(screen.getByRole("radio", { name: "Estatísticas" }));
    expect(screen.getByText("Pontuação do hábito")).toBeTruthy();
    expect(screen.getByLabelText("Pontuação 100 de 100")).toBeTruthy();
    expect(screen.getByText("Melhor sequência")).toBeTruthy();
    // Hábito de meta "feito": sem a seção de valores.
    expect(screen.queryByText("Total registrado")).toBeNull();
  });

  it("hábito numérico mostra os totais registrados", async () => {
    useHabitsStore.getState().hydrate([habit({ goalUnit: "MINUTES", goalValue: 10 })], [{ ...done(today), value: 12 }]);
    await render(<HabitHistory />);
    await fireEvent.press(screen.getByRole("radio", { name: "Estatísticas" }));
    expect(screen.getByText("Total registrado")).toBeTruthy();
    expect(screen.getByText("Esta semana")).toBeTruthy();
  });

  it("não deixa navegar antes do mês de criação nem depois do mês atual", async () => {
    useHabitsStore.getState().hydrate([habit()], []);
    await render(<HabitHistory />);
    const prev = screen.getByRole("button", { name: "Mês anterior" });
    const next = screen.getByRole("button", { name: "Próximo mês" });
    expect(next.props.accessibilityState.disabled).toBe(true);
    // Criado há 5 dias: o mês anterior só existe se a criação cruzou a virada do mês.
    const crossed = addDays(today, -5).slice(0, 7) !== today.slice(0, 7);
    expect(prev.props.accessibilityState.disabled).toBe(!crossed);
  });

  it("falha de rede mostra aviso, mantém o que está no aparelho e tenta de novo", async () => {
    mockFetchLogs.mockRejectedValue(new Error("offline"));
    useHabitsStore.getState().hydrate([habit()], [done(today)]);
    await render(<HabitHistory />);
    await waitFor(() => expect(screen.getByText(/Não foi possível carregar o histórico completo/)).toBeTruthy());
    expect(screen.getByLabelText(`${formatLongDate(today, "pt-BR")}, feito`)).toBeTruthy();
    mockFetchLogs.mockResolvedValue([]);
    await fireEvent.press(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(mockFetchLogs).toHaveBeenCalledTimes(2));
  });

  it("hábito inexistente mostra a mensagem, não o histórico", async () => {
    mockParams = { id: "9".repeat(24) };
    await render(<HabitHistory />);
    expect(screen.getByText(/não encontrado/i)).toBeTruthy();
  });

  it("em inglês usa os textos e o mês no idioma", async () => {
    setLocale("en");
    useHabitsStore.getState().hydrate([habit()], [done(today)]);
    await render(<HabitHistory />);
    expect(screen.getByRole("radio", { name: "Statistics" })).toBeTruthy();
    expect(screen.getByLabelText(`${formatLongDate(today, "en")}, done`)).toBeTruthy();
  });
});
