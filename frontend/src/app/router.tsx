import { createBrowserRouter, type RouteObject } from 'react-router'
import { CatalogPage } from '../features/catalog/pages/CatalogPage'
import { HomePage } from '../features/catalog/pages/HomePage'
import { ProductPage } from '../features/catalog/pages/ProductPage'
import { AppShell } from './AppShell'
import { ComingSoon } from './ComingSoon'
import { NotFoundPage } from './NotFoundPage'

/** Route config, shared by the browser router and the memory router used in tests. */
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'catalog', element: <CatalogPage /> },
      { path: 'products/:id', element: <ProductPage /> },
      { path: 'cart', element: <ComingSoon title="Cart" /> },
      { path: 'login', element: <ComingSoon title="Sign in" /> },
      { path: 'register', element: <ComingSoon title="Create account" /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
