import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react'

import { INLINE_METADATA_SEPARATOR } from '@rpg/contracts/primitives'

import { cn } from '../../lib/utils'

import {
  inlineMetadataItemVariants,
  inlineMetadataRootVariants,
  inlineMetadataSeparatorVariants,
  type InlineMetadataAlign,
  type InlineMetadataDensity,
  type InlineMetadataRole,
} from './inline-metadata.variants'

export type {
  InlineMetadataAlign,
  InlineMetadataDensity,
  InlineMetadataRole,
} from './inline-metadata.variants'

export type InlineMetadataItemProps = {
  truncate?: boolean
  className?: string
  children: ReactNode
}

type InlineMetadataChild =
  | ReactElement<InlineMetadataItemProps, typeof InlineMetadataItem>
  | readonly ReactElement<InlineMetadataItemProps, typeof InlineMetadataItem>[]
  | boolean
  | null
  | undefined

export type InlineMetadataProps = {
  role: InlineMetadataRole
  density: InlineMetadataDensity
  wrap?: boolean
  /** Cross-axis alignment for nowrap flex rows. Default `baseline` (text). Use `center` for icon + label. */
  align?: InlineMetadataAlign
  className?: string
  /** Separator type size. Omitted separators inherit from the item that contains them. */
  separatorSize?: 'xs'
  children: InlineMetadataChild | readonly InlineMetadataChild[]
}

function forEachInlineMetadataItem(
  children: ReactNode,
  visit: (item: ReactElement<InlineMetadataItemProps, typeof InlineMetadataItem>) => void,
): void {
  for (const child of Children.toArray(children)) {
    if (!isValidElement(child)) continue
    if (child.type === InlineMetadataItem) {
      visit(child as ReactElement<InlineMetadataItemProps, typeof InlineMetadataItem>)
      continue
    }
    if (child.type === Fragment) {
      forEachInlineMetadataItem((child.props as { children?: ReactNode }).children, visit)
    }
  }
}

function assertInlineMetadataChildren(children: ReactNode): void {
  if (process.env.NODE_ENV !== 'development') return

  for (const child of Children.toArray(children)) {
    if (!isValidElement(child)) {
      if (typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint') {
        console.error(
          'InlineMetadata only accepts InlineMetadata.Item elements as children (plus null, false, or undefined).',
          child,
        )
      }
      continue
    }
    if (child.type === InlineMetadataItem) continue
    if (child.type === Fragment) {
      assertInlineMetadataChildren((child.props as { children?: ReactNode }).children)
      continue
    }
    console.error(
      'InlineMetadata only accepts InlineMetadata.Item elements as children (plus null, false, or undefined).',
      child,
    )
  }
}

function InlineMetadataSeparator({
  density,
  wrap,
  size,
}: {
  density: InlineMetadataDensity
  wrap: boolean
  size?: 'xs'
}) {
  const className = inlineMetadataSeparatorVariants({ density, wrap, size })

  if (wrap) {
    // Inline flow: one spacing mechanism — nbsp glue around the glyph (no px/mx).
    return (
      <span aria-hidden="true" data-inline-metadata-separator className={className}>
        {'\u00A0'}
        {INLINE_METADATA_SEPARATOR}{' '}
      </span>
    )
  }

  // Nowrap flex: glyph-only text; density owns horizontal margin; box centers the glyph.
  return (
    <span aria-hidden="true" data-inline-metadata-separator className={className}>
      {INLINE_METADATA_SEPARATOR}
    </span>
  )
}

function collectInlineMetadataItems(children: ReactNode): ReactElement<InlineMetadataItemProps>[] {
  const items: ReactElement<InlineMetadataItemProps>[] = []
  forEachInlineMetadataItem(children, (item) => {
    items.push(item)
  })
  return items
}

function InlineMetadataRoot({
  role,
  density,
  wrap: wrapProp,
  align = 'baseline',
  className,
  separatorSize,
  children,
}: InlineMetadataProps) {
  const wrap = wrapProp ?? role === 'supporting'

  assertInlineMetadataChildren(children)

  const items = collectInlineMetadataItems(children)
  if (items.length === 0) {
    return null
  }

  return (
    <span className={cn(inlineMetadataRootVariants({ wrap, align }), className)}>
      {items.map((item, index) => {
        const { truncate = false, className: itemClassName, children: itemChildren } = item.props

        return (
          <span
            key={item.key ?? index}
            className={cn(
              inlineMetadataItemVariants({ role, wrap, truncate, align }),
              itemClassName,
            )}
          >
            {index > 0 ? (
              <InlineMetadataSeparator density={density} wrap={wrap} size={separatorSize} />
            ) : null}
            {itemChildren}
          </span>
        )
      })}
    </span>
  )
}

export function InlineMetadataItem(_props: InlineMetadataItemProps) {
  if (process.env.NODE_ENV === 'development') {
    throw new Error('InlineMetadata.Item must be rendered as a child of InlineMetadata.')
  }
  return null
}

export const InlineMetadata = Object.assign(InlineMetadataRoot, {
  Item: InlineMetadataItem,
})
