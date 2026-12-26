import type { FieldValues } from 'react-hook-form'

import type { FormSchemaEvaluationResult } from '../lifecycle/form-evaluation.types'
import type { FieldCommitRequest } from './field-commit.types'

export type FieldCommitMountReport = {
  livePath: string
  revealKey: string
  sessionResetGeneration: number
  revealKeyIsCommitted: boolean
  livePathHasError: boolean
}

export type FieldCommitSchedulerDeps<TFieldValues extends FieldValues> = {
  markFieldsRevealed: (paths: readonly string[]) => void
  evaluate: (values: TFieldValues) => FormSchemaEvaluationResult<unknown>
  publishScoped: (
    result: FormSchemaEvaluationResult<unknown>,
    scopePaths: readonly string[],
    authoritativePaths: readonly string[],
  ) => void
  getValues: () => TFieldValues
  getPublicationGeneration: () => number
  resolveValidationScope: (paths: readonly string[]) => readonly string[]
  shouldSuppressPublication?: () => boolean
}

type InFlightJob = {
  jobId: number
  publicationGeneration: number
  scopePaths: readonly string[]
  pathGenerationAtStart: ReadonlyMap<string, number>
}

export type FieldCommitMountRelease = {
  revealKey: string
  sessionResetGeneration: number
}

export type FieldCommitScheduler = {
  commit: (request: FieldCommitRequest) => void
  reportFieldMount: (report: FieldCommitMountReport) => void
  releaseFieldMount: (release: FieldCommitMountRelease) => void
  invalidate: () => void
}

export function createFieldCommitScheduler<TFieldValues extends FieldValues>(
  deps: FieldCommitSchedulerDeps<TFieldValues>,
): FieldCommitScheduler {
  let jobIdCounter = 0
  let pathGenerationCounter = 0
  const pathGeneration = new Map<string, number>()
  const pendingPaths = new Set<string>()
  const mountDedup = new Set<string>()
  const pendingMountReports = new Map<string, FieldCommitMountReport>()
  let mountFlushScheduled = false
  let inFlight: InFlightJob | null = null
  let pendingMicrotask = false

  const runEvaluation = () => {
    if (inFlight !== null) return
    if (pendingPaths.size === 0) return
    if (deps.shouldSuppressPublication?.()) {
      pendingPaths.clear()
      return
    }

    const scopePaths = [...pendingPaths]
    pendingPaths.clear()

    jobIdCounter += 1
    const jobId = jobIdCounter
    const publicationGeneration = deps.getPublicationGeneration()
    const pathGenerationAtStart = new Map<string, number>()
    for (const path of scopePaths) {
      pathGenerationAtStart.set(path, pathGeneration.get(path) ?? 0)
    }

    inFlight = { jobId, publicationGeneration, scopePaths, pathGenerationAtStart }

    const values = deps.getValues()
    const result = deps.evaluate(values)

    const authoritativePaths = scopePaths.filter(
      (path) => pathGeneration.get(path) === pathGenerationAtStart.get(path),
    )

    if (
      authoritativePaths.length > 0 &&
      deps.getPublicationGeneration() === publicationGeneration
    ) {
      deps.publishScoped(result, authoritativePaths, authoritativePaths)
    }

    inFlight = null

    if (pendingPaths.size > 0) {
      scheduleEvaluation()
    }
  }

  const scheduleEvaluation = () => {
    if (inFlight !== null) return
    if (pendingPaths.size === 0) return
    if (pendingMicrotask) return
    pendingMicrotask = true
    queueMicrotask(() => {
      pendingMicrotask = false
      runEvaluation()
    })
  }

  const enqueueValidation = (paths: readonly string[]) => {
    if (paths.length === 0) return
    if (deps.shouldSuppressPublication?.()) return
    pathGenerationCounter += 1
    const generation = pathGenerationCounter
    for (const path of paths) {
      pathGeneration.set(path, generation)
      pendingPaths.add(path)
    }
    if (inFlight !== null) return
    scheduleEvaluation()
  }

  const commit = ({ revealPaths, validationPaths }: FieldCommitRequest) => {
    if (revealPaths.length > 0) {
      deps.markFieldsRevealed(revealPaths)
    }
    const scope = deps.resolveValidationScope(validationPaths)
    enqueueValidation(scope)
  }

  const mountDedupKey = (revealKey: string, sessionResetGeneration: number) =>
    `${revealKey}\0${sessionResetGeneration}`

  const releaseFieldMount = (release: FieldCommitMountRelease) => {
    const dedupKey = mountDedupKey(release.revealKey, release.sessionResetGeneration)
    pendingMountReports.delete(dedupKey)
    queueMicrotask(() => {
      if (pendingMountReports.has(dedupKey)) return
      mountDedup.delete(dedupKey)
    })
  }

  const flushMountReports = () => {
    mountFlushScheduled = false
    for (const [dedupKey, report] of pendingMountReports) {
      if (mountDedup.has(dedupKey)) continue
      mountDedup.add(dedupKey)
      enqueueValidation(deps.resolveValidationScope([report.livePath]))
    }
    pendingMountReports.clear()
  }

  const reportFieldMount = (report: FieldCommitMountReport) => {
    if (!report.revealKeyIsCommitted) return
    if (report.livePathHasError) return

    const dedupKey = mountDedupKey(report.revealKey, report.sessionResetGeneration)
    if (mountDedup.has(dedupKey)) return

    pendingMountReports.set(dedupKey, report)
    if (mountFlushScheduled) return
    mountFlushScheduled = true
    queueMicrotask(flushMountReports)
  }

  const invalidate = () => {
    pendingPaths.clear()
    mountDedup.clear()
    pendingMountReports.clear()
    pathGenerationCounter += 1
  }

  return { commit, reportFieldMount, releaseFieldMount, invalidate }
}
