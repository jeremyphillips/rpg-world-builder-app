'use client'

import * as React from 'react'

import { joinInlineMetadata } from '@rpg/contracts/primitives'

import { Eyebrow } from '../typography/eyebrow'
import { InlineMetadata } from '../typography/inline-metadata'
import {
  listGroupHeadingVariants,
  type ListGroupHeadingVariantProps,
} from './list-group-heading.variants'

export interface ListGroupHeadingProps extends ListGroupHeadingVariantProps {
  /** Host-owned id for `aria-labelledby` / section labelling. */
  id?: string
  label: React.ReactNode
  /** Optional match count or total shown beside the label (`Label · 14`). */
  count?: number
  /** Visual heading element only — hosts own listbox group vs section semantics. */
  as?: 'div' | 'h2' | 'h3' | 'h4'
}

/**
 * Band heading for grouped interactive lists (popover menus, search previews, panel sections).
 * Distinct from row-level {@link IdentityRow} classification. Consumers audited 2026-03:
 * Every band has top and bottom borders; pass `first` on the first band in a panel (and use
 * `familyBack` for the drill-down header) so the top edge does not double the toolbar border.
 * ButtonDropdown browse groups (label only), family drill-down back band (`familyBack` variant),
 * global search preview (label + count + first/follows) — all
 * standardize on this contract; no alternate section-band structure required.
 */
export function ListGroupHeading({
  id,
  label,
  count,
  as: Component = 'div',
  first,
  follows,
}: ListGroupHeadingProps) {
  const accessibleName =
    count != null && typeof label === 'string' ? joinInlineMetadata([label, count]) : undefined

  return (
    <Component
      id={id}
      aria-label={accessibleName}
      className={listGroupHeadingVariants({ first, follows })}
    >
      <Eyebrow size="xs" as="span" className="ui-list-group-heading__eyebrow">
        {count != null ? (
          <InlineMetadata role="supporting" density="compact">
            <InlineMetadata.Item>
              <span className="ui-list-group-heading__label">{label}</span>
            </InlineMetadata.Item>
            <InlineMetadata.Item>
              <span className="ui-list-group-heading__count">{count}</span>
            </InlineMetadata.Item>
          </InlineMetadata>
        ) : (
          <span className="ui-list-group-heading__label">{label}</span>
        )}
      </Eyebrow>
    </Component>
  )
}
