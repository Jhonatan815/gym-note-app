import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { LoginPage } from '@/app/pages/LoginPage'
import { useSignIn } from '@/features/auth/hooks/useSignIn'
import { AuthError } from '@/features/auth/types/auth'

vi.mock('@/features/auth/hooks/useSignIn', () => ({
  useSignIn: vi.fn(),
}))

const useSignInMock = vi.mocked(useSignIn)
const mutate = vi.fn()

function mockSignIn(error: Error | null = null) {
  useSignInMock.mockReturnValue({
    mutate,
    isPending: false,
    error,
  } as unknown as ReturnType<typeof useSignIn>)
}

function renderLoginPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/routine" element={<p>Rutina privada</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  mutate.mockReset()
})

describe('LoginPage', () => {
  it('renders the branded login form', () => {
    mockSignIn()

    renderLoginPage()

    expect(
      screen.getByRole('heading', { name: 'Gym Note' }),
    ).toBeVisible()
    expect(screen.getByLabelText('Email')).toBeVisible()
    expect(screen.getByLabelText('Contraseña')).toBeVisible()
  })

  it('redirects after a successful login', async () => {
    const user = userEvent.setup()
    mockSignIn()
    mutate.mockImplementation((_variables, options) => {
      options?.onSuccess?.()
    })

    renderLoginPage()
    await user.type(screen.getByLabelText('Email'), 'persona@example.com')
    await user.type(screen.getByLabelText('Contraseña'), 'secreto')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() =>
      expect(screen.getByText('Rutina privada')).toBeVisible(),
    )
  })

  it('stays on /login when the credentials are rejected', async () => {
    const user = userEvent.setup()
    mockSignIn(
      new AuthError('invalid_credentials', 'Email o contraseña incorrectos'),
    )

    renderLoginPage()
    await user.type(screen.getByLabelText('Email'), 'persona@example.com')
    await user.type(screen.getByLabelText('Contraseña'), 'mala')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Email o contraseña incorrectos',
    )
    expect(screen.getByLabelText('Email')).toBeVisible()
    expect(screen.queryByText('Rutina privada')).not.toBeInTheDocument()
  })
})
