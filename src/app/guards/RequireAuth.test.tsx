import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { RequireAuth } from '@/app/guards/RequireAuth'
import { useAuthSession } from '@/features/auth/hooks/useAuthSession'
import type { AuthSession } from '@/features/auth/types/auth'

vi.mock('@/features/auth/hooks/useAuthSession', () => ({
  useAuthSession: vi.fn(),
}))

const useAuthSessionMock = vi.mocked(useAuthSession)

const session: AuthSession = {
  user: { id: 'user-1', email: 'persona@example.com' },
}

function mockSession(state: {
  isPending: boolean
  data: AuthSession | null
}) {
  useAuthSessionMock.mockReturnValue(
    state as unknown as ReturnType<typeof useAuthSession>,
  )
}

function renderGuardedRoute(initialPath = '/routine') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route
          path="/routine"
          element={
            <RequireAuth>
              <p>Contenido privado</p>
            </RequireAuth>
          }
        />
        <Route path="/login" element={<p>Pantalla de acceso</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireAuth', () => {
  it('shows a spinner while the session is pending', () => {
    mockSession({ isPending: true, data: null })

    renderGuardedRoute()

    expect(
      screen.getByRole('status', { name: 'Comprobando sesión…' }),
    ).toBeVisible()
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument()
  })

  it('redirects to /login when there is no session', () => {
    mockSession({ isPending: false, data: null })

    renderGuardedRoute()

    expect(screen.getByText('Pantalla de acceso')).toBeVisible()
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument()
  })

  it('renders the children when there is a session', () => {
    mockSession({ isPending: false, data: session })

    renderGuardedRoute()

    expect(screen.getByText('Contenido privado')).toBeVisible()
  })
})
