import { createContext, type ReactNode } from 'react'

export type ContentDetailCustomizationContextValue = {
  leadingActions: ReactNode
}

export const ContentDetailCustomizationContext =
  createContext<ContentDetailCustomizationContextValue>({
    leadingActions: null,
  })
