export {
  ThemeProvider,
  useTheme,
  ThemeContext,
  type ThemeContextValue,
  THEME_STORAGE_KEY,
} from './providers/theme-provider.client'
export { ThemeSwitch } from './components/theme-switch/theme-switch.client'
export { cn } from './lib/utils'
export type { FieldNoun } from '@rpg/contracts'
export { sanitizeHtml } from './lib/sanitize-html'
export {
  matchTier,
  rankItems,
  rankLegacySearchItems,
  scoreField,
  scoreItem,
  normalizeSearchQuery,
  type MatchTier,
  type SearchableItem,
  type SearchFieldRole,
  type WeightedSearchField,
} from './lib/search'
export * from './components/field'

export * from './components/typography'

export {
  Alert,
  type AlertAnnouncement,
  type AlertDensity,
  type AlertProps,
  type AlertVariant,
} from './components/alert/alert'
export {
  AdvisoryAlert,
  ADVISORY_TONES,
  type AdvisoryAlertProps,
  type AdvisoryTone,
} from './components/alert/advisory-alert'

export * from './components/rules-preview'

export {
  alertVariants,
  ALERT_DENSITIES,
  ALERT_VARIANTS,
  type AlertVariantProps,
} from './components/alert/alert.variants'

export * from './components/toast'

export * from './components/rich-text'

export {
  RICH_TEXT_TABLE_EMBED_ATTR,
  RICH_TEXT_TABLE_EMBED_SANITIZE_ATTRS,
} from './lib/rich-text-table-embed-attrs'

export { Avatar, type AvatarProps } from './components/avatar/avatar.client'
export { avatarVariants, type AvatarVariantProps } from './components/avatar/avatar.variants'

export * from './components/media'

export * from './components/icon'

export * from './components/list'

export * from './components/panel'

export {
  CollectionAddControl,
  type CollectionAddControlProps,
} from './components/collection-add-control/collection-add-control.client'

export * from './components/navigation'

export * from './components/button'

export * from './components/choice'
export {
  MetadataList,
  type MetadataListItem,
  type MetadataListProps,
} from './components/metadata-list/metadata-list'
export {
  type MetadataListColumnGap,
  type MetadataListEmphasis,
  type MetadataListRowGap,
  type MetadataListSize,
  type MetadataListValueTrack,
} from './components/metadata-list/metadata-list.variants'

export {
  interactiveFocusVariants,
  interactivePointerClasses,
  type InteractiveFocusVariantProps,
} from './components/interactive-focus/interactive-focus.variants'
export {
  iconGhostControlVariants,
  type IconGhostControlVariantProps,
} from './components/icon-ghost-control/icon-ghost-control.variants'

export {
  dragHandleVariants,
  dragHandleVisibleWhileDraggingClasses,
  type DragHandleVariantProps,
} from './components/drag-drop/drag-handle.variants'
export {
  dragSurfaceVariants,
  dragSurfaceDraggingOpacityClasses,
  type DragSurfaceVariantProps,
} from './components/drag-drop/drag-surface.variants'

export * from './components/card'

export {
  BORDER_STRENGTHS,
  borderStrength,
  DEFAULT_BORDER_STRENGTH,
  UI_BORDER_STRENGTH_CLASSES,
  type BorderStrength,
} from './components/border-strength/border-strength'

export { resolveSurfaceActionButtonSize } from './components/surface/surface-action-button-size.lib'

export { joinArrayItemSummaryParts } from './form/config/array/array-item-config.lib'
export {
  SelectionOptionCard,
  SelectionOptionCardHeaderAction,
  type SelectionOptionCardDensity,
  type SelectionOptionCardHeaderActionDescriptor,
  type SelectionOptionCardHeaderActionProps,
  type SelectionOptionCardHeaderMenuDescriptor,
  type SelectionOptionCardProps,
} from './components/selection-option-card/selection-option-card.client'
export {
  SelectionOptionCardEmbeddedPanel,
  SelectionOptionCardEmbeddedPanelHeader,
  SelectionOptionCardEmbeddedPanelList,
  SelectionOptionCardEmbeddedPanelRow,
  SelectionOptionCardEmbeddedPanelRowStatus,
  type SelectionOptionCardEmbeddedPanelHeaderProps,
  type SelectionOptionCardEmbeddedPanelListProps,
  type SelectionOptionCardEmbeddedPanelProps,
  type SelectionOptionCardEmbeddedPanelRowProps,
  type SelectionOptionCardEmbeddedPanelRowStatusProps,
} from './components/selection-option-card/selection-option-card-embedded-panel.client'
export {
  SelectionOptionCardHeaderEyebrow,
  SelectionOptionCardTitleMeta,
  resolveSelectionOptionCardEyebrowSize,
  resolveSelectionOptionCardHeaderActionSize,
  type SelectionOptionCardHeaderEyebrowProps,
} from './components/selection-option-card/selection-option-card-anatomy.client'
export {
  AttentionFrame,
  ATTENTION_FRAME_DURATION_MS,
  ATTENTION_FRAME_REDUCED_MOTION_HOLD_MS,
  type AttentionFrameProps,
} from './components/attention-frame/attention-frame.client'

export {
  resolveChromeAccentClasses,
  resolveChromeCalloutClasses,
  resolveChromeClasses,
  resolveChromeOutlineClasses,
  resolveChromePanelClasses,
  resolveChromeShellClasses,
  isSupportedSemanticChrome,
} from './components/chrome/chrome.variants'
export {
  establishSurfaceCurrent,
  portalPopoverSurfaceClasses,
  SURFACE_CURRENT_PLANES,
  type SurfaceCurrentPlane,
} from './components/surface/surface-current.lib'
export { resolveSurfaceClasses } from './components/surface/surface.variants'
export type {
  ChromeBorderAccent,
  ChromeConfig,
  ChromeVariant,
  ContentTone,
  SemanticTone,
  SurfaceConfig,
  SurfaceElevation,
  SupportedSemanticChrome,
  VisualEmphasis,
} from './components/visual-vocabulary/visual-vocabulary.types'
export { FormCard, formCardContentClass } from './components/form-card/form-card'

export * from './components/row-anatomy'

export {
  PreviewRail,
  PreviewRailAction,
  PreviewRailAvailabilityLine,
  PreviewRailDraftBadge,
  PreviewRailFacts,
  PreviewRailHeader,
  PreviewRailIdentity,
  PreviewRailMedia,
  PreviewRailFooter,
  PreviewRailRoot,
  PreviewRailScrollRegion,
  PreviewRailSection,
  PreviewRailSectionBody,
  PreviewRailSections,
  PreviewRailStatusPanel,
  PREVIEW_RAIL_EMPTY_TEXT,
  formatPreviewRailOverflowList,
  type PreviewRailActionProps,
  type PreviewRailAvailability,
  type PreviewRailAvailabilityLineProps,
  type PreviewRailChrome,
  type PreviewRailLayout,
  type PreviewRailDraftBadgeProps,
  type PreviewRailFact,
  type PreviewRailFactsProps,
  type PreviewRailHeaderProps,
  type PreviewRailIdentityProps,
  type PreviewRailMediaProps,
  type PreviewRailProps,
  type PreviewRailSectionBodyProps,
  type PreviewRailSectionMarker,
  type PreviewRailSectionProps,
  type PreviewRailSectionsProps,
  type PreviewRailStatusPanelProps,
  type PreviewRailStatusPanelVariant,
  type PreviewRailStatusTone,
} from './components/preview-rail'

export * from './components/notification'

export * from './components/popover'

export * from './components/data-table'

export {
  DropTargetPrompt,
  type DropTargetPromptProps,
  type DropTargetPromptState,
} from './components/drag-drop/drop-target-prompt.client'
export {
  DROP_TARGET_ACTIVE_TITLE,
  DROP_TARGET_INVALID_MESSAGE,
  isImageAcceptList,
  resolveDropTargetCopy,
  resolveDropTargetRequirements,
} from './components/drag-drop/drop-target-copy.lib'
export {
  IMAGE_DROP_TARGET_ACCEPT,
  resolveImageDropTargetDefaults,
  type ImageDropTargetDefaults,
} from './components/drag-drop/drop-target-image-defaults.lib'

export * from './components/dialog'

export {
  boundedScrollRegionClasses,
  boundedScrollRegionEndInsetClasses,
} from './components/scroll-region/bounded-scroll-region.variants'
export {
  ScrollBoundaryRegion,
  useScrollBoundaryRegion,
  type ScrollBoundaryRegionProps,
} from './components/scroll-region/scroll-boundary-region.client'
export {
  resolveScrollBoundaryState,
  SCROLL_BOUNDARY_END_TOLERANCE_PX,
  type ScrollBoundaryState,
} from './components/scroll-region/scroll-boundary-region.lib'
export {
  scrollBoundaryBottomShadowClasses,
  scrollBoundaryRegionRootClasses,
  scrollBoundaryRegionViewportClasses,
  scrollBoundaryBottomShadowHeightClasses,
  scrollBoundaryBottomShadowTintClasses,
  scrollBoundaryTopShadowHeightClasses,
  scrollBoundaryTopShadowTintClasses,
  scrollBoundaryTopShadowClasses,
} from './components/scroll-region/scroll-boundary-region.variants'

export * from './components/catalog-picker'

export {
  FilterPopover,
  type FilterPopoverGroup,
  type FilterPopoverProps,
} from './filters/filter-popover.client'

export * from './components/status'

export { useModal, type UseModalOptions, type UseModalReturn } from './hooks/use-modal'
export { useMediaMinWidth, VIEWPORT_MD_MIN_QUERY } from './hooks/use-media-min-width.client'
export {
  usePendingAwareOpenChange,
  type UsePendingAwareOpenChangeOptions,
  type UsePendingAwareOpenChangeReturn,
} from './hooks/use-pending-aware-open-change.client'
export {
  Wizard,
  WizardStepNav,
  WizardFooter,
  useWizard,
  type WizardProps,
  type WizardStepDef,
  type WizardFooterProps,
} from './components/wizard/wizard.client'
export {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  type TabsProps,
  type TabsListProps,
  type TabsTriggerProps,
} from './components/tabs/tabs.client'
export {
  tabsListVariants,
  tabsTriggerVariants,
  type TabsVariant,
} from './components/tabs/tabs.variants'

export {
  SharedFilterSelect,
  type SharedFilterSelectOption,
  type SharedFilterSelectProps,
} from './filters/shared-filter-select.client'

export { Spinner, type SpinnerProps } from './components/spinner/spinner'
export { SPINNER_ICON_SIZES } from './components/spinner/spinner.lib'
export { spinnerVariants, type SpinnerVariantProps } from './components/spinner/spinner.variants'

export { Hero, type HeroMarkPlacement, type HeroProps } from './components/hero/hero'
export {
  heroIdentityRowClasses,
  heroMarkFrameClasses,
  heroMarkImageClasses,
  heroMarkShellVariants,
  heroMediaFrameClasses,
  heroMediaImageClasses,
  heroMarkVisibilityClasses,
  heroMetaClasses,
  heroMetaStackClasses,
  heroRootClasses,
  heroTitleShellClasses,
} from './components/hero/hero.variants'

export {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from './components/collapsible/collapsible.client'
export {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  type AccordionProps,
} from './components/accordion/accordion.client'
export {
  accordionItemVariants,
  accordionTriggerVariants,
  accordionContentVariants,
  type AccordionVariant,
} from './components/accordion/accordion.variants'

export type { ColumnDef } from '@tanstack/react-table'
