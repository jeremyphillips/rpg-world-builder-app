import { useMemo } from 'react'

import type { MasterDetailItemNounTerm } from '../lib/master-detail/master-detail-item-noun'
import type { ContentRowIdentityKey } from './content-row-identity.types'
import {
  resolveContentRowIdentity,
  type ContentRowIdentityEnv,
} from './resolve-content-row-identity'

export function useContentRowIdentity(input: {
  contentKey: ContentRowIdentityKey
  rows: readonly unknown[]
  itemNoun: MasterDetailItemNounTerm
  env: ContentRowIdentityEnv
}) {
  const { contentKey, rows, itemNoun, env } = input
  return useMemo(
    () =>
      rows.map((row, index) =>
        resolveContentRowIdentity({
          contentKey,
          row,
          index,
          rows,
          itemNoun,
          env,
        }),
      ),
    [contentKey, env, itemNoun, rows],
  )
}
