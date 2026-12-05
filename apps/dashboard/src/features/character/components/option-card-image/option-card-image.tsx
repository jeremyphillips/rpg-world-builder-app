import type { ContentDisplayImage } from '@rpg/contracts'

import { ContentMediaImage, type ContentMediaImageFrame } from '@/features/content'

export type OptionCardImageProps = {
  display: ContentDisplayImage
  alt?: string
  frame?: ContentMediaImageFrame
}

/** Builder card artwork — caller resolves the display image. */
export function OptionCardImage({
  display,
  alt = '',
  frame = 'builderCard',
}: OptionCardImageProps) {
  return <ContentMediaImage display={display} alt={alt} frame={frame} />
}
