/**
 * Single load order for mechanical definitions. Naming reads the registry only;
 * definition modules must not import naming or facing.
 */
import './creature/traits/light-sensitivity-family-registrations'
import './creature/traits/creature-trait-template-mechanical-registrations'
import './creature/monster-trait-preset-family-registrations'
import './creature/monster-trait-mechanical-registrations'
import './action/action-preset-family-registrations'
import './action/action-mechanical-definition-registrations'
