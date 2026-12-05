export {
  type TableGridCellValue,
  type TableGridDataRow,
  type TableGridTierSeparatorRow,
  type TableGridPresentationRow,
  type TableGridPresentation,
  isTableGridTierSeparatorRow,
  isTableGridDataRow,
} from './table-grid-presentation'

export {
  progressionTableToGridPresentation,
  generalTableToGridPresentation,
} from './table-grid-presentation.lib'

export { formatProgressionTierSeparatorLabel } from './progression-tier-separator.lib'

export {
  presentationIncludesExtendedLevels,
  withTierSeparatorAfterStandardMax,
} from './table-grid-tier-separator.lib'
