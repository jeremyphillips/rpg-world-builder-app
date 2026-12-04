import { joinNaturalList } from '@rpg/contracts'

export function formatMonsterFormsRemovalSummary(summary: {
  unrestricted: readonly { name?: string }[]
  deletedShapeShifts: readonly { hadPrerequisite: boolean; hadDescription: boolean }[]
  strippedReferences: readonly { name?: string }[]
  indirectlyAffectedReferences: readonly { name?: string }[]
  deletedNotes: readonly string[]
}): string {
  const sentences: string[] = []
  if (summary.unrestricted.length > 0) {
    sentences.push(
      `Become unrestricted: ${summary.unrestricted.map((row) => row.name || 'Untitled row').join(', ')}.`,
    )
  }
  if (summary.deletedShapeShifts.length > 0) {
    sentences.push(
      `Deleted Shape-Shift action${summary.deletedShapeShifts.length === 1 ? '' : 's'}: ${summary.deletedShapeShifts.length}.`,
    )
  }
  if (summary.strippedReferences.length > 0) {
    sentences.push(`References removed: ${summary.strippedReferences.length}.`)
  }
  if (summary.indirectlyAffectedReferences.length > 0) {
    sentences.push(`Also affected: ${summary.indirectlyAffectedReferences.length} referenced rows.`)
  }
  if (summary.deletedNotes.length > 0) {
    sentences.push(`Deleted notes: ${summary.deletedNotes.join(', ')}.`)
  }
  return sentences.join(' ') || 'This removes the forms configuration.'
}

export function formatMonsterDefinedFormRemovalSummary(summary: {
  removedForm: { name?: string }
  wasTrueForm: boolean
  deletedNote: boolean
  rowsLosingForm: readonly { name?: string; remainingFormNames: readonly string[] }[]
  indirectlyAffectedReferences: readonly { name?: string }[]
}): string {
  const formName = summary.removedForm.name?.trim() || 'Untitled form'
  const rowName = (name?: string) => name?.trim() || 'Untitled row'
  const sentences: string[] = []
  if (summary.wasTrueForm) sentences.push('The creature profile will become the true form.')
  if (summary.rowsLosingForm.length > 0) {
    const names = summary.rowsLosingForm.map((row) => rowName(row.name))
    const verb = names.length === 1 ? 'loses' : 'lose'
    sentences.push(`${joinNaturalList(names)} ${verb} ${formName}.`)
    for (const row of summary.rowsLosingForm) {
      const label = rowName(row.name)
      sentences.push(
        row.remainingFormNames.length === 0
          ? `${label} will have no forms selected.`
          : `${label} will then be available only in ${joinNaturalList(row.remainingFormNames, { conjunction: 'or' })} form.`,
      )
    }
    sentences.push('No row becomes unrestricted.')
  }
  if (summary.indirectlyAffectedReferences.length > 0) {
    sentences.push(
      `Also affected: ${joinNaturalList(summary.indirectlyAffectedReferences.map((row) => rowName(row.name)))}.`,
    )
  }
  if (summary.deletedNote) sentences.push(`${formName}'s notes will be deleted.`)
  return sentences.join(' ') || 'This removes the defined form.'
}
