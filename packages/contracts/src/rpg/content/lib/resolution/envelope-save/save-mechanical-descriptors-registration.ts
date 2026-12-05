import {
  CREATURE_AUTHORING_DC_MODES,
  registerSaveMechanicalDescriptor,
} from './save-mechanical-descriptor'

/** Registers envelope save descriptors after mechanical families load (avoids import cycles). */
export function registerSaveMechanicalDescriptors(): void {
  registerSaveMechanicalDescriptor({
    namespace: 'monster-action',
    definitionId: 'save',
    presentation: 'envelope',
    targeting: 'segmented',
    effects: 'damage-only',
    bindingPrefix: 'resolution',
    subjectNoun: 'monster',
    dcModes: CREATURE_AUTHORING_DC_MODES,
  })
  registerSaveMechanicalDescriptor({
    namespace: 'monster-action',
    definitionId: 'save',
    familyId: 'breath-weapon',
    presentation: 'envelope',
    targeting: 'area-from-self',
    effects: 'damage-only',
    bindingPrefix: 'resolution',
    subjectNoun: 'monster',
    dcModes: CREATURE_AUTHORING_DC_MODES,
  })
  registerSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'save',
    presentation: 'envelope',
    targeting: 'segmented',
    effects: 'damage-only',
    bindingPrefix: 'resolution',
    subjectNoun: 'creature',
    dcModes: CREATURE_AUTHORING_DC_MODES,
  })
  registerSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'death-burst',
    familyId: 'death-burst',
    presentation: 'envelope',
    targeting: 'area-from-self',
    effects: 'damage-only',
    bindingPrefix: 'resolution',
    subjectNoun: 'creature',
    dcModes: CREATURE_AUTHORING_DC_MODES,
  })
  registerSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'fear-aura',
    presentation: 'locked-sentence',
    targeting: 'segmented',
    effects: 'unrestricted',
    bindingPrefix: 'resolution',
    subjectNoun: 'creature',
  })
  registerSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'stench',
    presentation: 'locked-sentence',
    targeting: 'segmented',
    effects: 'unrestricted',
    bindingPrefix: 'resolution',
    subjectNoun: 'creature',
  })
}
