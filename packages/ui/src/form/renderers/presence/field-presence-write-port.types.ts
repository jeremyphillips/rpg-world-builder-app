/** Presence requests semantic ops; binder owns paths, writes, registration, validation, dirty, reset. */
export type FieldPresenceWritePort = {
  /** Populated for expandWhenPopulated / collapsed decisions (binder-defined). */
  readonly isPopulated: boolean
  /** Add/open: binder applies seedWhen / emptySeed / defaults; ensures registration before mount. */
  requestAdd: (ctx: { dependencyValues: Record<string, unknown> }) => void
  /** Remove: binder applies family clear + unregister policy for scalar / compound / clearPaths. */
  requestRemove: () => void
}
