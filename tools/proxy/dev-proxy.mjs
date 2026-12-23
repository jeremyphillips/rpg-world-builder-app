// fallow-ignore-file complexity
// Single-origin dev reverse proxy.
//
// Routes one local URL to the four dev servers so the browser only ever talks
// to one origin (no CORS, host-only cookies, same-origin redirects):
//   /api   -> Express API
//   /app   -> Vite dashboard
//   /bench -> Vite Dev Bench app
//   /      -> Next.js public app
//
// Override any target or the listen port via env vars.

import http from 'node:http'
import httpProxy from 'http-proxy'

import { parseDevPort } from '../dev/parse-dev-port.mjs'

const PROXY_PORT = parseDevPort(process.env.PROXY_PORT, 8080)

const apiPort = parseDevPort(process.env.PORT, 5001)
const publicPort = parseDevPort(process.env.PUBLIC_PORT, 3000)
const dashboardPort = parseDevPort(process.env.DASHBOARD_PORT, 5173)
const benchPort = parseDevPort(process.env.BENCH_PORT, 5174)

// Upstreams use 127.0.0.1 to match Vite `host: '127.0.0.1'` (not IPv6-only `::1`).
const TARGETS = {
  api: process.env.API_URL ?? `http://127.0.0.1:${apiPort}`,
  dashboard: process.env.DASHBOARD_URL ?? `http://127.0.0.1:${dashboardPort}`,
  bench: process.env.BENCH_URL ?? `http://127.0.0.1:${benchPort}`,
  public: process.env.PUBLIC_URL ?? `http://127.0.0.1:${publicPort}`,
}

const LOG_REQUESTS = ['1', 'true', 'yes'].includes(
  String(process.env.DEV_PROXY_REQUEST_LOG ?? '').toLowerCase(),
)

const proxy = httpProxy.createProxyServer({
  changeOrigin: true,
  ws: true,
  xfwd: true,
})

function logUpstreamError(err, context) {
  console.warn(`[dev-proxy] ${context}: ${err.message}`)
}

proxy.on('error', (err, _req, res) => {
  if (res && 'writeHead' in res && !res.headersSent) {
    res.writeHead(502, { 'content-type': 'text/plain' })
    res.end(`[dev-proxy] upstream error: ${err.message}`)
    return
  }
  if (res && 'destroy' in res) {
    if ('writable' in res && res.writable) {
      res.on('error', () => {})
    }
    res.destroy()
    return
  }
  logUpstreamError(err, 'upstream')
})

function resolveTarget(url = '/') {
  if (url === '/api' || url.startsWith('/api/')) return TARGETS.api
  if (url === '/bench' || url.startsWith('/bench/')) return TARGETS.bench
  if (url === '/app' || url.startsWith('/app/')) return TARGETS.dashboard
  return TARGETS.public
}

const server = http.createServer((req, res) => {
  // The dashboard is served under a `/app/` base; redirect the bare `/app`
  // to `/app/` so it doesn't hit Vite's base-mismatch hint page.
  if (req.url === '/app') {
    res.writeHead(302, { location: '/app/' })
    res.end()
    return
  }
  if (req.url === '/bench') {
    res.writeHead(302, { location: '/bench/' })
    res.end()
    return
  }
  const target = resolveTarget(req.url)
  if (LOG_REQUESTS) {
    const started = Date.now()
    res.on('finish', () => {
      const durationMs = Date.now() - started
      const method = req.method ?? 'GET'
      const path = req.url ?? '/'
      console.log(`[dev-proxy] ${method} ${path} -> ${target} ${res.statusCode} ${durationMs}ms`)
    })
  }
  proxy.web(req, res, { target })
})

server.on('upgrade', (req, socket, head) => {
  // Vite HMR reconnects as soon as :8080 is up; if the dashboard is still
  // booting, http-proxy can emit an unhandled socket `error` and exit the process.
  socket.on('error', () => {
    socket.destroy()
  })

  proxy.ws(req, socket, head, { target: resolveTarget(req.url) }, (err) => {
    if (!err) return
    logUpstreamError(err, `ws ${req.url ?? ''}`.trim())
    if (!socket.destroyed) {
      socket.destroy()
    }
  })
})

server.listen(PROXY_PORT, () => {
  console.log(`[dev-proxy] listening on http://localhost:${PROXY_PORT}`)
  console.log(`[dev-proxy]   /     -> ${TARGETS.public}    (Next public app)`)
  console.log(`[dev-proxy]   /app  -> ${TARGETS.dashboard} (Vite dashboard)`)
  console.log(`[dev-proxy]   /bench -> ${TARGETS.bench} (Vite bench app)`)
  console.log(`[dev-proxy]   /api  -> ${TARGETS.api}    (Express API)`)
})
