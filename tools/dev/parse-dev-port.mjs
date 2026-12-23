/**
 * Parse a positive integer dev port from env, with a stable default.
 * Used by Vite configs and the dev proxy so slot overrides stay aligned.
 */
export function parseDevPort(envValue, defaultPort) {
  if (envValue === undefined || envValue === '') {
    return defaultPort
  }
  const port = Number(envValue)
  if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
    throw new Error(`Invalid dev port ${JSON.stringify(envValue)} (expected 1–65535)`)
  }
  return port
}
