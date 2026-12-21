export const FEAT_BENEFIT_SECTION_ID_PREFIX = 'fbs_' as const

type GlobalWithWebCrypto = typeof globalThis & {
  crypto?: {
    randomUUID?: () => string
  }
}

function createDefaultFeatBenefitSectionUuid(): string {
  const cryptoApi = (globalThis as GlobalWithWebCrypto).crypto
  if (typeof cryptoApi?.randomUUID !== 'function') {
    throw new Error('crypto.randomUUID is required to allocate feat benefit section ids.')
  }
  return cryptoApi.randomUUID()
}

export function createFeatBenefitSectionId(
  createId: () => string = createDefaultFeatBenefitSectionUuid,
): string {
  return `${FEAT_BENEFIT_SECTION_ID_PREFIX}${createId()}`
}

/** Defaults for feat form array append — fresh id, blank title until authored. */
export function createFeatBenefitSectionAppendRow(): {
  id: string
  name: string
  description?: undefined
} {
  return {
    id: createFeatBenefitSectionId(),
    name: '',
  }
}
