import { createBrowserRouter, Navigate } from 'react-router-dom'
import { GuestOnly, RequireAuth } from '@/app/guards/RequireAuth'
import { LoginPage } from '@/app/pages/LoginPage'
import { RoutinePage } from '@/app/pages/RoutinePage'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <GuestOnly>
        <LoginPage />
      </GuestOnly>
    ),
  },
  {
    path: '/routine',
    element: (
      <RequireAuth>
        <RoutinePage />
      </RequireAuth>
    ),
  },
  {
    path: '/',
    element: <Navigate to="/routine" replace />,
  },
  {
    path: '*',
    element: <Navigate to="/routine" replace />,
  },
])
