import { defineConfig } from "@playwright/test";
import real from "./playwright.real.config.js";
export default defineConfig({
  ...real,
  testDir: "./scripts/external",
  outputDir: "test-results-external",
  timeout: 90000,
  webServer: [
    {
      command: "node scripts/real/external-providers.cjs",
      url: "http://127.0.0.1:5127/test/sessions",
      reuseExistingServer: false,
    },
    ...real.webServer.map((server) =>
      server.command === "node scripts/real/start-platform.cjs"
        ? { ...server, env: { TEST_EXTERNAL_FEATURES: "true" } }
        : server,
    ),
  ],
});
