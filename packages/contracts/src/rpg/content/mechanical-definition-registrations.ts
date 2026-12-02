/**
 * Single load order for mechanical definitions. Naming reads the registry only;
 * definition modules must not import naming or facing.
 */
import './creature/traits/creature-trait-template-mechanical-registrations'
import './creature/monster-trait-preset-family-registrations'
import './action/action-preset-family-registrations'
import './action/action-mechanical-definition-registrations'
import './creature/save-trait-mechanical-registration'
import { assertCreatureTraitAcquisitionCatalogInvariants } from './creature/creature-trait-acquisition-catalog-invariants'
import { registerFlatMonsterTraitMechanicals } from './creature/monster-trait-flat-mechanical-registrations'
import { registerSaveMechanicalDescriptors } from './lib/resolution/save-mechanical-descriptors-registration'

let registryLoaded = false

/** Idempotent production registry population. */
export function loadMechanicalRegistry(): void {
  if (registryLoaded) return
  registerFlatMonsterTraitMechanicals()
  registerSaveMechanicalDescriptors()
  assertCreatureTraitAcquisitionCatalogInvariants()
  registryLoaded = true
}

loadMechanicalRegistry()
