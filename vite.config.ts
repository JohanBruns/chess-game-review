import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // e2e/ runs in Playwright (npm run test:e2e).
  test: { environment: 'node', exclude: [...configDefaults.exclude, 'e2e/**'] },
})