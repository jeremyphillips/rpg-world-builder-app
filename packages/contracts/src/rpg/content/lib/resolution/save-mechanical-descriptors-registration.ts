import { registerSaveMechanicalDescriptor } from './save-mechanical-descriptor'

/** Registers envelope save descriptors after mechanical families load (avoids import cycles). */
export function registerSaveMechanicalDescriptors(): void {
  registerSaveMechanicalDescriptor({
    namespace: 'monster-action',
    definitionId: 'save',
    presentation: 'envelope',
    targeting: 'segmented',
    bindingPrefix: 'resolution',
    subjectNoun: 'monster',
  })
  registerSaveMechanicalDescriptor({
    namespace: 'monster-action',
    definitionId: 'save',
    familyId: 'breath-weapon',
    presentation: 'envelope',
    targeting: 'area-from-self',
    bindingPrefix: 'resolution',
    subjectNoun: 'monster',
  })
  registerSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'death-burst',
    familyId: 'death-burst',
    presentation: 'envelope',
    targeting: 'area-from-self',
    bindingPrefix: 'save',
    subjectNoun: 'creature',
  })
  registerSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'fear-aura',
    presentation: 'locked-sentence',
    targeting: 'segmented',
    bindingPrefix: 'save',
    subjectNoun: 'creature',
  })
  registerSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'stench',
    presentation: 'locked-sentence',
    targeting: 'segmented',
    bindingPrefix: 'save',
    subjectNoun: 'creature',
  })
}
