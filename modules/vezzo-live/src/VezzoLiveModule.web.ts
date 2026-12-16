import type { LiveModel } from "./VezzoLive.types";

// Sem equivalente na web: tudo é no-op.
export default {
  canPostPromoted: (): boolean => false,
  show: (_model: LiveModel): void => undefined,
  end: (): void => undefined,
};
