import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../../test/render'

describe('ProductPage', () => {
  it('shows details, stock remaining and sets the document title', async () => {
    renderWithProviders({ route: '/products/19' })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Gloomhaven: Jaws of the Lion' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Only 3 left')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /^Complexity \d of 5$/ })).toBeInTheDocument()
    expect(document.title).toBe('Gloomhaven: Jaws of the Lion · fluffygamenights')
  })

  it('does not let the stepper exceed stock', async () => {
    const user = userEvent.setup()
    renderWithProviders({ route: '/products/19' })
    const qty = await screen.findByRole('spinbutton', { name: 'Quantity' })
    const plus = screen.getByRole('button', { name: 'Increase quantity' })
    await user.click(plus)
    await user.click(plus)
    expect(qty).toHaveValue(3)
    expect(plus).toBeDisabled()
    await user.click(plus)
    expect(qty).toHaveValue(3)
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeEnabled()
  })

  it('adds to cart and confirms', async () => {
    const user = userEvent.setup()
    renderWithProviders({ route: '/products/19' })
    await user.click(await screen.findByRole('button', { name: 'Increase quantity' }))
    await user.click(screen.getByRole('button', { name: 'Add to cart' }))
    expect(
      await screen.findByText('Added 2 × Gloomhaven: Jaws of the Lion to cart'),
    ).toBeInTheDocument()
  })

  it('disables Add to cart when out of stock', async () => {
    renderWithProviders({ route: '/products/13' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Jaipur' })).toBeInTheDocument()
    expect(screen.getAllByText('Out of stock').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Add to cart' })).toBeDisabled()
  })

  it('shows not-found for an unknown id', async () => {
    renderWithProviders({ route: '/products/9999' })
    expect(await screen.findByText('Page not found')).toBeInTheDocument()
  })
})
