import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./scripts",
  testMatch: "**/*.spec.js",
  testIgnore: ["**/real/**", "**/external/**"],
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  use: {
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    baseURL: "http://127.0.0.1:5188",
    trace: "retain-on-failure",
    actionTimeout: 10000,
  },
  webServer: [
    {
      command: "node scripts/test-api.cjs",
      url: "http://127.0.0.1:3100/api/v1/users",
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --port 5188 --strictPort",
      url: "http://127.0.0.1:5188",
      env: {
        VITE_API_BASE_URL: "http://127.0.0.1:3100/api/v1",
        VITE_USE_FAKE_API: "true",
      },
      reuseExistingServer: false,
    },
  ],
});
