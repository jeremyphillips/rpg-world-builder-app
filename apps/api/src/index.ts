import { createServer } from 'node:http'

import { createApp } from './app'
import { loadEnv } from './env'
import { connectDb, disconnectDb } from './lib/db'
import { attachRealtimeServer } from './realtime'
import { closeSocketIoAdapter } from './realtime/redis-adapter'

/** `tsx watch` stays alive after the child exits; stop the dev watcher on fatal startup errors. */
function exitFatally(code: number): never {
  const lifecycleScript = process.env.npm_lifecycle_script
  const isTsxWatchDev =
    process.env.npm_lifecycle_event === 'dev' &&
    typeof lifecycleScript === 'string' &&
    lifecycleScript.includes('tsx watch')

  if (isTsxWatchDev) {
    const parentPid = process.ppid
    if (parentPid > 1) {
      try {
        process.kill(parentPid, 'SIGTERM')
      } catch {
        // Parent watcher may already be exiting.
      }
    }
  }

  process.exit(code)
}

async function main(): Promise<void> {
  const env = loadEnv()
  await connectDb(env.MONGODB_URI)

  const app = createApp()
  const httpServer = createServer(app)
  await attachRealtimeServer(httpServer)

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[api] port ${env.PORT} is already in use`)
      exitFatally(1)
    }
    console.error('[api] failed to listen:', err)
    exitFatally(1)
  })

  httpServer.listen(env.PORT, () => {
    console.log(`[api] listening on http://127.0.0.1:${env.PORT} (mounted at /api)`)
  })

  const shutdown = (signal: string) => {
    console.log(`[api] ${signal} received, shutting down`)
    httpServer.close(() => {
      void closeSocketIoAdapter()
        .then(() => disconnectDb())
        .finally(() => process.exit(0))
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

main().catch((err) => {
  console.error('[api] failed to start:', err)
  exitFatally(1)
})
