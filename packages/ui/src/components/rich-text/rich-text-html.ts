import { richTextHtmlHasTableEmbeds } from './rich-text-table-embed.lib'

/** Treat visually empty editor HTML as an empty string for form dirty checks. */
export function normalizeRichTextHtml(html: string | undefined): string {
  const trimmed = (html ?? '').trim()
  if (trimmed === '') return ''

  if (richTextHtmlHasTableEmbeds(trimmed)) return trimmed

  const textContent = extractRichTextContent(trimmed)

  return textContent === '' ? '' : trimmed
}

/** Plain-text content for semantic equality (catalog seeds vs Tiptap HTML). */
export function extractRichTextContent(html: string | undefined): string {
  const trimmed = (html ?? '').trim()
  if (trimmed === '') return ''

  return trimmed
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function richTextHtmlEquals(a: string | undefined, b: string | undefined): boolean {
  if (normalizeRichTextHtml(a) === normalizeRichTextHtml(b)) return true
  return extractRichTextContent(a) === extractRichTextContent(b)
}

const BLOCK_HTML_PATTERN = /<(p|h[1-6]|ul|ol|li|div|blockquote|pre|table|br)\b/i

/** Whether a stored string looks like TipTap / rich-text HTML rather than markdown. */
export function looksLikeRichTextHtml(value: string): boolean {
  const trimmed = value.trim()
  if (trimmed === '') return false
  if (/^\s*</.test(trimmed)) return true
  return BLOCK_HTML_PATTERN.test(trimmed)
}

export type PlainTextFromStoredContentOptions = {
  /** Cap plain-text lines. Ellipsis on the last kept line. */
  maxLines?: number
  /** Collapse all whitespace to single spaces (compact previews). */
  collapseWhitespace?: boolean
}

function clampPlainTextExcerpt(text: string, maxLines: number): string {
  const lines = text.split(/\r?\n/)
  if (lines.length <= maxLines) return text
  const kept = lines.slice(0, maxLines)
  kept[maxLines - 1] = `${kept[maxLines - 1] ?? ''}…`
  return kept.join('\n')
}

/**
 * Plain text for non-HTML surfaces from stored form/catalog strings.
 * Strips TipTap HTML when the value looks like rich text; leaves plain strings intact.
 */
export function plainTextFromStoredContent(
  value: string | undefined | null,
  options: PlainTextFromStoredContentOptions = {},
): string {
  const raw = (value ?? '').trim()
  if (raw === '') return ''

  let text = looksLikeRichTextHtml(raw) ? extractRichTextContent(raw) : raw
  if (text === '') return ''

  if (options.collapseWhitespace) {
    text = text.replace(/\s+/g, ' ').trim()
  }

  if (options.maxLines != null && options.maxLines > 0) {
    text = clampPlainTextExcerpt(text, options.maxLines)
  }

  return text
}
