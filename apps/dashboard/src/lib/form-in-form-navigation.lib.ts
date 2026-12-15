export function isSearchChangeLimitedToDeclaredParams(
  currentSearch: string,
  nextSearch: string,
  declaredInFormSearchParams: readonly string[],
): boolean {
  if (currentSearch === nextSearch) {
    return true
  }
  if (declaredInFormSearchParams.length === 0) {
    return false
  }

  const declared = new Set(declaredInFormSearchParams)
  const current = new URLSearchParams(currentSearch)
  const next = new URLSearchParams(nextSearch)
  const keys = new Set<string>([...current.keys(), ...next.keys()])

  for (const key of keys) {
    if (current.get(key) === next.get(key)) {
      continue
    }
    if (!declared.has(key)) {
      return false
    }
  }

  return true
}

export function isInFormOnlyNavigation(
  currentLocation: { pathname: string; search: string },
  nextLocation: { pathname: string; search: string },
  declaredInFormSearchParams?: readonly string[],
  formIdentity?: string,
  nextFormIdentity?: string,
): boolean {
  if (currentLocation.pathname !== nextLocation.pathname) {
    return false
  }
  if (
    formIdentity !== undefined &&
    nextFormIdentity !== undefined &&
    formIdentity !== nextFormIdentity
  ) {
    return false
  }
  if (!declaredInFormSearchParams?.length) {
    return false
  }
  return isSearchChangeLimitedToDeclaredParams(
    currentLocation.search,
    nextLocation.search,
    declaredInFormSearchParams,
  )
}
