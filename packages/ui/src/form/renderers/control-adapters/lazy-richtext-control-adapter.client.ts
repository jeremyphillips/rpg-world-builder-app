'use client'

import type { RichTextControlAdapterProps } from './richtext-control-adapter.client'
import { lazyFieldComponent } from '../lazy-field.client'

/** Lazy chunk for rich-text control adapters (OD and other suspense boundaries). */
export const LazyRichTextControlAdapter = lazyFieldComponent<RichTextControlAdapterProps>(
  () => import('./richtext-control-adapter.client'),
  'RichTextControlAdapter',
)
