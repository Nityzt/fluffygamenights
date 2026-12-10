import { screen } from '@testing-library/react'
import { renderWithProviders } from '../../../test/render'

describe('HomePage', () => {
  it('shows the CTA, 8 bestsellers and category tiles linking to the catalog', async () => {
    renderWithProviders({ route: '/' })
    expect(screen.getByRole('link', { name: 'Browse all games' })).toHaveAttribute(
      'href',
      '/catalog',
    )
    expect(await screen.findAllByRole('article')).toHaveLength(8)
    const tile = await screen.findByRole('link', { name: /^Strategy/ })
    expect(tile).toHaveAttribute('href', '/catalog?category=strategy')
  })
})
