import { byDeckOrder, FEATURED_SLUG } from './deckOrder'

const project = (slug: string, created_at: string) => ({ slug, created_at })

describe('byDeckOrder', () => {
  it('puts the featured project first, then the oldest', () => {
    const newestFirst = [
      project('newest', '2026-12-01'),
      project(FEATURED_SLUG, '2026-11-01'),
      project('oldest', '2026-10-01'),
    ]

    expect(newestFirst.sort(byDeckOrder).map(({ slug }) => slug)).toEqual([
      FEATURED_SLUG,
      'oldest',
      'newest',
    ])
  })
})
