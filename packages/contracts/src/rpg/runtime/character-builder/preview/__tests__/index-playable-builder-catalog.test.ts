import { describe, expect, it } from 'vitest'

import {
  builderTestContext,
  championSubclass,
  fighterClass,
} from '../../__tests__/fixtures/test-fixtures'
import { indexPlayableBuilderCatalog } from '../index-playable-builder-catalog'
import { resolvePlayableBuilderContent } from '../resolve-playable-builder-content'

describe('indexPlayableBuilderCatalog', () => {
  it('indexes resolver output without applying a second policy filter', () => {
    const playable = resolvePlayableBuilderContent(builderTestContext)
    const index = indexPlayableBuilderCatalog(builderTestContext)

    expect([...index.classes.keys()].sort()).toEqual(playable.classes.map(({ id }) => id).sort())
    expect([...index.species.keys()].sort()).toEqual(playable.species.map(({ id }) => id).sort())
    expect([...index.subclasses.keys()].sort()).toEqual(
      playable.subclasses.map(({ id }) => id).sort(),
    )
    expect(index.subclasses.get(championSubclass.id)).toEqual(championSubclass)
    expect(playable.subclasses.map((row) => row.id)).toEqual([championSubclass.id])
    expect(playable.subclasses.every((row) => row.classId === fighterClass.id)).toBe(true)
    expect(index.skillProficiencies).toBe(builderTestContext.catalog.skillProficiencies)
    expect(index.languages).toBe(builderTestContext.catalog.languages)
  })
})
