/**
 * Browser probe for the form composition gallery (`Internal/Forms/Composition/Gallery`).
 *
 * Anchors resolve from rendered text, labels, and fieldset names — never from implementation
 * class names — so the same checks hold across heading and participation refactors.
 * Expected values come from `form-composition-geometry.expected.ts`, not from variants.
 */

const DEFAULT_TOLERANCE_PX = 1

export const FORM_COMPOSITION_FIXTURE_ATTR = 'data-gallery-fixture'
export const FORM_COMPOSITION_CHECKS_ATTR = 'data-gallery-checks'
export const FORM_COMPOSITION_STATUS_ATTR = 'data-gallery-status'

export type GalleryAnchor =
  /** Deepest visible element whose normalized text equals `text`. */
  | { text: string; occurrence?: number }
  /** Control region (or first control) of the field whose visible name is `control`. */
  | { control: string }
  /** Heading/label region (`[data-field-label-region]`) of the field whose visible name is `labelRegion`. */
  | { labelRegion: string }
  /** Name cluster (`.ui-field-label__cluster`) for the field whose visible name is `labelCluster`. */
  | { labelCluster: string }
  /** Heading box (`[data-field-heading-row]`) for the group whose visible name is `headingRow`. */
  | { headingRow: string }
  /** Union of field roots, rows, and array items inside the fieldset whose visible name is `body`. */
  | { body: string }
  /** The fixture box. */
  | { fixture: true }
  | { selector: string }

type AnchorEdge = { from: GalleryAnchor; to: GalleryAnchor }

export type GalleryCheck =
  /** `to.top − from.bottom` equals `px`. */
  | { kind: 'gap'; id: string; from: GalleryAnchor; to: GalleryAnchor; px: number }
  /** Boxes do not intersect. */
  | { kind: 'disjoint'; id: string; a: GalleryAnchor; b: GalleryAnchor }
  /** Vertical extents overlap (same line). */
  | { kind: 'sameLine'; id: string; a: GalleryAnchor; b: GalleryAnchor }
  /** `target` width is at least `container` content width. */
  | { kind: 'spansWidth'; id: string; target: GalleryAnchor; container: GalleryAnchor }
  /** Text wraps to at most `lines` line boxes. */
  | { kind: 'maxLines'; id: string; target: GalleryAnchor; lines: number }
  | { kind: 'minHeight'; id: string; target: GalleryAnchor; px: number }
  /** Left offset and width (relative to fixture) match the same anchor in `twin`. */
  | { kind: 'twin'; id: string; target: GalleryAnchor; twin: string }
  /** The field's control region holds a visible interactive control, or does not exist. */
  | { kind: 'noEmptyBand'; id: string; field: string }
  /** No element matching `selector` exists in the fixture. */
  | { kind: 'absent'; id: string; selector: string }
  | { kind: 'noOverflow'; id: string }
  /** Two vertical edges measure the same distance. */
  | { kind: 'parity'; id: string; a: AnchorEdge; b: AnchorEdge }

export type GalleryCheckResult = {
  fixture: string
  check: string
  kind: GalleryCheck['kind']
  pass: boolean
  detail: string
}

export type FormCompositionGeometryReport = {
  fixtures: number
  checks: number
  failures: number
  results: GalleryCheckResult[]
}

declare global {
  interface Window {
    __formCompositionGeometry?: FormCompositionGeometryReport
  }
}

function normalize(text: string | null | undefined): string {
  return (text ?? '').replace(/\s+/g, ' ').trim()
}

/** Border box, or the contents' line boxes for `display: contents` elements. */
function elementRect(el: Element): DOMRect {
  if (getComputedStyle(el).display !== 'contents') return el.getBoundingClientRect()
  const range = document.createRange()
  range.selectNodeContents(el)
  return range.getBoundingClientRect()
}

function isVisibleBox(el: Element): boolean {
  const rect = elementRect(el)
  if (rect.width <= 1 || rect.height <= 1) return false
  const style = getComputedStyle(el)
  return style.visibility !== 'hidden' && style.display !== 'none'
}

/** Text from direct child text nodes — a name's own text excludes required markers and info. */
function ownText(el: Element): string {
  return normalize(
    [...el.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent)
      .join(' '),
  )
}

function textMatches(root: Element, text: string): Element[] {
  const target = normalize(text)
  const matches = [...root.querySelectorAll('*')].filter(
    (el) => ownText(el) === target || normalize(el.textContent) === target,
  )
  return matches.filter((el) => !matches.some((other) => other !== el && el.contains(other)))
}

/** Inline text measures its content area; lift to the wrapper that owns the line box. */
function lineBoxOwner(el: Element): Element {
  let current = el
  while (
    getComputedStyle(current).display === 'inline' &&
    current.parentElement &&
    normalize(current.parentElement.textContent) === normalize(current.textContent)
  ) {
    current = current.parentElement
  }
  return current
}

function findTextElement(root: Element, text: string, occurrence = 0): Element | null {
  const match = textMatches(root, text).filter(isVisibleBox)[occurrence]
  return match ? lineBoxOwner(match) : null
}

const CONTROL_SELECTOR =
  'input:not([type="hidden"]), select, textarea, button, [role="combobox"], [role="checkbox"], [role="switch"], [role="radio"]'

function visibleControls(root: Element): Element[] {
  return [...root.querySelectorAll(CONTROL_SELECTOR)].filter(isVisibleBox)
}

function fieldContainer(nameEl: Element): Element | null {
  return nameEl.closest('[data-field-anatomy]') ?? nameEl.closest('fieldset')
}

function resolveControl(root: Element, label: string): Element | null {
  const nameEl = findTextElement(root, label)
  if (!nameEl) return null
  const container = fieldContainer(nameEl)
  if (!container) return null
  const region = container.querySelector('[data-field-control-region]')
  if (region && isVisibleBox(region)) return region
  return visibleControls(container).find((el) => !el.contains(nameEl)) ?? null
}

function resolveLabelRegion(root: Element, label: string): Element | null {
  const nameEl = findTextElement(root, label)
  if (!nameEl) return null
  const container = fieldContainer(nameEl)
  if (!container) return null
  const region = container.querySelector('[data-field-label-region]')
  if (!region || !isVisibleBox(region)) return null
  return region
}

const LABEL_CLUSTER_SELECTOR = '.ui-field-label__cluster'

function resolveLabelCluster(root: Element, label: string): Element | null {
  const nameEl = findTextElement(root, label)
  if (!nameEl) return null
  const container = fieldContainer(nameEl)
  const fromContainer = container?.querySelector(LABEL_CLUSTER_SELECTOR)
  if (fromContainer && isVisibleBox(fromContainer)) return fromContainer
  const fromName = nameEl.closest(LABEL_CLUSTER_SELECTOR)
  if (fromName && isVisibleBox(fromName)) return fromName
  return null
}

const HEADING_ROW_SELECTOR = '[data-field-heading-row]'

function resolveHeadingRow(root: Element, label: string): Element | null {
  const nameEl = findTextElement(root, label)
  if (!nameEl) return null
  const fromName = nameEl.closest(HEADING_ROW_SELECTOR)
  if (fromName && isVisibleBox(fromName)) return fromName
  const fieldset = nameEl.closest('fieldset')
  const fromFieldset = fieldset?.querySelector(HEADING_ROW_SELECTOR)
  if (fromFieldset && isVisibleBox(fromFieldset)) return fromFieldset
  return null
}

type Box = {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
}

function toBox(rect: DOMRect): Box {
  return {
    left: rect.left,
    right: rect.right,
    top: rect.top,
    bottom: rect.bottom,
    width: rect.width,
    height: rect.height,
  }
}

function unionBox(boxes: Box[]): Box | null {
  if (boxes.length === 0) return null
  const left = Math.min(...boxes.map((b) => b.left))
  const right = Math.max(...boxes.map((b) => b.right))
  const top = Math.min(...boxes.map((b) => b.top))
  const bottom = Math.max(...boxes.map((b) => b.bottom))
  return { left, right, top, bottom, width: right - left, height: bottom - top }
}

function resolveBody(root: Element, label: string): Box | null {
  const nameEl = findTextElement(root, label)
  const fieldset = nameEl?.closest('fieldset')
  if (!nameEl || !fieldset) return null
  const candidates = [
    ...fieldset.querySelectorAll('[data-field-width], [data-field-row], [data-array-item-prefix]'),
  ].filter(
    (el) =>
      el !== fieldset &&
      !el.contains(nameEl) &&
      getComputedStyle(el).display !== 'none' &&
      elementRect(el).height > 1,
  )
  const topLevel = candidates.filter(
    (el) => !candidates.some((other) => other !== el && other.contains(el)),
  )
  return unionBox(topLevel.map((el) => toBox(elementRect(el))))
}

function resolveElement(root: Element, anchor: GalleryAnchor): Element | null {
  if ('text' in anchor) return findTextElement(root, anchor.text, anchor.occurrence)
  if ('control' in anchor) return resolveControl(root, anchor.control)
  if ('labelRegion' in anchor) return resolveLabelRegion(root, anchor.labelRegion)
  if ('labelCluster' in anchor) return resolveLabelCluster(root, anchor.labelCluster)
  if ('headingRow' in anchor) return resolveHeadingRow(root, anchor.headingRow)
  if ('selector' in anchor) return root.querySelector(anchor.selector)
  if ('fixture' in anchor) return root
  return null
}

function resolveBox(root: Element, anchor: GalleryAnchor): Box | null {
  if ('body' in anchor) return resolveBody(root, anchor.body)
  const el = resolveElement(root, anchor)
  return el ? toBox(elementRect(el)) : null
}

function describe(anchor: GalleryAnchor): string {
  return JSON.stringify(anchor)
}

function lineCount(el: Element): number {
  const range = document.createRange()
  range.selectNodeContents(el)
  const tops = new Set(
    [...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)),
  )
  return tops.size
}

function px(value: number): string {
  return `${value.toFixed(1)}px`
}

type Evaluation = { pass: boolean; detail: string }

function missing(root: Element, anchor: GalleryAnchor): Evaluation {
  const hidden = 'text' in anchor ? textMatches(root, anchor.text)[0] : undefined
  if (hidden) {
    const rect = elementRect(hidden)
    return {
      pass: false,
      detail: `anchor present but not visible (${px(rect.width)} × ${px(rect.height)}): ${describe(anchor)}`,
    }
  }
  return { pass: false, detail: `anchor not found: ${describe(anchor)}` }
}

function evaluateGap(root: Element, check: Extract<GalleryCheck, { kind: 'gap' }>): Evaluation {
  const from = resolveBox(root, check.from)
  const to = resolveBox(root, check.to)
  if (!from) return missing(root, check.from)
  if (!to) return missing(root, check.to)
  const gap = to.top - from.bottom
  return {
    pass: Math.abs(gap - check.px) <= DEFAULT_TOLERANCE_PX,
    detail: `gap ${px(gap)}, expected ${px(check.px)}`,
  }
}

function evaluatePair(
  root: Element,
  a: GalleryAnchor,
  b: GalleryAnchor,
  test: (a: Box, b: Box) => Evaluation,
): Evaluation {
  const boxA = resolveBox(root, a)
  const boxB = resolveBox(root, b)
  if (!boxA) return missing(root, a)
  if (!boxB) return missing(root, b)
  return test(boxA, boxB)
}

function intersects(a: Box, b: Box): boolean {
  const x = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  return x > DEFAULT_TOLERANCE_PX && y > DEFAULT_TOLERANCE_PX
}

function fieldsetContentOrigin(fieldset: Element): { left: number; width: number } {
  const rect = fieldset.getBoundingClientRect()
  const style = getComputedStyle(fieldset)
  const padLeft = Number.parseFloat(style.paddingLeft) || 0
  const padRight = Number.parseFloat(style.paddingRight) || 0
  const borderLeft = Number.parseFloat(style.borderLeftWidth) || 0
  const borderRight = Number.parseFloat(style.borderRightWidth) || 0
  return {
    left: rect.left + borderLeft + padLeft,
    width: rect.width - borderLeft - borderRight - padLeft - padRight,
  }
}

function resolveTwinFieldset(root: Element, target: GalleryAnchor): Element | null {
  const nameEl = 'text' in target ? findTextElement(root, target.text, target.occurrence) : null
  return nameEl?.closest('fieldset') ?? root.querySelector('fieldset')
}

function evaluateTwin(root: Element, check: Extract<GalleryCheck, { kind: 'twin' }>): Evaluation {
  const twinRoot = root.ownerDocument.querySelector(
    `[${FORM_COMPOSITION_FIXTURE_ATTR}="${check.twin}"]`,
  )
  if (!twinRoot) return { pass: false, detail: `twin fixture not found: ${check.twin}` }
  const own = resolveBox(root, check.target)
  const twin = resolveBox(twinRoot, check.target)
  if (!own) return missing(root, check.target)
  if (!twin) return { pass: false, detail: `anchor not found in twin: ${describe(check.target)}` }
  const ownFieldset = resolveTwinFieldset(root, check.target)
  const twinFieldset = resolveTwinFieldset(twinRoot, check.target)
  const ownOrigin = ownFieldset
    ? fieldsetContentOrigin(ownFieldset).left
    : root.getBoundingClientRect().left
  const twinOrigin = twinFieldset
    ? fieldsetContentOrigin(twinFieldset).left
    : twinRoot.getBoundingClientRect().left
  const ownContentWidth = ownFieldset?.clientWidth ?? root.clientWidth
  const twinContentWidth = twinFieldset?.clientWidth ?? twinRoot.clientWidth
  const ownLeft = own.left - ownOrigin
  const twinLeft = twin.left - twinOrigin
  const pass =
    Math.abs(ownLeft - twinLeft) <= DEFAULT_TOLERANCE_PX &&
    Math.abs(own.width - twin.width) <= DEFAULT_TOLERANCE_PX &&
    Math.abs(own.width - ownContentWidth) <= DEFAULT_TOLERANCE_PX + 2 &&
    Math.abs(twin.width - twinContentWidth) <= DEFAULT_TOLERANCE_PX + 2
  return {
    pass,
    detail: `left ${px(ownLeft)} vs twin ${px(twinLeft)}; width ${px(own.width)} vs twin ${px(twin.width)}`,
  }
}

function evaluateNoEmptyBand(root: Element, field: string): Evaluation {
  const nameEl = findTextElement(root, field)
  if (!nameEl) return missing(root, { text: field })
  const container = fieldContainer(nameEl)
  const region = container?.querySelector('[data-field-control-region]')
  if (!region || !isVisibleBox(region)) return { pass: true, detail: 'no visible control region' }
  const height = region.getBoundingClientRect().height
  const hasControl = visibleControls(region).length > 0 || normalize(region.textContent) !== ''
  return {
    pass: hasControl,
    detail: hasControl
      ? `control region ${px(height)} holds content`
      : `empty control region ${px(height)} tall`,
  }
}

function evaluateParity(
  root: Element,
  check: Extract<GalleryCheck, { kind: 'parity' }>,
): Evaluation {
  const edges = [check.a, check.b].map((edge) => ({
    from: resolveBox(root, edge.from),
    to: resolveBox(root, edge.to),
    edge,
  }))
  for (const { from, to, edge } of edges) {
    if (!from) return missing(root, edge.from)
    if (!to) return missing(root, edge.to)
  }
  const [a, b] = edges.map(({ from, to }) => to!.top - from!.bottom) as [number, number]
  return { pass: Math.abs(a - b) <= DEFAULT_TOLERANCE_PX, detail: `${px(a)} vs ${px(b)}` }
}

function evaluate(root: Element, check: GalleryCheck): Evaluation {
  switch (check.kind) {
    case 'gap':
      return evaluateGap(root, check)
    case 'disjoint':
      return evaluatePair(root, check.a, check.b, (a, b) => ({
        pass: !intersects(a, b),
        detail: intersects(a, b) ? 'boxes intersect' : 'boxes disjoint',
      }))
    case 'sameLine':
      return evaluatePair(root, check.a, check.b, (a, b) => {
        const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        return { pass: overlap > 0, detail: `vertical overlap ${px(overlap)}` }
      })
    case 'spansWidth':
      return evaluatePair(root, check.target, check.container, (target, container) => ({
        pass: target.width >= container.width - DEFAULT_TOLERANCE_PX * 2,
        detail: `width ${px(target.width)} of ${px(container.width)}`,
      }))
    case 'maxLines': {
      const el = resolveElement(root, check.target)
      if (!el) return missing(root, check.target)
      const lines = lineCount(el)
      return { pass: lines <= check.lines, detail: `${lines} lines, max ${check.lines}` }
    }
    case 'minHeight': {
      const box = resolveBox(root, check.target)
      if (!box) return missing(root, check.target)
      return {
        pass: box.height >= check.px - DEFAULT_TOLERANCE_PX,
        detail: `height ${px(box.height)}, min ${px(check.px)}`,
      }
    }
    case 'twin':
      return evaluateTwin(root, check)
    case 'noEmptyBand':
      return evaluateNoEmptyBand(root, check.field)
    case 'absent': {
      const count = root.querySelectorAll(check.selector).length
      return { pass: count === 0, detail: `${count} match(es) for ${check.selector}` }
    }
    case 'noOverflow': {
      const overflow = root.scrollWidth - root.clientWidth
      return {
        pass: overflow <= DEFAULT_TOLERANCE_PX,
        detail: `horizontal overflow ${px(overflow)}`,
      }
    }
    case 'parity':
      return evaluateParity(root, check)
  }
}

function readChecks(fixture: Element): GalleryCheck[] {
  const raw = fixture.getAttribute(FORM_COMPOSITION_CHECKS_ATTR)
  return raw ? (JSON.parse(raw) as GalleryCheck[]) : []
}

/**
 * Evaluates every gallery fixture under `canvas`, marks each fixture's status, and publishes
 * the report on `window.__formCompositionGeometry` for the test-runner `postVisit` hook.
 * A story with no fixtures or no checks reports one failure (vacuous-pass guard).
 */
export async function runFormCompositionGeometry(
  canvas: HTMLElement,
): Promise<FormCompositionGeometryReport> {
  await document.fonts.ready
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)))
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)))
  await new Promise((resolve) => setTimeout(resolve, 0))

  const fixtures = [...canvas.querySelectorAll(`[${FORM_COMPOSITION_FIXTURE_ATTR}]`)]
  const results: GalleryCheckResult[] = []

  for (const fixture of fixtures) {
    const fixtureId = fixture.getAttribute(FORM_COMPOSITION_FIXTURE_ATTR) ?? ''
    const fixtureResults = readChecks(fixture).map((check) => ({
      fixture: fixtureId,
      check: check.id,
      kind: check.kind,
      ...evaluate(fixture, check),
    }))
    fixture.setAttribute(
      FORM_COMPOSITION_STATUS_ATTR,
      fixtureResults.every((result) => result.pass) ? 'pass' : 'fail',
    )
    results.push(...fixtureResults)
  }

  if (fixtures.length === 0 || results.length === 0) {
    results.push({
      fixture: '(story)',
      check: 'vacuous-pass-guard',
      kind: 'noOverflow',
      pass: false,
      detail: `${fixtures.length} fixtures, ${results.length} checks`,
    })
  }

  const report: FormCompositionGeometryReport = {
    fixtures: fixtures.length,
    checks: results.length,
    failures: results.filter((result) => !result.pass).length,
    results,
  }
  window.__formCompositionGeometry = report
  return report
}

/** Evaluates one gallery check against a fixture root (for unit guards and negative fixtures). */
export function evaluateGalleryCheck(
  root: Element,
  check: GalleryCheck,
): Evaluation & { kind: GalleryCheck['kind'] } {
  return { ...evaluate(root, check), kind: check.kind }
}
