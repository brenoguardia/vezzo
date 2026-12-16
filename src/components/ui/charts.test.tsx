import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";
import { MonthBars } from "@/features/habits/history/MonthBars";
import type { DayBar } from "@/shared/habit-history";
import { BarChart } from "./BarChart";

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(() => Promise.resolve()) }));
const selection = Haptics.selectionAsync as jest.Mock<typeof Haptics.selectionAsync>;

const WIDTH = 280;
const data = ["S", "T", "Q", "Q", "S", "S", "D"].map((label, i) => ({
  label,
  value: (i + 1) / 7,
  detail: `Dia ${i + 1}: ${Math.round(((i + 1) / 7) * 100)}%`,
}));

async function mountBars(props: Partial<React.ComponentProps<typeof BarChart>> = {}) {
  await render(<BarChart testID="chart" data={data} accessibilityLabel="Conclusão" hint="Toque para ver" {...props} />);
  const touch = screen.queryByTestId("chart-touch");
  if (touch) await fireEvent(touch, "layout", { nativeEvent: { layout: { width: WIDTH, height: 150 } } });
  return touch;
}
const at = (x: number) => ({ nativeEvent: { locationX: x } });

describe("BarChart interativo", () => {
  beforeEach(() => {
    selection.mockClear();
  });

  it("mostra a dica e nenhum valor enquanto nada está selecionado", async () => {
    await mountBars();
    expect(screen.getByText("Toque para ver")).toBeTruthy();
    expect(screen.queryByText(/^Dia \d/)).toBeNull();
  });

  it("tocar numa coluna mostra o detalhe dela e dá um toque de haptics", async () => {
    const touch = await mountBars();
    // 7 colunas em 280 pt: cada uma tem 40 pt; x = 100 cai na 3ª (índice 2).
    await fireEvent(touch!, "responderGrant", at(100));
    expect(screen.getByText("Dia 3: 43%")).toBeTruthy();
    expect(screen.queryByText("Toque para ver")).toBeNull();
    expect(selection).toHaveBeenCalledTimes(1);
  });

  it("arrastar troca de coluna; soltar depois de arrastar mantém a seleção", async () => {
    const touch = await mountBars();
    await fireEvent(touch!, "responderGrant", at(10));
    await fireEvent(touch!, "responderMove", at(150));
    await fireEvent(touch!, "responderMove", at(279));
    expect(screen.getByText("Dia 7: 100%")).toBeTruthy();
    expect(selection).toHaveBeenCalledTimes(3);
    await fireEvent(touch!, "responderRelease", at(279));
    expect(screen.getByText("Dia 7: 100%")).toBeTruthy();
  });

  it("movimentos dentro da mesma coluna não repetem o haptics", async () => {
    const touch = await mountBars();
    await fireEvent(touch!, "responderGrant", at(100));
    await fireEvent(touch!, "responderMove", at(104));
    await fireEvent(touch!, "responderMove", at(110));
    expect(selection).toHaveBeenCalledTimes(1);
  });

  it("tocar de novo na coluna selecionada limpa a seleção", async () => {
    const touch = await mountBars();
    await fireEvent(touch!, "responderGrant", at(100));
    await fireEvent(touch!, "responderRelease", at(100));
    expect(screen.getByText("Dia 3: 43%")).toBeTruthy();
    await fireEvent(touch!, "responderGrant", at(100));
    await fireEvent(touch!, "responderRelease", at(100));
    expect(screen.queryByText("Dia 3: 43%")).toBeNull();
    expect(screen.getByText("Toque para ver")).toBeTruthy();
  });

  it("se o ScrollView assume o gesto, a seleção do toque inicial é descartada", async () => {
    const touch = await mountBars();
    await fireEvent(touch!, "responderGrant", at(100));
    expect(screen.getByText("Dia 3: 43%")).toBeTruthy();
    await fireEvent(touch!, "responderTerminate", at(100));
    expect(screen.queryByText("Dia 3: 43%")).toBeNull();
  });

  it("limita a coluna às bordas quando o dedo sai do gráfico", async () => {
    const touch = await mountBars();
    await fireEvent(touch!, "responderGrant", at(-30));
    expect(screen.getByText("Dia 1: 14%")).toBeTruthy();
    await fireEvent(touch!, "responderMove", at(999));
    expect(screen.getByText("Dia 7: 100%")).toBeTruthy();
  });

  it("o rótulo de acessibilidade traz todos os valores (leitor de tela não arrasta)", async () => {
    await mountBars();
    const chart = screen.getByTestId("chart");
    expect(chart.props.accessibilityLabel).toContain("Conclusão");
    expect(chart.props.accessibilityLabel).toContain("Dia 1: 14%");
    expect(chart.props.accessibilityLabel).toContain("Dia 7: 100%");
  });

  it("sem `detail` o gráfico continua só de leitura", async () => {
    const touch = await mountBars({ data: data.map(({ detail: _detail, ...d }) => d) });
    expect(touch).toBeNull();
    expect(screen.queryByText("Toque para ver")).toBeNull();
  });
});

const bars: DayBar[] = Array.from({ length: 30 }, (_, i) => ({
  date: `2026-12-${String(i + 1).padStart(2, "0")}`,
  day: i + 1,
  ratio: i % 3 === 0 ? 1 : 0.5,
  done: i % 3 === 0,
}));

describe("MonthBars interativo", () => {
  it("arrastar sobre a faixa lê o valor de cada dia", async () => {
    await render(
      <MonthBars
        testID="month"
        bars={bars}
        accessibilityLabel="Progresso diário"
        hint="Toque para ver"
        detailFor={(b) => `Dia ${b.day}: ${b.done ? "feito" : "parcial"}`}
      />,
    );
    const touch = screen.getByTestId("month-touch");
    await fireEvent(touch, "layout", { nativeEvent: { layout: { width: 300, height: 110 } } });
    // 30 dias em 300 pt: 10 pt por dia; x = 5 → dia 1, x = 165 → dia 17.
    await fireEvent(touch, "responderGrant", at(5));
    expect(screen.getByText("Dia 1: feito")).toBeTruthy();
    await fireEvent(touch, "responderMove", at(165));
    expect(screen.getByText("Dia 17: parcial")).toBeTruthy();
  });

  it("sem detailFor é só de leitura", async () => {
    await render(<MonthBars testID="month" bars={bars} accessibilityLabel="Progresso diário" />);
    expect(screen.queryByTestId("month-touch")).toBeNull();
  });
});
