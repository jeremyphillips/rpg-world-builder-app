import { z } from 'zod'

/**
 * Opaque skill proficiency slug — catalog row ids and homebrew slugs.
 * Content-type envelopes re-export this as `skillSchema`.
 */
export const skillRefSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)

export type SkillRef = z.infer<typeof skillRefSchema>
