export {
  ThemeProvider,
  useTheme,
  ThemeContext,
  type ThemeContextValue,
  THEME_STORAGE_KEY,
} from './providers/theme-provider.client'
export { ThemeSwitch } from './components/ui/theme-switch.client'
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
export { Heading, type HeadingProps } from './components/ui/heading'
export { headingVariants, type HeadingVariantProps } from './components/ui/heading.variants'
export { Text, type TextProps } from './components/ui/text'
export {
  TEXT_VARIANT_MAP,
  TEXT_VARIANTS,
  textVariants,
  type TextVariant,
  type TextVariantProps,
} from './components/ui/text.variants'
export {
  SemanticText,
  semanticTextVariants,
  type SemanticTextEmphasis,
  type SemanticTextProps,
  type SemanticTextTone,
} from './components/ui/semantic-text/semantic-text'
export {
  EmphasisDetailLine,
  type EmphasisDetailLineProps,
} from './components/ui/emphasis-detail-line'
export {
  InlineMetadata,
  InlineMetadataItem,
  type InlineMetadataDensity,
  type InlineMetadataItemProps,
  type InlineMetadataProps,
  type InlineMetadataRole,
} from './components/ui/inline-metadata'
export {
  inlineMetadataItemVariants,
  inlineMetadataRootVariants,
  inlineMetadataSeparatorVariants,
} from './components/ui/inline-metadata.variants'
export {
  Alert,
  type AlertAnnouncement,
  type AlertDensity,
  type AlertProps,
  type AlertVariant,
} from './components/ui/alert'
export {
  AdvisoryAlert,
  ADVISORY_TONES,
  type AdvisoryAlertProps,
  type AdvisoryTone,
} from './components/ui/advisory-alert'

export * from './components/rules-preview'

export {
  alertVariants,
  ALERT_DENSITIES,
  ALERT_VARIANTS,
  type AlertVariantProps,
} from './components/ui/alert.variants'

export * from './components/toast'

export * from './components/rich-text'

export {
  RICH_TEXT_TABLE_EMBED_ATTR,
  RICH_TEXT_TABLE_EMBED_SANITIZE_ATTRS,
} from './lib/rich-text-table-embed-attrs'

export { Avatar, type AvatarProps } from './components/ui/avatar.client'
export { avatarVariants, type AvatarVariantProps } from './components/ui/avatar.variants'

export * from './components/media'

export { eyebrowVariants, type EyebrowVariantProps } from './components/ui/eyebrow.variants'
export { Eyebrow, type EyebrowProps } from './components/ui/eyebrow'

export * from './components/icon'

export * from './components/list'

export { EmptyPanel, type EmptyPanelProps } from './components/ui/empty-panel.client'
export {
  CollectionAddControl,
  type CollectionAddControlProps,
} from './components/ui/collection-add-control.client'
export {
  emptyStateWellIconInkClasses,
  emptyStateWellIconLgClasses,
  emptyStateWellIconMdClasses,
  emptyStateWellPassiveMessageClasses,
  emptyStateWellPassiveMessageEmphasisClasses,
  emptyStateWellSupportingClasses,
  emptyStateWellSupportingLgClasses,
  emptyStateWellSurfaceClasses,
  emptyStateWellTitleClasses,
  emptyStateWellTitleLgClasses,
} from './components/ui/empty-state-well.variants'
export { NavSection, type NavSectionProps } from './components/ui/nav-section'
export {
  sidebarNavItemVariants,
  type SidebarNavItemVariantProps,
} from './components/ui/sidebar-nav-item.variants'
export {
  SidebarNavSectionDisclosure,
  type SidebarNavSectionDisclosureProps,
} from './components/ui/sidebar-nav-section-disclosure.client'
export { Button, type ButtonForwardingProps, type ButtonProps } from './components/ui/button.client'
export { ButtonLink, type ButtonLinkProps } from './components/ui/button-link'
export {
  resolveButtonAppearance,
  type ResolveButtonAppearanceProps,
} from './components/ui/resolve-button-appearance'
export { ActionButton, type ActionButtonProps } from './components/ui/action-button.client'
export {
  InlineTitleEditActionButton,
  INLINE_TITLE_EDIT_ACTION_BUTTON_SIZE,
  type InlineTitleEditActionButtonProps,
} from './components/ui/inline-title-edit-action-button.client'
export * from './components/choice'
export {
  MetadataList,
  type MetadataListItem,
  type MetadataListProps,
} from './components/ui/metadata-list'
export {
  type MetadataListColumnGap,
  type MetadataListEmphasis,
  type MetadataListRowGap,
  type MetadataListSize,
  type MetadataListValueTrack,
} from './components/ui/metadata-list.variants'

export { buttonVariants } from './components/ui/button.variants'
export { Link, type LinkProps } from './components/ui/link'
export {
  resolveTextActionTone,
  standaloneTextActionClasses,
  textActionVariants,
  type TextActionContext,
  type TextActionTone,
  type TextActionVariantProps,
} from './components/ui/text-action.variants'
export {
  interactiveFocusVariants,
  interactivePointerClasses,
  type InteractiveFocusVariantProps,
} from './components/ui/interactive-focus.variants'
export {
  iconGhostControlVariants,
  type IconGhostControlVariantProps,
} from './components/ui/icon-ghost-control.variants'

export {
  dragHandleVariants,
  dragHandleVisibleWhileDraggingClasses,
  type DragHandleVariantProps,
} from './components/ui/drag-handle.variants'
export {
  dragSurfaceVariants,
  dragSurfaceDraggingOpacityClasses,
  type DragSurfaceVariantProps,
} from './components/ui/drag-surface.variants'
export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
  type CardHeaderModel,
  type CardProps,
  type NavigableCardProps,
  type StaticCardProps,
} from './components/ui/card'
export { CardNavInterior, NavigationChevron } from './components/ui/card.lib'
export type {
  NavigationChevronProps,
  NavigationChevronSize,
} from './components/ui/navigation-chevron.client'
export {
  BORDER_STRENGTHS,
  borderStrength,
  DEFAULT_BORDER_STRENGTH,
  UI_BORDER_STRENGTH_CLASSES,
  type BorderStrength,
} from './components/ui/border-strength'
export { renderNavigableLinkRoot, composeRefs } from './components/ui/navigable-link-root.lib'

export {
  CARD_CLASS_SPECS,
  CARD_ELEVATIONS,
  CARD_INSET_DENSITIES,
  CARD_SURFACE_TONES,
  cardDensityClassName,
  cardSurfaceVariants,
  resolveOptionCardSurfaceDensity,
  UI_CONTENT_CARD_INSET_CLASS,
  type CardClassSpec,
  type CardElevation,
  type CardInsetDensity,
  type CardSurfaceTone,
  type CardSurfaceVariantProps,
  type CardTone,
  type ContentCardInsetDensity,
  type GenericCardDensity,
} from './components/ui/card.variants'
export { resolveSurfaceActionButtonSize } from './components/ui/surface-action-button-size.lib'

export { joinArrayItemSummaryParts } from './form/config/array/array-item-config.lib'
export {
  SelectionOptionCard,
  SelectionOptionCardHeaderAction,
  type SelectionOptionCardDensity,
  type SelectionOptionCardHeaderActionProps,
  type SelectionOptionCardProps,
} from './components/ui/selection-option-card.client'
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
} from './components/ui/selection-option-card-embedded-panel.client'
export {
  SelectionOptionCardHeaderEyebrow,
  SelectionOptionCardTitleMeta,
  resolveSelectionOptionCardEyebrowSize,
  resolveSelectionOptionCardHeaderActionSize,
  type SelectionOptionCardHeaderEyebrowProps,
} from './components/ui/selection-option-card-anatomy.client'
export {
  AttentionFrame,
  ATTENTION_FRAME_DURATION_MS,
  ATTENTION_FRAME_REDUCED_MOTION_HOLD_MS,
  type AttentionFrameProps,
} from './components/ui/attention-frame.client'
export { DividedStack, type DividedStackProps } from './components/ui/divided-stack'
export { Panel, type PanelElement, type PanelProps } from './components/ui/panel'
export {
  PANEL_DENSITIES,
  PANEL_TONES,
  panelVariants,
  panelSectionInsetClasses,
  type PanelDensity,
  type PanelTone,
  type PanelVariantProps,
} from './components/ui/panel.variants'
export {
  DIVIDED_STACK_DENSITIES,
  dividedStackVariants,
  type DividedStackDensity,
  type DividedStackVariantProps,
} from './components/ui/divided-stack.variants'
export {
  InsetPanel,
  InsetPanelPassiveMessage,
  InsetPanelText,
  type InsetPanelPassiveMessageProps,
  type InsetPanelProps,
  type InsetPanelTextProps,
} from './components/ui/inset-panel.client'
export {
  DEFAULT_INSET_PANEL_SURFACE,
  INSET_PANEL_ALIGNS,
  INSET_PANEL_BORDER_STYLES,
  INSET_PANEL_SIZES,
  insetPanelClassNames,
  insetPanelSunkenShadowClasses,
  insetPanelTextVariantBySize,
  insetPanelVariants,
  resolveInsetPanelSurfaceClasses,
  resolveInsetPanelTextVariant,
  type InsetPanelAlign,
  type InsetPanelBorderStyle,
  type InsetPanelSize,
  type InsetPanelVariantProps,
} from './components/ui/inset-panel.variants'
export {
  SelectionSummaryCard,
  SelectionSummaryChangeAction,
  SelectionSummaryRow,
  type SelectionSummaryCardProps,
  type SelectionSummaryChangeActionProps,
  type SelectionSummaryRowProps,
} from './components/ui/selection-summary-card'
export {
  DecisionSummaryPanel,
  mapSummaryDecisionRowsToSelectionProps,
  SELECTION_SUMMARY_DEFAULT_CHANGE_LABEL,
  SELECTION_SUMMARY_DEFAULT_EYEBROW,
  SelectionSummaryCards,
  type DecisionSummaryChrome,
  type DecisionSummaryPanelProps,
  type SelectionSummaryCardsProps,
  type SummaryDecisionCard,
  type SummaryDecisionRow,
} from './components/ui/selection-summary-decisions'
export {
  selectionSummaryCardListClasses,
  selectionSummaryCardRowHelperVariants,
} from './components/ui/selection-summary-card.variants'
export {
  resolveChromeAccentClasses,
  resolveChromeCalloutClasses,
  resolveChromeClasses,
  resolveChromeOutlineClasses,
  resolveChromePanelClasses,
  resolveChromeShellClasses,
  isSupportedSemanticChrome,
} from './components/ui/chrome.variants'
export {
  establishSurfaceCurrent,
  portalPopoverSurfaceClasses,
  SURFACE_CURRENT_PLANES,
  type SurfaceCurrentPlane,
} from './components/ui/surface-current.lib'
export { resolveSurfaceClasses } from './components/ui/surface.variants'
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
} from './components/ui/visual-vocabulary.types'
export { FormCard, formCardContentClass } from './components/ui/form-card'
export { SubmitButton, type SubmitButtonProps } from './components/ui/submit-button'
export { SidebarTrigger, type SidebarTriggerProps } from './components/ui/sidebar-trigger.client'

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
export {
  ContentCardHeadingAction,
  type ContentCardHeadingActionProps,
} from './components/ui/content-card-actions.client'
export {
  ContentCardMedia,
  type ContentCardMediaProps,
} from './components/ui/content-card-parts.client'

export {
  contentCardRootVariants,
  contentCardBodyVariants,
  contentCardHeadingScaleClass,
  contentCardHeadingRowVariants,
  contentCardMediaEndGapVariants,
  contentCardMetadataVariants,
  contentCardSubheadingVariants,
  contentCardIdentityColumnGapVariants,
  supportingTextDensityVariants,
  resolveContentCardBodyCrossAxis,
  resolveContentCardDensityInsetClasses,
  resolveContentCardIdentityColumnGapClasses,
  CONTENT_CARD_DENSITIES,
  type ContentCardDensity,
  type ContentCardChrome,
} from './components/ui/content-card.variants'
export { resolveContentCardHeadingRowRhythm } from './components/ui/content-card.lib'

export * from './components/notification'

export * from './components/popover'

export {
  ButtonDropdown,
  type ButtonDropdownGroup,
  type ButtonDropdownItem,
  type ButtonDropdownLeafItem,
  type ButtonDropdownNonSearchableProps,
  type ButtonDropdownProps,
  type ButtonDropdownSearchableProps,
} from './components/ui/button-dropdown.client'
export {
  isButtonDropdownFamilyItem,
  isButtonDropdownLeafItem,
} from './components/ui/button-dropdown.types'

export * from './components/data-table'

export {
  SplitButton,
  type SplitButtonMenuGroup,
  type SplitButtonMenuItem,
  type SplitButtonProps,
} from './components/ui/split-button.client'

export {
  UserMenuTrigger,
  type UserMenuTriggerProps,
} from './components/ui/user-menu-trigger.client'

export {
  DropTargetPrompt,
  type DropTargetPromptProps,
  type DropTargetPromptState,
} from './components/ui/drop-target-prompt.client'
export {
  DROP_TARGET_ACTIVE_TITLE,
  DROP_TARGET_INVALID_MESSAGE,
  isImageAcceptList,
  resolveDropTargetCopy,
  resolveDropTargetRequirements,
} from './components/ui/drop-target-copy.lib'
export {
  IMAGE_DROP_TARGET_ACCEPT,
  resolveImageDropTargetDefaults,
  type ImageDropTargetDefaults,
} from './components/ui/drop-target-image-defaults.lib'

export * from './components/dialog'

export {
  boundedScrollRegionClasses,
  boundedScrollRegionEndInsetClasses,
} from './components/ui/bounded-scroll-region.variants'
export {
  ScrollBoundaryRegion,
  useScrollBoundaryRegion,
  type ScrollBoundaryRegionProps,
} from './components/ui/scroll-boundary-region.client'
export {
  resolveScrollBoundaryState,
  SCROLL_BOUNDARY_END_TOLERANCE_PX,
  type ScrollBoundaryState,
} from './components/ui/scroll-boundary-region.lib'
export {
  scrollBoundaryBottomShadowClasses,
  scrollBoundaryRegionRootClasses,
  scrollBoundaryRegionViewportClasses,
  scrollBoundaryBottomShadowHeightClasses,
  scrollBoundaryBottomShadowTintClasses,
  scrollBoundaryTopShadowHeightClasses,
  scrollBoundaryTopShadowTintClasses,
  scrollBoundaryTopShadowClasses,
} from './components/ui/scroll-boundary-region.variants'

export * from './components/catalog-picker'

export {
  FilterPopover,
  type FilterPopoverGroup,
  type FilterPopoverProps,
} from './components/ui/filter-popover.client'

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
} from './components/ui/wizard.client'
export {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  type TabsProps,
  type TabsListProps,
  type TabsTriggerProps,
} from './components/ui/tabs.client'
export {
  tabsListVariants,
  tabsTriggerVariants,
  type TabsVariant,
} from './components/ui/tabs.variants'

export {
  SharedFilterSelect,
  type SharedFilterSelectOption,
  type SharedFilterSelectProps,
} from './filters/shared-filter-select.client'

export { Spinner, type SpinnerProps } from './components/ui/spinner'
export { SPINNER_ICON_SIZES } from './components/ui/spinner.lib'
export { spinnerVariants, type SpinnerVariantProps } from './components/ui/spinner.variants'

export { Hero, type HeroMarkPlacement, type HeroProps } from './components/ui/hero'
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
} from './components/ui/hero.variants'

export {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from './components/ui/collapsible.client'
export {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  type AccordionProps,
} from './components/ui/accordion.client'
export {
  accordionItemVariants,
  accordionTriggerVariants,
  accordionContentVariants,
  type AccordionVariant,
} from './components/ui/accordion.variants'
export {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './components/ui/breadcrumb.client'

export type { ColumnDef } from '@tanstack/react-table'
