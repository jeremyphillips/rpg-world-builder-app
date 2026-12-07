'use client'

import { useContext } from 'react'

import { FieldPresenceContext } from './field-presence-context.client'
import type { FieldPresenceFrame } from './field-presence.types'

/** Read by field shells only. Those shells clear the provider for descendants. */
export function useFieldPresenceFrame(): FieldPresenceFrame | undefined {
  return useContext(FieldPresenceContext)
}
