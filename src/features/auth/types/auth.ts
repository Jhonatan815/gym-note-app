export type AuthUser = {
  id: string
  email: string
}

export type AuthSession = {
  user: AuthUser
}

export type AuthCredentials = {
  email: string
  password: string
}

export type AuthErrorCode = 'invalid_credentials' | 'network' | 'unknown'

export class AuthError extends Error {
  readonly code: AuthErrorCode

  constructor(code: AuthErrorCode, message: string) {
    super(message)
    this.name = 'AuthError'
    this.code = code
  }
}
