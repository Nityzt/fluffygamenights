import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { categories } from '../../../mocks/db'
import { renderWithProviders } from '../../../test/render'

const firstCardName = () =>
  within(screen.getAllByRole('article')[0]).getByRole('heading').textContent

describe('CatalogPage', () => {
  it('lists the 23 active games and an "All games" heading', async () => {
    renderWithProviders({ route: '/catalog' })
    expect(await screen.findByText('23 games')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'All games' })).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(12) // first page
  })

  it('sorts by price low to high with the cheapest game first', async () => {
    const user = userEvent.setup()
    const { router } = renderWithProviders({ route: '/catalog' })
    await screen.findByText('23 games')
    await user.selectOptions(screen.getByLabelText('Sort by'), 'Price low→high')
    await waitFor(() => expect(firstCardName()).toBe('Uno'))
    expect(router.state.location.search).toContain('sort=price_asc')
  })

  it('narrows results when a category is chosen', async () => {
    const user = userEvent.setup()
    renderWithProviders({ route: '/catalog' })
    await screen.findByText('23 games')
    const strategy = categories().find((c) => c.slug === 'strategy')!
    await user.click(await screen.findByRole('button', { name: /^Strategy/ }))
    expect(await screen.findByText(`${strategy.count} games`)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Strategy' })).toBeInTheDocument()
  })

  it('shows the empty state for no matches and restores results on Clear filters', async () => {
    const user = userEvent.setup()
    renderWithProviders({ route: '/catalog?q=zzzznothing' })
    expect(await screen.findByText('No games match')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Results for "zzzznothing"' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(await screen.findByText('23 games')).toBeInTheDocument()
  })

  it('falls back to the default sort for an invalid sort value', async () => {
    renderWithProviders({ route: '/catalog?sort=bogus' })
    await screen.findByText('23 games')
    expect(screen.getByLabelText('Sort by')).toHaveValue('name_asc')
  })

  it('header search debounces and navigates to /catalog?q=', async () => {
    const user = userEvent.setup()
    const { router } = renderWithProviders({ route: '/' })
    await user.type(screen.getByRole('searchbox', { name: 'Search games' }), 'catan')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Results for "catan"' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/catalog')
    expect(router.state.location.search).toBe('?q=catan')
  })
})
