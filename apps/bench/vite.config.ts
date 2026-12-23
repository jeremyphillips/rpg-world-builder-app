import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

import { parseDevPort } from '../../tools/dev/parse-dev-port.mjs'

const benchPort = parseDevPort(process.env.BENCH_PORT, 5174)

// Served under `/bench/` behind the single-origin dev proxy alongside the public
// app (`/`), dashboard (`/app`), and API (`/api`). The base also feeds the React
// Router basename so client routes resolve under `/bench`.
export default defineConfig({
  base: '/bench/',
  // Tailwind emits CSS source maps only when this is on. It defaults to false.
  css: { devSourcemap: true },
  plugins: [react(), tailwindcss()],
  server: {
    port: benchPort,
    strictPort: true,
    host: '127.0.0.1',
  },
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
})
