export class AuthRequiredError extends Error {
  constructor(message = 'La sesión no está disponible') {
    super(message)
    this.name = 'AuthRequiredError'
  }
}
