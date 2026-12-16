import { NativeModule, requireNativeModule } from "expo";
import type { LiveModel } from "./VezzoLive.types";

declare class VezzoLiveModule extends NativeModule<Record<string, never>> {
  canPostPromoted(): boolean;
  show(model: LiveModel): void;
  end(): void;
}

export default requireNativeModule<VezzoLiveModule>("VezzoLive");
