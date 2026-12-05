import { lockSavingThrowMethodAbility } from '../resolution/envelope-save/save-method-schemas'

const fearAuraLocked = lockSavingThrowMethodAbility('wis')
const stenchLocked = lockSavingThrowMethodAbility('con')

export const fearAuraLockedSaveMethodPublishSchema = fearAuraLocked.publish
export const fearAuraLockedSaveMethodDraftSchema = fearAuraLocked.draft
export const stenchLockedSaveMethodPublishSchema = stenchLocked.publish
export const stenchLockedSaveMethodDraftSchema = stenchLocked.draft
