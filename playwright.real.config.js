import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./scripts/real",
  outputDir: "test-results-real",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:5199",
    channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node scripts/real/smtp-sink.cjs",
      url: "http://127.0.0.1:5126/messages",
      reuseExistingServer: false,
    },
    {
      command: "node scripts/real/start-platform.cjs",
      url: "http://127.0.0.1:5099/health",
      timeout: 60000,
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --port 5199 --strictPort",
      url: "http://127.0.0.1:5199",
      reuseExistingServer: false,
      env: {
        VITE_API_BASE_URL: "http://127.0.0.1:5099/api/v1",
        VITE_USE_FAKE_API: "false",
      },
    },
    {
      command:
        "npm --prefix ../rentbuild-website run dev -- --host 127.0.0.1 --port 5198 --strictPort",
      url: "http://127.0.0.1:5198",
      reuseExistingServer: false,
      env: { VITE_WEBAPP_URL: "http://127.0.0.1:5199" },
    },
  ],
});
