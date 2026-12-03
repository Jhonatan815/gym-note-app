import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { LoginForm } from '@/features/auth/components/LoginForm'
import { useSignIn } from '@/features/auth/hooks/useSignIn'
import { AuthError } from '@/features/auth/types/auth'

vi.mock('@/features/auth/hooks/useSignIn', () => ({
  useSignIn: vi.fn(),
}))

const useSignInMock = vi.mocked(useSignIn)
const mutate = vi.fn()

type SignInState = {
  isPending?: boolean
  error?: Error | null
}

function mockSignIn(state: SignInState = {}) {
  useSignInMock.mockReturnValue({
    mutate,
    isPending: state.isPending ?? false,
    error: state.error ?? null,
  } as unknown as ReturnType<typeof useSignIn>)
}

function renderLoginForm(initialEntry = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/login" element={<LoginForm />} />
        <Route path="/routine" element={<p>Rutina privada</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  mutate.mockReset()
})

describe('LoginForm', () => {
  it('rejects an empty form without calling the API', async () => {
    const user = userEvent.setup()
    mockSignIn()

    renderLoginForm()
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(screen.getByText('Introduce un email válido')).toBeVisible()
    expect(screen.getByText('Introduce tu contraseña')).toBeVisible()
    expect(mutate).not.toHaveBeenCalled()
  })

  it('rejects an invalid email', async () => {
    const user = userEvent.setup()
    mockSignIn()

    renderLoginForm()
    await user.type(screen.getByLabelText('Email'), 'no-es-un-email')
    await user.type(screen.getByLabelText('Contraseña'), 'secreto')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(screen.getByText('Introduce un email válido')).toBeVisible()
    expect(mutate).not.toHaveBeenCalled()
  })

  it('sends trimmed credentials and redirects on success', async () => {
    const user = userEvent.setup()
    mockSignIn()
    mutate.mockImplementation((_variables, options) => {
      options?.onSuccess?.()
    })

    renderLoginForm()
    await user.type(
      screen.getByLabelText('Email'),
      '  persona@example.com  ',
    )
    await user.type(screen.getByLabelText('Contraseña'), 'secreto')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(mutate).toHaveBeenCalledWith(
      { email: 'persona@example.com', password: 'secreto' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    await waitFor(() =>
      expect(screen.getByText('Rutina privada')).toBeVisible(),
    )
  })

  it('shows the loading state while signing in', () => {
    mockSignIn({ isPending: true })

    renderLoginForm()

    const button = screen.getByRole('button', { name: 'Entrando…' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })

  it('shows a safe generic message when sign in fails', () => {
    mockSignIn({
      error: new AuthError(
        'invalid_credentials',
        'Email o contraseña incorrectos',
      ),
    })

    renderLoginForm()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Email o contraseña incorrectos',
    )
    expect(screen.getByLabelText('Email')).toBeVisible()
  })
})
