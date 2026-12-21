import { describe, expect, it } from 'vitest'

import {
  extractRichTextContent,
  looksLikeRichTextHtml,
  normalizeRichTextHtml,
  plainTextFromStoredContent,
  richTextHtmlEquals,
} from '../rich-text-html'

describe('normalizeRichTextHtml', () => {
  it('treats empty paragraph markup as empty', () => {
    expect(normalizeRichTextHtml('<p></p>')).toBe('')
    expect(normalizeRichTextHtml('<p><br></p>')).toBe('')
  })

  it('preserves non-empty content', () => {
    expect(normalizeRichTextHtml('<p>Hello</p>')).toBe('<p>Hello</p>')
  })

  it('preserves embed-only markup as content', () => {
    const html = '<div data-rpg-table-id="table-1"></div>'
    expect(normalizeRichTextHtml(html)).toBe(html)
  })
})

describe('extractRichTextContent', () => {
  it('strips paragraph markup from catalog plain-text seeds', () => {
    expect(extractRichTextContent('<p>Jump farther than normal.</p>')).toBe(
      'Jump farther than normal.',
    )
    expect(extractRichTextContent('Jump farther than normal.')).toBe('Jump farther than normal.')
  })
})

describe('richTextHtmlEquals', () => {
  it('considers blank values equivalent', () => {
    expect(richTextHtmlEquals(undefined, '')).toBe(true)
    expect(richTextHtmlEquals('', '<p></p>')).toBe(true)
  })

  it('considers plain text equivalent to single-paragraph HTML', () => {
    expect(
      richTextHtmlEquals('Jump farther than normal.', '<p>Jump farther than normal.</p>'),
    ).toBe(true)
  })
})

describe('looksLikeRichTextHtml', () => {
  it('detects HTML tags', () => {
    expect(looksLikeRichTextHtml('<p>Hello</p>')).toBe(true)
  })

  it('returns false for markdown', () => {
    expect(looksLikeRichTextHtml('## Heading')).toBe(false)
  })
})

describe('plainTextFromStoredContent', () => {
  it('strips TipTap HTML and leaves plain strings', () => {
    expect(plainTextFromStoredContent('<p>Animated bones that serve necromancers.</p>')).toBe(
      'Animated bones that serve necromancers.',
    )
    expect(plainTextFromStoredContent('Plain description')).toBe('Plain description')
  })

  it('collapses whitespace for compact previews', () => {
    expect(
      plainTextFromStoredContent('<p>Line one</p><p>Line two</p>', { collapseWhitespace: true }),
    ).toBe('Line one Line two')
  })
})
