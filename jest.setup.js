jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

// Mock mínimo do Reanimated: os testes cobrem estrutura e acessibilidade, não animação.
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { createAnimatedComponent: (component) => component, View: require("react-native").View },
  Easing: { inOut: (fn) => fn, ease: (t) => t, out: (fn) => fn, cubic: (t) => t },
  ReduceMotion: { System: "system" },
  useSharedValue: (initial) => ({ value: initial }),
  useAnimatedProps: (factory) => factory(),
  useAnimatedStyle: (factory) => factory(),
  withTiming: (value) => value,
  withDelay: (_delay, value) => value,
  withRepeat: (value) => value,
}));

// Teclado: o mock oficial troca os componentes nativos por View/ScrollView.
jest.mock("react-native-keyboard-controller", () => require("react-native-keyboard-controller/jest"));

// O SDK do Sentry é nativo: nos testes o monitoramento fica desligado (sem DSN) e o módulo é um stub.
jest.mock("@sentry/react-native", () => ({ init: jest.fn(), wrap: (c) => c, captureException: jest.fn() }));
