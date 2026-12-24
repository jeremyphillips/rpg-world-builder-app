import { describe, expect, it } from 'vitest'

import { auditContentTypes, formatContentTypeAudit } from './audit-cli'

describe('content type audit CLI', () => {
  it('reports classes as complete', () => {
    const [finding] = auditContentTypes('classes')
    expect(finding).toEqual({ key: 'classes', missing: [] })
    expect(formatContentTypeAudit([finding!])).toBe('classes: complete')
  })

  it('flags an unknown key fixture', () => {
    expect(auditContentTypes('not-a-type')).toEqual([
      { key: 'not-a-type', missing: ['unknown ContentTypeKey'] },
    ])
  })
})
