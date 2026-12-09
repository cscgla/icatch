"use client";

import { SettingsApp } from "../settings/settings-screen";

/** The settings screen as a still preview: there is nowhere to exit to. */
export default function SettingsPreview() {
  return <SettingsApp onExit={() => {}} />;
}
