import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against the dev server and the local Supabase stack (`npx supabase start`, then `npm run seed`).
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  reporter: "list",
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } } },
    { name: "mobile-reduced-motion", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 }, contextOptions: { reducedMotion: "reduce" } } },
  ],
  webServer: { command: "npm run dev", url: "http://localhost:3000", reuseExistingServer: true, timeout: 120_000 },
});
