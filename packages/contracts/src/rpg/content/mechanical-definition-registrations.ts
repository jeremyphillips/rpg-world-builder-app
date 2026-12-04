/**
 * Single load order for mechanical definitions. Naming reads the registry only;
 * definition modules must not import naming or facing.
 */
import './creature/traits/creature-trait-template-mechanical-registrations'
import './creature/registrations/monster-trait-preset-family-registrations'
import './monster/action/presets/action-preset-family-registrations'
import './monster/action/presets/action-mechanical-definition-registrations'
import './creature/registrations/save-trait-mechanical-registration'
import { assertCreatureTraitAcquisitionCatalogInvariants } from './creature/registrations/creature-trait-acquisition-catalog-invariants'
import { registerFlatMonsterTraitMechanicals } from './creature/registrations/monster-trait-flat-mechanical-registrations'
import { registerSaveMechanicalDescriptors } from './lib/resolution/envelope-save/save-mechanical-descriptors-registration'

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
