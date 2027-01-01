import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { Linking } from "react-native";
import { i18n } from "@/i18n";
import { PROMO_VIDEO, STORE_LINKS } from "@/shared/landing";
import { ACCENTS, DEFAULT_ACCENT } from "@/shared/tokens";
import { useThemeStore } from "@/store/theme";
import { LandingScreen } from "./LandingScreen";

jest.mock("expo-router", () => {
  const { Text } = jest.requireActual<typeof import("react-native")>("react-native");
  return {
    Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
      <Text accessibilityHint={href}>{children}</Text>
    ),
  };
});

/** Escolhe uma função no explorador (cada demo só aparece depois de escolhida). */
async function openTab(id: string) {
  await fireEvent.press(screen.getByTestId(`tab-${id}`));
}

describe("LandingScreen", () => {
  beforeEach(() => {
    i18n.locale = "pt-BR";
  });
  afterEach(() => {
    STORE_LINKS.appStore = null;
    STORE_LINKS.playStore = null;
    PROMO_VIDEO["pt-BR"] = null;
    PROMO_VIDEO.en = null;
    jest.restoreAllMocks();
  });

  it("apresenta o app em pt-BR com título, funções e rodapé legal", async () => {
    await render(<LandingScreen />);
    expect(screen.getByRole("header", { name: /Rotina simples/ })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Veja a sequência crescer" })).toBeTruthy();
    expect(screen.getByText("Termos de Uso")).toBeTruthy();
    expect(screen.getByText("Excluir conta")).toBeTruthy();
  });

  it("rodapé leva ao site da IT Builder no idioma da página", async () => {
    const view = await render(<LandingScreen />);
    expect(screen.getByText("Criado pela IT Builder")).toBeTruthy();
    expect(screen.getByHintText("https://itbuilder.com.br/pt-BR")).toBeTruthy();
    await view.unmount();

    i18n.locale = "en";
    await render(<LandingScreen />);
    expect(screen.getByText("Made by IT Builder")).toBeTruthy();
    expect(screen.getByHintText("https://itbuilder.com.br/en-US")).toBeTruthy();
  });

  it("renderiza em inglês quando o idioma é en", async () => {
    i18n.locale = "en";
    await render(<LandingScreen />);
    expect(screen.getByRole("header", { name: /Simple routine/ })).toBeTruthy();
    expect(screen.getByRole("header", { name: "Pay once" })).toBeTruthy();
  });

  it("a demo do Hoje reage ao toque: anel, mensagem e sequência", async () => {
    await render(<LandingScreen />);
    expect(screen.getByText("3/5")).toBeTruthy();
    expect(screen.getByText("Sequência de 12 dias")).toBeTruthy();
    await fireEvent.press(screen.getByRole("checkbox", { name: /Beber água/ }));
    await fireEvent.press(screen.getByRole("checkbox", { name: /Ler/ }));
    expect(screen.getByText("5/5")).toBeTruthy();
    expect(screen.getByText("Dia completo. Até amanhã!")).toBeTruthy();
    expect(screen.getByText("Sequência de 13 dias")).toBeTruthy();
    await fireEvent.press(screen.getByRole("checkbox", { name: /Ler/ }));
    expect(screen.getByText("4/5")).toBeTruthy();
    expect(screen.getByText("Sequência de 12 dias")).toBeTruthy();
  });

  it("escolher uma cor de destaque troca o tema da página", async () => {
    await render(<LandingScreen />);
    await openTab("theme");
    await fireEvent.press(screen.getByRole("radio", { name: "Cor de destaque 3" }));
    expect(useThemeStore.getState().accent).toBe(ACCENTS[2]);
    expect(screen.getByRole("radio", { name: "Cor de destaque 3" }).props.accessibilityState).toMatchObject({
      selected: true,
    });
    await act(async () => {
      useThemeStore.getState().setAccent(DEFAULT_ACCENT);
    });
  });

  it("lembrete: concluir, adiar e pular mostram o resultado; tocar de novo desfaz", async () => {
    await render(<LandingScreen />);
    expect(screen.getByText("Meta de hoje: 2,5 L. Você já bebeu 1,8 L.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Concluir" }));
    expect(screen.getByText("Beber água concluído. Boa!")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Adiar 1 h" }));
    expect(screen.getByText("Combinado: aviso de novo em 1 hora.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Adiar 1 h" }));
    expect(screen.getByText("Meta de hoje: 2,5 L. Você já bebeu 1,8 L.")).toBeTruthy();
  });

  it("criar hábito: escolher hábito, ajustar meta e dias atualiza a prévia", async () => {
    await render(<LandingScreen />);
    expect(screen.getByText("10 min · Seg, Ter, Qua, Qui, Sex")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: /Ler/ }));
    expect(screen.getByText("15 pág. · Seg, Ter, Qua, Qui, Sex")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Aumentar meta"));
    expect(screen.getByText("20 pág. · Seg, Ter, Qua, Qui, Sex")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Sábado" }));
    await fireEvent.press(screen.getByRole("button", { name: "Domingo" }));
    expect(screen.getByText("20 pág. · Todo dia")).toBeTruthy();
  });

  it("criar hábito: o último dia ativo não pode ser desmarcado", async () => {
    await render(<LandingScreen />);
    for (const day of ["Terça", "Quarta", "Quinta", "Sexta", "Segunda"])
      await fireEvent.press(screen.getByRole("button", { name: day }));
    expect(screen.getByText("10 min · Seg")).toBeTruthy();
  });

  it("sequência: marcar e desmarcar dias muda o número, a mensagem e as conquistas", async () => {
    await render(<LandingScreen />);
    await openTab("streak");
    expect(screen.getByTestId("streak-number").props.children).toBe(12);
    expect(screen.getByText("12/15")).toBeTruthy();
    await fireEvent.press(screen.getByRole("checkbox", { name: "Quinta" }));
    expect(screen.getByTestId("streak-number").props.children).toBe(0);
    expect(screen.getByText("Comece sua sequência hoje.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("checkbox", { name: "Quinta" }));
    await fireEvent.press(screen.getByRole("checkbox", { name: "Terça" }));
    expect(screen.getByTestId("streak-number").props.children).toBe(2);
    expect(screen.getByText("2/15")).toBeTruthy();
  });

  it("sequência: dias depois de hoje não podem ser marcados", async () => {
    await render(<LandingScreen />);
    await openTab("streak");
    expect(screen.getByRole("checkbox", { name: "Sexta" }).props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("apresenta o presente por meta e as anotações como funções", async () => {
    await render(<LandingScreen />);
    expect(screen.getByRole("header", { name: "Dê a si mesmo um presente" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Suas anotações, em linha do tempo" })).toBeTruthy();
  });

  it("presente: concluir o dia avança, perder um dia recomeça e cumprir permite resgatar", async () => {
    await render(<LandingScreen />);
    expect(screen.getByText("12 de 30 dias")).toBeTruthy();
    expect(screen.getByText("Faltam 18 dias")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Concluir o dia" }));
    expect(screen.getByText("13 de 30 dias")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Perder um dia" }));
    expect(screen.getByText("0 de 30 dias")).toBeTruthy();
    expect(screen.getByText("Recomeçou · tentativa 2")).toBeTruthy();
    // 30 dias seguidos: a meta é cumprida e o presente pode ser resgatado.
    for (let i = 0; i < 30; i++) await fireEvent.press(screen.getByRole("button", { name: "Concluir o dia" }));
    expect(screen.getByText("Meta cumprida! 🎉")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Concluir o dia" }).props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByRole("button", { name: "Já me presenteei" }));
    expect(screen.getByText("Presente resgatado")).toBeTruthy();
  });

  it("presente: escolher o presente e a duração atualiza o cartão", async () => {
    await render(<LandingScreen />);
    await fireEvent.press(screen.getByRole("button", { name: /Viagem/ }));
    // O presente aparece no chip selecionado e no cartão.
    expect(screen.getAllByText("✈️ Viagem")).toHaveLength(2);
    await fireEvent.press(screen.getByRole("button", { name: "90 dias" }));
    expect(screen.getByText("12 de 90 dias")).toBeTruthy();
  });

  it("anotações: escrever e salvar põe a anotação no topo da linha do tempo", async () => {
    await render(<LandingScreen />);
    await openTab("notes");
    expect(screen.getByText("Meditei logo cedo e o dia rendeu mais.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Salvar anotação" }).props.accessibilityState.disabled).toBe(true);
    const todayLabels = screen.getAllByText("Hoje").length;
    await fireEvent.changeText(screen.getByLabelText("Anotação"), "Hoje foi tranquilo");
    await fireEvent.press(screen.getByRole("button", { name: "Salvar anotação" }));
    expect(screen.getByText("Hoje foi tranquilo")).toBeTruthy();
    // A anotação de hoje ganha o próprio dia "Hoje" na linha do tempo.
    expect(screen.getAllByText("Hoje")).toHaveLength(todayLabels + 1);
    expect(screen.getByLabelText("Anotação").props.value).toBe("");
  });

  it("anotações: os exemplos acompanham o idioma e mantêm o que a pessoa escreveu", async () => {
    await render(<LandingScreen />);
    await openTab("notes");
    await fireEvent.changeText(screen.getByLabelText("Anotação"), "Minha anotação");
    await fireEvent.press(screen.getByRole("button", { name: "Salvar anotação" }));
    expect(screen.getByText("Meditei logo cedo e o dia rendeu mais.")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Mudar idioma para inglês"));
    expect(await screen.findByText("Meditated early and the day went better.")).toBeTruthy();
    expect(screen.queryByText("Meditei logo cedo e o dia rendeu mais.")).toBeNull();
    // O que foi escrito continua, e os rótulos de dia também mudaram de idioma.
    expect(screen.getByText("Minha anotação")).toBeTruthy();
    expect(screen.getByText("Yesterday")).toBeTruthy();
    expect(screen.queryByText("Ontem")).toBeNull();
  });

  it("tema: o controle de aparência troca o modo da página", async () => {
    await render(<LandingScreen />);
    await openTab("theme");
    await fireEvent.press(screen.getByRole("radio", { name: "Claro" }));
    expect(useThemeStore.getState().mode).toBe("light");
    await act(async () => {
      useThemeStore.getState().setMode("system");
    });
  });

  it("histórico: marcar e desmarcar dias muda a pontuação e a melhor sequência", async () => {
    await render(<LandingScreen />);
    await openTab("history");
    expect(screen.getByTestId("history-score").props.children).toBe("80%");
    expect(screen.getByTestId("history-best").props.children).toBe(6);
    await fireEvent.press(screen.getByRole("checkbox", { name: "Dia 4 do mês" })); // preenche o buraco
    expect(screen.getByTestId("history-best").props.children).toBe(9);
    expect(screen.getByTestId("history-score").props.children).toBe("84%");
    await fireEvent.press(screen.getByRole("checkbox", { name: "Dia 4 do mês" }));
    expect(screen.getByTestId("history-score").props.children).toBe("80%");
    // Dias que ainda não aconteceram não podem ser marcados.
    expect(screen.getByRole("checkbox", { name: "Dia 28 do mês" }).props.accessibilityState.disabled).toBe(true);
  });

  it("a cada N dias: o prazo recomeça a partir do último feito, e o atraso aparece", async () => {
    await render(<LandingScreen />);
    await openTab("interval");
    expect(screen.getByTestId("interval-status").props.children).toBe("Vence hoje");
    await fireEvent.press(screen.getByRole("button", { name: "Feito hoje" }));
    expect(screen.getByTestId("interval-status").props.children).toBe("Próximo em 3 dias");
    await fireEvent.press(screen.getByRole("button", { name: "Passar um dia" }));
    await fireEvent.press(screen.getByRole("button", { name: "Feito hoje" })); // antes do prazo
    expect(screen.getByTestId("interval-status").props.children).toBe("Próximo em 3 dias");
    await fireEvent.press(screen.getByRole("button", { name: "Passar um dia" }));
    await fireEvent.press(screen.getByRole("button", { name: "Passar um dia" }));
    await fireEvent.press(screen.getByRole("button", { name: "Passar um dia" }));
    expect(screen.getByTestId("interval-status").props.children).toBe("Vence hoje");
    await fireEvent.press(screen.getByRole("button", { name: "Passar um dia" }));
    expect(screen.getByTestId("interval-status").props.children).toBe("Atrasado há 1 dia");
  });

  it("timer: começa, pausa, retoma e registra os minutos ao zerar", async () => {
    jest.useFakeTimers();
    await render(<LandingScreen />);
    await openTab("timer");
    const timer = within(screen.getByTestId("timer-demo"));
    expect(screen.getByTestId("timer-clock").props.children).toBe("25:00");
    await fireEvent.press(timer.getByRole("button", { name: "Começar" }));
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(screen.getByTestId("timer-clock").props.children).toBe("24:00");
    await fireEvent.press(timer.getByRole("button", { name: "Pausar" }));
    expect(timer.getByRole("button", { name: "Retomar" })).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId("timer-clock").props.children).toBe("24:00");
    await fireEvent.press(timer.getByRole("button", { name: "Retomar" }));
    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(screen.getByTestId("timer-clock").props.children).toBe("00:00");
    expect(screen.getByText("25 min registrados no hábito")).toBeTruthy();
    await fireEvent.press(timer.getByRole("button", { name: "Recomeçar" }));
    expect(screen.getByTestId("timer-clock").props.children).toBe("25:00");
    jest.useRealTimers();
  });

  it("apresenta o timer ao vivo e a exclusão em lote como funções", async () => {
    await render(<LandingScreen />);
    expect(screen.getByRole("header", { name: "Seu timer fora do app" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Limpe vários hábitos de uma vez" })).toBeTruthy();
  });

  it("timer ao vivo: o cartão conta, avança a barra, pausa e recomeça", async () => {
    jest.useFakeTimers();
    await render(<LandingScreen />);
    expect(screen.getByTestId("live-clock").props.children).toBe("10:00");
    const live = within(screen.getByTestId("live-demo"));
    await fireEvent.press(live.getByRole("button", { name: "Começar" }));
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId("live-clock").props.children).toBe("09:00");
    expect(screen.getByTestId("live-bar").props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: "10%" })]),
    );
    await fireEvent.press(live.getByRole("button", { name: "Pausar" }));
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId("live-clock").props.children).toBe("09:00");
    await fireEvent.press(live.getByRole("button", { name: "Recomeçar" }));
    expect(screen.getByTestId("live-clock").props.children).toBe("10:00");
    jest.useRealTimers();
  });

  it("exclusão em lote: selecionar, marcar, confirmar e restaurar", async () => {
    await render(<LandingScreen />);
    await openTab("bulk");
    const bulk = within(screen.getByTestId("bulk-demo"));
    expect(bulk.queryByRole("checkbox", { name: "Selecionar Ler" })).toBeNull();
    await fireEvent.press(bulk.getByRole("button", { name: "Selecionar" }));
    expect(screen.getByTestId("bulk-count").props.children).toBe("0 selecionados");
    expect(bulk.getByRole("button", { name: "Excluir (0)" }).props.accessibilityState).toMatchObject({
      disabled: true,
    });
    await fireEvent.press(bulk.getByRole("checkbox", { name: "Selecionar Ler" }));
    expect(screen.getByTestId("bulk-count").props.children).toBe("1 selecionado");
    await fireEvent.press(bulk.getByRole("button", { name: "Selecionar tudo" }));
    expect(screen.getByTestId("bulk-count").props.children).toBe("4 selecionados");
    expect(bulk.getByRole("button", { name: "Limpar seleção" })).toBeTruthy();
    await fireEvent.press(bulk.getByRole("checkbox", { name: "Selecionar Ler" })); // desmarca
    await fireEvent.press(bulk.getByRole("button", { name: "Excluir (3)" }));
    expect(bulk.getByText("Excluir 3 hábitos?")).toBeTruthy();
    await fireEvent.press(bulk.getByRole("button", { name: "Manter" }));
    expect(bulk.getByRole("button", { name: "Excluir (3)" })).toBeTruthy();
    await fireEvent.press(bulk.getByRole("button", { name: "Excluir (3)" }));
    await fireEvent.press(bulk.getByRole("button", { name: "Excluir" }));
    expect(bulk.queryByText("Beber água")).toBeNull();
    expect(bulk.getByText("Ler")).toBeTruthy(); // o que ficou
    await fireEvent.press(bulk.getByRole("button", { name: "Restaurar exemplos" }));
    expect(bulk.getByText("Beber água")).toBeTruthy();
  });

  it("o botão de idioma alterna pt-BR e en", async () => {
    await render(<LandingScreen />);
    await fireEvent.press(screen.getByLabelText("Mudar idioma para inglês"));
    expect(i18n.locale).toBe("en");
    expect(await screen.findByRole("header", { name: /Simple routine/ })).toBeTruthy();
  });

  it("selos de loja ficam desativados com 'Em breve' enquanto não há URL", async () => {
    await render(<LandingScreen />);
    for (const badge of [...screen.getAllByTestId("badge-app-store"), ...screen.getAllByTestId("badge-play-store")])
      expect(badge.props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getAllByText("Em breve")).toHaveLength(4);
  });

  it("selo com URL abre a loja", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue();
    STORE_LINKS.playStore = "https://play.google.com/store/apps/details?id=com.itbuilder.vezzo";
    await render(<LandingScreen />);
    const [badge] = screen.getAllByTestId("badge-play-store");
    expect(badge?.props.accessibilityState).toMatchObject({ disabled: false });
    await fireEvent.press(badge!);
    expect(open).toHaveBeenCalledWith(STORE_LINKS.playStore);
  });
  it("esconde a seção do vídeo enquanto não há URL", async () => {
    await render(<LandingScreen />);
    expect(screen.queryByTestId("promo-video")).toBeNull();
  });

  it("mostra o vídeo em destaque e abre o do idioma atual (fora da web)", async () => {
    PROMO_VIDEO["pt-BR"] = "https://www.youtube.com/watch?v=J9c1iCFjjko";
    PROMO_VIDEO.en = "https://www.youtube.com/watch?v=KaBbPWZsmaU";
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue();
    await render(<LandingScreen />);
    expect(screen.getByTestId("promo-video")).toBeTruthy();
    expect(screen.getByText("Hoje")).toBeTruthy();
    await fireEvent.press(screen.getByRole("link", { name: "Abrir o vídeo no YouTube" }));
    expect(open).toHaveBeenCalledWith("https://www.youtube.com/watch?v=J9c1iCFjjko");

    await act(async () => {
      i18n.locale = "en";
    });
    await fireEvent.press(screen.getByRole("link", { name: "Open the video on YouTube" }));
    expect(open).toHaveBeenLastCalledWith("https://www.youtube.com/watch?v=KaBbPWZsmaU");
  });
  it("explorador: escolher outra função troca a demo exibida", async () => {
    await render(<LandingScreen />);
    expect(screen.getByTestId("tab-create").props.accessibilityState).toEqual({ selected: true });
    expect(screen.queryByTestId("timer-demo")).toBeNull();
    await openTab("timer");
    expect(screen.getByTestId("tab-timer").props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByTestId("tab-create").props.accessibilityState).toEqual({ selected: false });
    expect(screen.getByTestId("timer-demo")).toBeTruthy();
  });

  it("perguntas frequentes: abre uma resposta por vez", async () => {
    await render(<LandingScreen />);
    expect(screen.getByText(/Você paga uma vez na loja/)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Funciona sem internet?" }));
    expect(screen.getByText(/tudo sincroniza quando a conexão voltar/)).toBeTruthy();
    expect(screen.queryByText(/Você paga uma vez na loja/)).toBeNull();
  });

  it('deixa claro que o app é pago (sem prometer "grátis")', async () => {
    await render(<LandingScreen />);
    expect(screen.getByText("Pague uma vez. Sem anúncios, sem assinatura.")).toBeTruthy();
    expect(screen.queryByText(/grátis/i)).toBeNull();
  });
});
