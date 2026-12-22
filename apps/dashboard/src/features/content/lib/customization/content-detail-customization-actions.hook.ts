import { useContext, type ReactNode } from 'react'

import { ContentDetailCustomizationContext } from './content-detail-customization.context'

export function useContentDetailCustomizationActions(): ReactNode {
  return useContext(ContentDetailCustomizationContext).leadingActions
}
