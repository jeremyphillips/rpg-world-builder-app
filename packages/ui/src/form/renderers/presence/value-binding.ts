import { normalizeRichTextHtml } from '../../../components/rich-text/rich-text-html'

/** Kind default stored on that kind's registration. Pure — no JSX. */
export type ValueBinding = {
  isPopulated: (value: unknown) => boolean
  clearValue: unknown
  seedValue: unknown
}

export function textValuePopulated(value: unknown): boolean {
  return Boolean(String(value ?? '').trim())
}

export function richTextValuePopulated(value: unknown): boolean {
  return Boolean(normalizeRichTextHtml(typeof value === 'string' ? value : undefined))
}

export function numberValuePopulated(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return false
  if (typeof value === 'number') return !Number.isNaN(value)
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return !Number.isNaN(parsed)
  }
  return false
}

export function choiceValuePopulated(value: unknown, multiple?: boolean): boolean {
  if (multiple || Array.isArray(value)) {
    return Array.isArray(value) && value.length > 0
  }
  return value != null && value !== ''
}

export function joinedPairValuePopulated(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'string') return value.trim() !== ''
  return false
}

/** Opens while the roll object exists, including partial and flat-only values. */
export function rollValueValuePopulated(value: unknown): boolean {
  return value != null && typeof value === 'object' && !Array.isArray(value)
}

export function valueAtFormPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (current == null || typeof current !== 'object') return undefined
    return (current as Record<string, unknown>)[segment]
  }, source)
}

export const textValueBinding: ValueBinding = {
  isPopulated: textValuePopulated,
  clearValue: '',
  seedValue: '',
}

export const richTextValueBinding: ValueBinding = {
  isPopulated: richTextValuePopulated,
  clearValue: '',
  seedValue: '',
}

export const selectValueBinding: ValueBinding = {
  isPopulated: (value) => choiceValuePopulated(value, false),
  clearValue: '',
  seedValue: '',
}

export const rollValueValueBinding: ValueBinding = {
  isPopulated: rollValueValuePopulated,
  clearValue: undefined,
  seedValue: {},
}

export function booleanValuePopulated(value: unknown): boolean {
  return value === true
}

export const booleanValueBinding: ValueBinding = {
  isPopulated: booleanValuePopulated,
  clearValue: false,
  seedValue: true,
}
