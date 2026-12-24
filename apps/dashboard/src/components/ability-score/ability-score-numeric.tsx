'use client'

import {
  ABILITY_ENTRIES,
  abilityValidationMessages,
  formatFieldMessage,
  fieldValidationMessages,
  type Ability,
} from '@rpg/contracts'
import { cn, NumberStepperStepButton, Text } from '@rpg/ui'
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

import { AbilityScoreCard } from './ability-score-card'
import {
  abilityScoreCardScoreStepperSlotClasses,
  abilityScoreCardScoreValueClassesFor,
  abilityScoreCardStepperButtonAppearance,
  abilityScoreCardStepperButtonSize,
  abilityScoreCardStepperStackClasses,
  type AbilityScoreCardState,
} from './ability-score-card.variants'

export type AbilityScoreNumericProps = {
  ability: Ability
  value: number | null
  min: number
  max: number
  onCommit: (value: number | null) => void
  clearable?: boolean
  disabled?: boolean
  size?: 'sm' | 'md'
  state?: AbilityScoreCardState
  footer?: ReactNode
  headerAdornment?: ReactNode
  invalid?: boolean
}

type CommitResult = 'committed' | 'rejected' | 'noop'

function parseDraftInteger(draft: string): number | null {
  const trimmed = draft.trim()
  if (trimmed === '') return null
  if (!/^-?\d+$/.test(trimmed)) return null
  return Number(trimmed)
}

function resolveDraftValidationError(
  draft: string,
  parsed: number | null,
  options: { label: string; min: number; max: number; clearable: boolean },
): string | null {
  if (parsed === null) {
    if (options.clearable && draft.trim() === '') {
      return null
    }
    if (draft.trim() === '') {
      return formatFieldMessage(fieldValidationMessages.requiredText({ label: options.label }))
    }
    return formatFieldMessage(fieldValidationMessages.integer({ label: options.label }))
  }
  if (parsed < options.min || parsed > options.max) {
    return formatFieldMessage(
      abilityValidationMessages.scoreOutOfRange({ min: options.min, max: options.max }),
    )
  }
  return null
}

export function AbilityScoreNumeric({
  ability,
  value,
  min,
  max,
  onCommit,
  clearable = false,
  disabled = false,
  size = 'md',
  state = 'resting',
  footer,
  headerAdornment,
  invalid = false,
}: AbilityScoreNumericProps) {
  const fullName = ABILITY_ENTRIES[ability].label
  const scoreLabel = `${fullName} score`
  const errorId = useId()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [rejectedDraft, setRejectedDraft] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const skipBlurCommitRef = useRef(false)

  const committedDisplay = value === null ? '—' : String(value)
  const validationLabel = scoreLabel

  const outOfRange = typeof value === 'number' && (value < min || value > max)
  const hasLocalInvalid = Boolean(validationError || rejectedDraft)
  const ariaInvalid = invalid || outOfRange || hasLocalInvalid
  const presentedError = validationError

  useEffect(() => {
    if (!editing) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- keep edit draft aligned with committed value when not editing.
      setDraft(value === null ? '' : String(value))
    }
  }, [value, editing])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clear local validation when committed value changes.
    setRejectedDraft(null)
    setValidationError(null)
  }, [value])

  useEffect(() => {
    if (!editing) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [editing])

  const commitDraft = useCallback((): CommitResult => {
    const parsed = parseDraftInteger(draft)
    const nextError = resolveDraftValidationError(draft, parsed, {
      label: validationLabel,
      min,
      max,
      clearable,
    })

    if (nextError) {
      setValidationError(nextError)
      setRejectedDraft(draft)
      setEditing(false)
      return 'rejected'
    }

    setValidationError(null)
    setRejectedDraft(null)

    if (parsed === null) {
      if (clearable && draft.trim() === '') {
        if (value !== null) {
          onCommit(null)
          setEditing(false)
          return 'committed'
        }
        setEditing(false)
        return 'noop'
      }
      return 'rejected'
    }

    if (parsed !== value) {
      onCommit(parsed)
      setEditing(false)
      return 'committed'
    }

    setEditing(false)
    return 'noop'
  }, [clearable, draft, max, min, onCommit, validationLabel, value])

  const beginEditing = useCallback(() => {
    if (disabled) return
    const startingDraft = rejectedDraft ?? (value === null ? '' : String(value))
    setDraft(startingDraft)
    setValidationError(null)
    setEditing(true)
  }, [disabled, rejectedDraft, value])

  const handleScoreKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      beginEditing()
    }
  }

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      const result = commitDraft()
      if (result === 'committed' || result === 'noop') {
        skipBlurCommitRef.current = true
        inputRef.current?.blur()
      }
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      skipBlurCommitRef.current = true
      setDraft(value === null ? '' : String(value))
      setRejectedDraft(null)
      setValidationError(null)
      setEditing(false)
      inputRef.current?.blur()
    }
  }

  const handleInputBlur = () => {
    if (skipBlurCommitRef.current) {
      skipBlurCommitRef.current = false
      return
    }
    commitDraft()
  }

  const handleDraftChange = (nextDraft: string) => {
    setDraft(nextDraft)
    if (rejectedDraft !== null) {
      setRejectedDraft(null)
    }
    if (validationError !== null) {
      setValidationError(null)
    }
  }

  const step = (direction: 'increase' | 'decrease') => {
    if (typeof value !== 'number') return
    const next = direction === 'increase' ? value + 1 : value - 1
    if (next !== value) onCommit(next)
  }

  const resolveStepDisabled = (direction: 'increase' | 'decrease') => {
    if (disabled || typeof value !== 'number') return true
    if (value >= min && value <= max) {
      return direction === 'increase' ? value >= max : value <= min
    }
    if (value > max) {
      return direction === 'increase'
    }
    if (value < min) {
      return direction === 'decrease'
    }
    return true
  }

  const scoreTypeClasses = abilityScoreCardScoreValueClassesFor(size)
  const buttonDisplay = rejectedDraft ?? committedDisplay

  const validationFooter =
    presentedError !== null ? (
      <Text id={errorId} variant="caption" className="text-center text-destructive" role="alert">
        {presentedError}
      </Text>
    ) : null

  const scoreCell = editing ? (
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      aria-label={scoreLabel}
      aria-invalid={ariaInvalid || undefined}
      aria-describedby={presentedError ? errorId : undefined}
      className={cn(
        'relative box-border min-w-0 max-w-full overflow-hidden text-center',
        scoreTypeClasses,
        'border-0 bg-transparent p-0 outline-none focus-visible:ring-0',
        hasLocalInvalid && 'text-destructive',
      )}
      style={{ width: `${Math.max(2, draft.length)}ch` }}
      value={draft}
      onChange={(event) => handleDraftChange(event.target.value)}
      onBlur={handleInputBlur}
      onKeyDown={handleInputKeyDown}
    />
  ) : (
    <button
      type="button"
      disabled={disabled}
      aria-label={scoreLabel}
      aria-invalid={ariaInvalid || undefined}
      aria-describedby={presentedError ? errorId : undefined}
      className={cn(
        abilityScoreCardScoreStepperSlotClasses,
        scoreTypeClasses,
        disabled && 'text-muted-foreground',
        state === 'draggingFrom' && 'opacity-50',
        hasLocalInvalid && 'text-destructive',
      )}
      onClick={beginEditing}
      onKeyDown={handleScoreKeyDown}
    >
      {buttonDisplay}
    </button>
  )

  return (
    <AbilityScoreCard
      ability={ability}
      value={value}
      size={size}
      state={state}
      footer={
        <>
          {footer}
          {validationFooter}
        </>
      }
      headerAdornment={headerAdornment}
      scoreLayout="stepper"
      interaction={disabled ? 'none' : 'numeric'}
    >
      {scoreCell}
      <div className={abilityScoreCardStepperStackClasses}>
        <NumberStepperStepButton
          direction="increase"
          size={abilityScoreCardStepperButtonSize}
          appearance={abilityScoreCardStepperButtonAppearance}
          disabled={resolveStepDisabled('increase')}
          aria-label={`Increase ${fullName} score`}
          onClick={() => step('increase')}
        />
        <NumberStepperStepButton
          direction="decrease"
          size={abilityScoreCardStepperButtonSize}
          appearance={abilityScoreCardStepperButtonAppearance}
          disabled={resolveStepDisabled('decrease')}
          aria-label={`Decrease ${fullName} score`}
          onClick={() => step('decrease')}
        />
      </div>
    </AbilityScoreCard>
  )
}
