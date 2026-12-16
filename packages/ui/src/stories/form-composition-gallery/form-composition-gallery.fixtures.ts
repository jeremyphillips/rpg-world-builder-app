import { arrayFixtures } from './fixtures/array.fixtures'
import { headingFixtures } from './fixtures/heading.fixtures'
import { messageFixtures } from './fixtures/message.fixtures'
import { namingFixtures } from './fixtures/naming.fixtures'
import { participationFixtures } from './fixtures/participation.fixtures'
import type { GalleryFixtureSpec } from './fixtures/shared'
import { transitionFixtures } from './fixtures/transition.fixtures'

export type { GalleryFixtureGroup, GalleryFixtureSpec } from './fixtures/shared'

export const FORM_COMPOSITION_GALLERY_FIXTURES: readonly GalleryFixtureSpec[] = [
  ...headingFixtures,
  ...arrayFixtures,
  ...namingFixtures,
  ...participationFixtures,
  ...messageFixtures,
  ...transitionFixtures,
]
