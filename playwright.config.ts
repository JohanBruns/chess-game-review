import { defineConfig, devices } from '@playwright/test'

// Regression tests for the UI (confirmed bugs from /bughunt). Own port, so a running dev server
// is never tested by accident.
const PORT = 5298

export default defineConfig({
  testDir: 'e2e',
  // Every page runs its own Stockfish — more workers slow the analysis down.
  workers: 2,
  timeout: 60_000,
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
  },
})
