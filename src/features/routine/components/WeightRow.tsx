import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/common/components/Button'
import { StatusMessage } from '@/common/components/StatusMessage'
import { TextField } from '@/common/components/TextField'
import {
  clearDirty,
  dirtyKey,
  markDirty,
} from '@/common/lib/dirty-state'
import { AuthRequiredError } from '@/common/lib/errors'
import { formatShortDate } from '@/common/lib/date'
import { formatWeight, parseWeightInput } from '@/common/lib/weight'
import type { WeightParseError } from '@/common/lib/weight'
import { useDeleteWeight } from '@/features/routine/hooks/useDeleteWeight'
import { useSaveWeight } from '@/features/routine/hooks/useSaveWeight'
import type {
  PreviousWeight,
  WeightLog,
} from '@/features/routine/types/routine'

type WeightRowProps = {
  exerciseId: string
  setNumber: number
  targetSets: number
  todayLog?: WeightLog | undefined
  previous?: PreviousWeight | undefined
  dayId: string
  date: string
}

const validationMessages: Record<WeightParseError, string> = {
  empty: 'Introduce un peso antes de guardar.',
  format: 'Introduce un número válido, por ejemplo 42,5.',
  negative: 'El peso no puede ser negativo.',
  precision: 'Usa como máximo dos decimales.',
}

export function WeightRow({
  exerciseId,
  setNumber,
  targetSets,
  todayLog,
  previous,
  dayId,
}: WeightRowProps) {
  const savedValue = todayLog ? formatWeight(todayLog.weightKg) : ''
  const key = dirtyKey(exerciseId, setNumber)
  const [draft, setDraft] = useState(savedValue)
  const [isDirty, setIsDirty] = useState(false)
  const lastSavedValue = useRef(savedValue)
  const [validationError, setValidationError] = useState<string | null>(null)
  const saveWeight = useSaveWeight(dayId)
  const deleteWeight = useDeleteWeight(dayId)
  const navigate = useNavigate()

  useEffect(() => {
    if (!isDirty && savedValue !== lastSavedValue.current) {
      setDraft(savedValue)
      lastSavedValue.current = savedValue
    }
  }, [savedValue, isDirty])

  useEffect(() => {
    if (
      saveWeight.error instanceof AuthRequiredError ||
      deleteWeight.error instanceof AuthRequiredError
    ) {
      navigate('/login', {
        replace: true,
        state: { from: '/routine' },
      })
    }
  }, [deleteWeight.error, navigate, saveWeight.error])

  function updateDirtyState(nextDraft: string) {
    const nextIsDirty = nextDraft !== savedValue
    setIsDirty(nextIsDirty)

    if (nextIsDirty) {
      markDirty(key)
    } else {
      clearDirty(key)
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const nextDraft = event.target.value
    setDraft(nextDraft)
    setValidationError(null)
    updateDirtyState(nextDraft)
  }

  function handleSave() {
    const parsed = parseWeightInput(draft)

    if (!parsed.ok) {
      setValidationError(validationMessages[parsed.error])
      return
    }

    setValidationError(null)
    saveWeight.mutate(
      {
        exerciseId,
        setNumber,
        weightKg: parsed.value,
      },
      {
        onSuccess: (log) => {
          setDraft(formatWeight(log.weightKg))
          setIsDirty(false)
          clearDirty(key)
        },
      },
    )
  }

  function handleDelete() {
    deleteWeight.mutate(
      { exerciseId, setNumber },
      {
        onSuccess: () => {
          setDraft('')
          setIsDirty(false)
          clearDirty(key)
          setValidationError(null)
        },
      },
    )
  }

  const isSaving = saveWeight.isPending
  const isDeleting = deleteWeight.isPending
  const saveError =
    saveWeight.error && !(saveWeight.error instanceof AuthRequiredError)
      ? saveWeight.error
      : null
  const deleteError =
    deleteWeight.error && !(deleteWeight.error instanceof AuthRequiredError)
      ? deleteWeight.error
      : null

  return (
    <div className="flex flex-col gap-2 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-content">
          Serie {setNumber}
          {targetSets > 0 ? (
            <span className="font-normal text-content-muted">
              {' '}
              de {targetSets}
            </span>
          ) : null}
        </p>
        {previous ? (
          <p className="text-right text-xs text-content-muted">
            Último: {formatWeight(previous.weightKg)} kg ·{' '}
            {formatShortDate(previous.loggedDate)}
          </p>
        ) : (
          <p className="text-right text-xs text-content-muted">
            Sin registro previo
          </p>
        )}
      </div>

      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <TextField
            label={`Peso serie ${setNumber}`}
            value={draft}
            onChange={handleChange}
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            placeholder="kg"
          />
        </div>
        <div className="flex flex-col gap-2 pt-7">
          <Button onClick={handleSave} isLoading={isSaving}>
            {isSaving ? 'Guardando…' : 'Guardar'}
          </Button>
          {todayLog ? (
            <Button
              variant="ghost"
              onClick={handleDelete}
              isLoading={isDeleting}
            >
              {isDeleting ? 'Eliminando…' : 'Eliminar'}
            </Button>
          ) : null}
        </div>
      </div>

      {validationError ? (
        <StatusMessage tone="error">{validationError}</StatusMessage>
      ) : null}
      {saveError ? (
        <StatusMessage tone="error">
          No se pudo guardar. Revisa la conexión y reintenta.
        </StatusMessage>
      ) : null}
      {deleteError ? (
        <StatusMessage tone="error">
          No se pudo eliminar. Revisa la conexión y reintenta.
        </StatusMessage>
      ) : null}
      {saveWeight.isSuccess && !isDirty ? (
        <StatusMessage tone="success">Guardado</StatusMessage>
      ) : null}
      {deleteWeight.isSuccess && !isDirty ? (
        <StatusMessage tone="success">Eliminado</StatusMessage>
      ) : null}
    </div>
  )
}
