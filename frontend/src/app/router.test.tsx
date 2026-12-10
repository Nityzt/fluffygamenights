import { screen } from '@testing-library/react'
import { renderWithProviders } from '../test/render'

describe('app routes', () => {
  it('renders shell and home', async () => {
    renderWithProviders({ route: '/' })
    expect(await screen.findByRole('heading', { name: /game night/i })).toBeInTheDocument()
    expect(screen.getByText(/EECS 4413/)).toBeInTheDocument()
  })
  it('renders not-found for unknown paths', async () => {
    renderWithProviders({ route: '/nope' })
    expect(await screen.findByText('Page not found')).toBeInTheDocument()
  })
})
