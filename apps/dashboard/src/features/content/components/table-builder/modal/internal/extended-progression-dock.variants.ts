/** Pinned extended-progression chrome — lives outside the modal scrollport, above the footer. */
export const tableBuilderAuthoringDockBarClasses = 'border-t border-border bg-background py-2'

export const tableBuilderAuthoringDockPanelClasses = 'space-y-1.5'

export const tableBuilderAuthoringDockWellClasses = 'w-full'

export const tableBuilderAuthoringDockTriggerClasses = 'text-style-label'

export const tableBuilderAuthoringDockHeadingClasses = 'mb-1.5 text-base'

export const tableBuilderAuthoringDockHeadingTitleClasses = 'font-semibold text-foreground'

export const tableBuilderAuthoringDockHeadingMetaClasses = 'font-normal text-muted-foreground'

export const tableBuilderAuthoringDockFootnoteTextClasses = 'mb-0 text-style-caption'

export const tableBuilderAuthoringDockInputRowClasses =
  'flex flex-wrap items-center gap-x-2 gap-y-1'

export const tableBuilderAuthoringDockInputLabelClasses =
  'shrink-0 text-style-label text-foreground'

export const tableBuilderAuthoringDockIncrementInputClasses = 'w-24'

/** Overlays the modal body scrollport — must not participate in flex height allocation. */
export const tableBuilderAuthoringDockShellClasses = 'absolute inset-x-0 bottom-0 z-10'

/** Matches authoring/preview column tracks without scroll-end padding. */
export const tableBuilderAuthoringDockLayoutClasses =
  'grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'

/** Reserves the preview column track so dock chrome aligns with the values grid. */
export const tableBuilderAuthoringDockPreviewSpacerClasses = 'hidden min-w-0 lg:block'
