export const LAZY_ROUTE_DEV_FETCH_RETRY_ATTEMPTS = 3
export const LAZY_ROUTE_DEV_FETCH_RETRY_BASE_MS = 50

export function isRecoverableDynamicImportError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const message = error.message.toLowerCase()
  return (
    message.includes('failed to fetch dynamically imported module') ||
    message.includes('importing a module script failed') ||
    message.includes('dynamically imported module')
  )
}

export async function importWithDevFetchRetry<Module>(
  importFn: () => Promise<Module>,
  options?: { dev?: boolean },
): Promise<Module> {
  const dev = options?.dev ?? import.meta.env.DEV
  let lastError: unknown
  for (let attempt = 0; attempt < LAZY_ROUTE_DEV_FETCH_RETRY_ATTEMPTS; attempt += 1) {
    try {
      return await importFn()
    } catch (error) {
      lastError = error
      const mayRetry =
        dev &&
        isRecoverableDynamicImportError(error) &&
        attempt < LAZY_ROUTE_DEV_FETCH_RETRY_ATTEMPTS - 1
      if (!mayRetry) throw error
      await new Promise<void>((resolve) => {
        setTimeout(resolve, LAZY_ROUTE_DEV_FETCH_RETRY_BASE_MS * (attempt + 1))
      })
    }
  }
  throw lastError
}
