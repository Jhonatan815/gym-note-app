import { SignOutButton } from '@/features/auth/components/SignOutButton'
import { RoutineView } from '@/features/routine/components/RoutineView'

export function RoutinePage() {
  return (
    <main className="min-h-svh bg-surface">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
              Gym Note
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-content">
              Mi rutina
            </h1>
          </div>
          <SignOutButton />
        </header>
        <RoutineView />
      </div>
    </main>
  )
}
