import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { hasDirty, markDirty, resetDirty } from '@/common/lib/dirty-state'
import { SignOutButton } from '@/features/auth/components/SignOutButton'
import { useSignOut } from '@/features/auth/hooks/useSignOut'

vi.mock('@/features/auth/hooks/useSignOut', () => ({
  useSignOut: vi.fn(),
}))

const useSignOutMock = vi.mocked(useSignOut)
const mutate = vi.fn()

type SignOutState = {
  isPending?: boolean
  error?: Error | null
}

function mockSignOut(state: SignOutState = {}) {
  useSignOutMock.mockReturnValue({
    mutate,
    isPending: state.isPending ?? false,
    error: state.error ?? null,
  } as unknown as ReturnType<typeof useSignOut>)
}

function renderSignOutButton() {
  return render(
    <MemoryRouter initialEntries={['/routine']}>
      <Routes>
        <Route path="/routine" element={<SignOutButton />} />
        <Route path="/login" element={<p>Pantalla de acceso</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  mutate.mockReset()
  resetDirty()
})

describe('SignOutButton', () => {
  it('signs out and navigates to /login', async () => {
    const user = userEvent.setup()
    mockSignOut()
    mutate.mockImplementation((_variables, options) => {
      options?.onSettled?.()
    })

    renderSignOutButton()
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(mutate).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Pantalla de acceso')).toBeVisible()
  })

  it('shows the loading state while signing out', () => {
    mockSignOut({ isPending: true })

    renderSignOutButton()

    expect(
      screen.getByRole('button', { name: 'Cerrando sesión…' }),
    ).toBeDisabled()
  })

  it('shows an error without leaving private content behind', () => {
    mockSignOut({ error: new Error('sin red') })

    renderSignOutButton()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo cerrar sesión. Inténtalo de nuevo.',
    )
  })

  it('asks for confirmation when there are unsaved changes', async () => {
    const user = userEvent.setup()
    mockSignOut()
    markDirty('exercise-1:1')

    renderSignOutButton()
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(screen.getByRole('alertdialog')).toBeVisible()
    expect(screen.getByText('Tienes cambios sin guardar')).toBeVisible()
    expect(mutate).not.toHaveBeenCalled()
  })

  it('keeps the session and drafts when the confirmation is cancelled', async () => {
    const user = userEvent.setup()
    mockSignOut()
    markDirty('exercise-1:1')

    renderSignOutButton()
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()
    expect(hasDirty()).toBe(true)
  })

  it('discards drafts and signs out when confirmed', async () => {
    const user = userEvent.setup()
    mockSignOut()
    mutate.mockImplementation((_variables, options) => {
      options?.onSettled?.()
    })
    markDirty('exercise-1:1')

    renderSignOutButton()
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    await user.click(
      screen.getByRole('button', { name: 'Descartar y salir' }),
    )

    expect(mutate).toHaveBeenCalledTimes(1)
    expect(hasDirty()).toBe(false)
    expect(screen.getByText('Pantalla de acceso')).toBeVisible()
  })
})
