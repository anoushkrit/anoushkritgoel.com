import { defineConfig, devices } from "@playwright/test";

// BASE_URL points the checks at a running site (OpenNext preview or the live domain).
// Without it, the last `pnpm build` is served with `next start`.
const PORT = 3917;
const external = process.env.BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: true,
  retries: external ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL: external ?? `http://localhost:${PORT}`, screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: external
    ? undefined
    : { command: `pnpm start -p ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: false },
});
