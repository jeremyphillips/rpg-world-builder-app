/**
 * @vitest-environment node
 */
import { describe, it } from 'vitest'

import { Button } from '../button.client'

describe('button contract JSX types', () => {
  it('rejects omitted variant', () => {
    // @ts-expect-error variant is required
    ;<Button>Save</Button>
  })

  it('rejects legacy default variant', () => {
    // @ts-expect-error default is not a supported appearance
    ;<Button variant="default">Save</Button>
  })

  it('rejects legacy link variant', () => {
    // @ts-expect-error link is not a supported appearance
    ;<Button variant="link">Save</Button>
  })

  it('rejects invalid size literals', () => {
    // @ts-expect-error icon is not a supported size
    ;<Button variant="primary" size="icon">
      Save
    </Button>
  })
})
