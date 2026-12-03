import { Dumbbell } from 'lucide-react'
import { LoginForm } from '@/features/auth/components/LoginForm'

export function LoginPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-surface px-4 py-8">
      <section className="w-full max-w-md rounded-card border border-border bg-surface-muted p-6 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600">
            <Dumbbell aria-hidden="true" className="size-6" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-content">
            Gym Note
          </h1>
          <p className="mt-1 text-sm text-content-muted">
            Inicia sesión para registrar tus entrenamientos.
          </p>
        </div>
        <LoginForm />
      </section>
    </main>
  )
}
