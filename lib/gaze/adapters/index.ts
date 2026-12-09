import { gazeConfig } from "../config";
import type { GazeProvider } from "../types";
import { createGazectlProvider } from "./gazectl";
import { createSimulatedProvider } from "./simulated";

/** Builds the provider selected by NEXT_PUBLIC_GAZE_PROVIDER. */
export function createGazeProvider(): GazeProvider {
  if (gazeConfig.provider === "sim") {
    return createSimulatedProvider({ handshakeMs: gazeConfig.handshakeMs });
  }
  return createGazectlProvider({ url: gazeConfig.serviceUrl, handshakeMs: gazeConfig.handshakeMs });
}

/** Static facts about the configured provider, usable before connecting (UI text). */
export const providerInfo: { label: string; usesWebcam: boolean } =
  gazeConfig.provider === "sim"
    ? { label: "simulated gaze", usesWebcam: false }
    : { label: "gazectl", usesWebcam: true };
