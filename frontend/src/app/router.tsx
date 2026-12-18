import { createBrowserRouter, type RouteObject } from 'react-router'
import { CatalogPage } from '../features/catalog/pages/CatalogPage'
import { HomePage } from '../features/catalog/pages/HomePage'
import { ProductPage } from '../features/catalog/pages/ProductPage'
import { AdminLayout } from '../features/admin/AdminLayout'
import { AdminOrderPage } from '../features/admin/pages/AdminOrderPage'
import { CustomerPage } from '../features/admin/pages/CustomerPage'
import { CustomersPage } from '../features/admin/pages/CustomersPage'
import { InventoryPage } from '../features/admin/pages/InventoryPage'
import { SalesPage } from '../features/admin/pages/SalesPage'
import { RequireAdmin } from '../features/auth/components/RequireAdmin'
import { RequireAuth } from '../features/auth/components/RequireAuth'
import { LoginPage } from '../features/auth/pages/LoginPage'
import { OrderDetailPage } from '../features/auth/pages/OrderDetailPage'
import { ProfilePage } from '../features/auth/pages/ProfilePage'
import { RegisterPage } from '../features/auth/pages/RegisterPage'
import { CartPage } from '../features/cart/pages/CartPage'
import { CheckoutPage } from '../features/cart/pages/CheckoutPage'
import { ConfirmationPage } from '../features/cart/pages/ConfirmationPage'
import { AppShell } from './AppShell'
import { NotFoundPage } from './NotFoundPage'

/** Route config for the browser router. */
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'catalog', element: <CatalogPage /> },
      { path: 'products/:id', element: <ProductPage /> },
      { path: 'cart', element: <CartPage /> },
      { path: 'checkout', element: <CheckoutPage /> },
      {
        path: 'checkout/confirmation/:orderId',
        element: (
          <RequireAuth>
            <ConfirmationPage />
          </RequireAuth>
        ),
      },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      {
        path: 'account',
        element: (
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        ),
      },
      {
        path: 'account/orders/:id',
        element: (
          <RequireAuth>
            <OrderDetailPage />
          </RequireAuth>
        ),
      },
      {
        path: 'admin',
        element: (
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        ),
        children: [
          {
            index: true,
            // The charts library is large, so the dashboard loads on demand.
            lazy: async () => ({
              Component: (await import('../features/admin/pages/DashboardPage')).DashboardPage,
            }),
          },
          { path: 'sales', element: <SalesPage /> },
          { path: 'orders/:id', element: <AdminOrderPage /> },
          { path: 'customers', element: <CustomersPage /> },
          { path: 'customers/:id', element: <CustomerPage /> },
          { path: 'inventory', element: <InventoryPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
