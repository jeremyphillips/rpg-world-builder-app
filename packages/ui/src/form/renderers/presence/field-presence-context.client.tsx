'use client'

import { createContext, type ReactNode } from 'react'

import type { FieldPresenceFrame } from './field-presence.types'

export const FieldPresenceContext = createContext<FieldPresenceFrame | undefined>(undefined)

export function FieldPresenceProvider({
  value,
  children,
}: {
  value: FieldPresenceFrame | undefined
  children: ReactNode
}) {
  return <FieldPresenceContext.Provider value={value}>{children}</FieldPresenceContext.Provider>
}
