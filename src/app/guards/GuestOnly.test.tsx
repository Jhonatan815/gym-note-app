import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { GuestOnly } from '@/app/guards/GuestOnly'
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

function renderGuestRoute(initialPath = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route
          path="/login"
          element={
            <GuestOnly>
              <p>Formulario de acceso</p>
            </GuestOnly>
          }
        />
        <Route path="/routine" element={<p>Rutina privada</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('GuestOnly', () => {
  it('shows a spinner while the session is pending', () => {
    mockSession({ isPending: true, data: null })

    renderGuestRoute()

    expect(
      screen.getByRole('status', { name: 'Comprobando sesión…' }),
    ).toBeVisible()
    expect(screen.queryByText('Formulario de acceso')).not.toBeInTheDocument()
  })

  it('renders the children when there is no session', () => {
    mockSession({ isPending: false, data: null })

    renderGuestRoute()

    expect(screen.getByText('Formulario de acceso')).toBeVisible()
  })

  it('redirects to /routine when there is a session', () => {
    mockSession({ isPending: false, data: session })

    renderGuestRoute()

    expect(screen.getByText('Rutina privada')).toBeVisible()
    expect(screen.queryByText('Formulario de acceso')).not.toBeInTheDocument()
  })
})
