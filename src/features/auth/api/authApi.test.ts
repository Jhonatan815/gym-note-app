import { beforeEach, describe, expect, it, vi } from 'vitest'

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChange: vi.fn(),
}))

vi.mock('@/common/supabase/client', () => ({
  supabase: {
    auth: authMock,
  },
}))

import {
  getSession,
  signInWithPassword,
  signOut,
  subscribeToAuthChanges,
} from '@/features/auth/api/authApi'
import { AuthError } from '@/features/auth/types/auth'

const session = {
  user: {
    id: 'user-1',
    email: 'persona@example.com',
  },
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('authApi', () => {
  it('returns null when there is no session', async () => {
    authMock.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    })

    await expect(getSession()).resolves.toBeNull()
  })

  it('maps the Supabase session to the domain session', async () => {
    authMock.getSession.mockResolvedValue({
      data: { session },
      error: null,
    })

    await expect(getSession()).resolves.toEqual({
      user: { id: 'user-1', email: 'persona@example.com' },
    })
  })

  it('signs in with email and password', async () => {
    authMock.signInWithPassword.mockResolvedValue({
      data: { session },
      error: null,
    })

    await expect(
      signInWithPassword({
        email: 'persona@example.com',
        password: 'secreto',
      }),
    ).resolves.toEqual({
      user: { id: 'user-1', email: 'persona@example.com' },
    })
    expect(authMock.signInWithPassword).toHaveBeenCalledWith({
      email: 'persona@example.com',
      password: 'secreto',
    })
  })

  it('maps invalid credentials to a safe message', async () => {
    authMock.signInWithPassword.mockResolvedValue({
      data: { session: null },
      error: { message: 'Invalid login credentials', status: 400 },
    })

    await expect(
      signInWithPassword({ email: 'persona@example.com', password: 'mala' }),
    ).rejects.toMatchObject({
      code: 'invalid_credentials',
      message: 'Email o contraseña incorrectos',
    })
  })

  it('maps network failures to a connection message', async () => {
    authMock.signInWithPassword.mockResolvedValue({
      data: { session: null },
      error: { message: 'Failed to fetch', status: 0 },
    })

    await expect(
      signInWithPassword({ email: 'persona@example.com', password: 'secreto' }),
    ).rejects.toMatchObject({
      code: 'network',
      message:
        'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.',
    })
  })

  it('throws an AuthError when getSession fails', async () => {
    authMock.getSession.mockResolvedValue({
      data: { session: null },
      error: { message: 'unexpected' },
    })

    await expect(getSession()).rejects.toBeInstanceOf(AuthError)
  })

  it('signs out through Supabase', async () => {
    authMock.signOut.mockResolvedValue({ error: null })

    await expect(signOut()).resolves.toBeUndefined()
    expect(authMock.signOut).toHaveBeenCalledTimes(1)
  })

  it('subscribes and returns an unsubscribe function', () => {
    const unsubscribe = vi.fn()
    authMock.onAuthStateChange.mockImplementation(
      (listener: (event: string, nextSession: unknown) => void) => {
        listener('SIGNED_IN', session)
        return { data: { subscription: { unsubscribe } } }
      },
    )
    const onSession = vi.fn()

    const stop = subscribeToAuthChanges(onSession)

    expect(onSession).toHaveBeenCalledWith({
      user: { id: 'user-1', email: 'persona@example.com' },
    })
    stop()
    expect(unsubscribe).toHaveBeenCalledTimes(1)
  })
})
