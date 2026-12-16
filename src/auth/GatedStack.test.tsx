import { beforeEach, describe, expect, it } from "@jest/globals";
import { Redirect, Stack } from "expo-router";
import { act, renderRouter, screen, testRouter } from "expo-router/testing-library";
import { useSyncExternalStore } from "react";
import { Text } from "react-native";
import * as AuthLayout from "@/app/(auth)/_layout";
import * as OnboardingLayout from "@/app/(onboarding)/_layout";
import { GatedStack } from "@/auth/GatedStack";
import type { Gate } from "@/auth/guard";

// Regressão: ao trocar o gate direto (Sair, fim do onboarding, excluir conta) a raiz ficava em branco
// até reabrir o app, porque o roteador caía na rota "/" e o Redirect de lá nunca navegava.
// Só o login passava, porque ele atravessa "loading" e o Stack é remontado.

let gate: Gate = "tabs";
const listeners = new Set<() => void>();
const setGate = (next: Gate) => {
  gate = next;
  for (const notify of listeners) notify();
};
const useGate = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => gate,
  );

function Root() {
  return <GatedStack gate={useGate()} backgroundColor="#fff" />;
}

// Entrada "/": mesmo papel de src/app/index.tsx (encaminha para a primeira tela do grupo liberado).
function Entry() {
  const current = useGate();
  if (current === "auth") return <Redirect href="/welcome" />;
  if (current === "onboarding") return <Redirect href="/name" />;
  return <Redirect href="/home" />;
}

const group = () => <Stack screenOptions={{ headerShown: false }} />;
const routes = {
  _layout: Root,
  index: Entry,
  // Layouts reais dos grupos: a tela de entrada de cada um (welcome, name) vem do próprio layout.
  "(auth)/_layout": AuthLayout,
  "(auth)/sign-in": () => <Text>SIGN-IN</Text>,
  "(auth)/sign-up": () => <Text>SIGN-UP</Text>,
  "(auth)/welcome": () => <Text>WELCOME</Text>,
  "(onboarding)/_layout": OnboardingLayout,
  "(onboarding)/activities": () => <Text>ACTIVITIES</Text>,
  "(onboarding)/goals": () => <Text>GOALS</Text>,
  "(onboarding)/name": () => <Text>NAME</Text>,
  "(onboarding)/reminders": () => <Text>REMINDERS</Text>,
  "(tabs)/_layout": group,
  "(tabs)/home": () => <Text>HOME</Text>,
  "(settings)/_layout": group,
  "(settings)/delete-account": () => <Text>DELETE</Text>,
  habit: () => <Text>HABIT</Text>,
  streak: () => <Text>STREAK</Text>,
  "(recovery)/_layout": group,
  "(recovery)/check-email": () => <Text>RECOVERY</Text>,
  "(legal)/_layout": group,
  "(legal)/terms": () => <Text>TERMS</Text>,
};

const SCREEN: Record<Gate, string> = { loading: "", error: "", auth: "WELCOME", onboarding: "NAME", tabs: "HOME" };

async function startAt(initial: Gate) {
  gate = initial;
  await renderRouter(routes, { initialUrl: "/" });
  expect(screen.getByText(SCREEN[initial])).toBeTruthy();
}

async function flipTo(next: Gate) {
  await act(async () => setGate(next));
  expect(screen.getByText(SCREEN[next])).toBeTruthy();
}

beforeEach(() => {
  listeners.clear();
});

describe("GatedStack: troca de gate sem passar por loading", () => {
  it("Sair: abas -> login mostra a boas-vindas", async () => {
    await startAt("tabs");
    await flipTo("auth");
  });

  it("fim do onboarding: onboarding -> abas mostra a Home", async () => {
    await startAt("onboarding");
    await flipTo("tabs");
  });

  it("login direto: login -> abas mostra a Home", async () => {
    await startAt("auth");
    await flipTo("tabs");
  });

  it("login de conta nova: login -> onboarding mostra o nome", async () => {
    await startAt("auth");
    await flipTo("onboarding");
  });

  it("onboarding aberto numa tela interna tem a tela de nome como volta (anchor do layout)", async () => {
    gate = "onboarding";
    await renderRouter(routes, { initialUrl: "/goals" });
    expect(screen.getByText("GOALS")).toBeTruthy();
    expect(testRouter.canGoBack()).toBe(true);
    await testRouter.back("/name");
    expect(screen.getByText("NAME")).toBeTruthy();
  });

  it("login aberto numa tela interna tem a boas-vindas como volta (anchor do layout)", async () => {
    gate = "auth";
    await renderRouter(routes, { initialUrl: "/sign-up" });
    expect(screen.getByText("SIGN-UP")).toBeTruthy();
    expect(testRouter.canGoBack()).toBe(true);
    await testRouter.back("/welcome");
    expect(screen.getByText("WELCOME")).toBeTruthy();
  });
});
