export type DerivedNameBase =
  | { kind: 'recognized-preset'; label: string }
  | { kind: 'family'; label: string }
  | { kind: 'definition'; label: string }
  | { kind: 'reference'; status: 'resolved'; name: string }
  | { kind: 'reference'; status: 'pending' }
  | { kind: 'reference'; status: 'missing' }
  | { kind: 'unresolved-preset'; fallbackLabel: string }

export type DerivedNameInput =
  | { kind: 'override'; name: string; base: DerivedNameBase }
  | { kind: 'base'; base: DerivedNameBase }
