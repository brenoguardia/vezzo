import { Platform } from "react-native";
import type { LiveModel } from "./src/VezzoLive.types";

export type { LiveModel } from "./src/VezzoLive.types";

// Só Android tem módulo nativo; iOS e web são no-op.
const native =
  Platform.OS === "android"
    ? (require("./src/VezzoLiveModule") as typeof import("./src/VezzoLiveModule")).default
    : null;

export const canPostPromoted = (): boolean => native?.canPostPromoted() ?? false;
export const showLive = (model: LiveModel): void => native?.show(model);
export const endLive = (): void => native?.end();
