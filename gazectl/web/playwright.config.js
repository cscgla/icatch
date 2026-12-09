import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  timeout: 60000,
  use: {
    baseURL: "http://localhost:4173",
    permissions: ["camera"],
    launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
  },
  webServer: { command: "npx vite preview demo --outDir ../dist-demo --port 4173 --strictPort", url: "http://localhost:4173", reuseExistingServer: true },
});
