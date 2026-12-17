export type FieldCommitPhase = 'blur' | 'change'

export type FieldCommitRequest = {
  revealPaths: readonly string[]
  validationPaths: readonly string[]
}
