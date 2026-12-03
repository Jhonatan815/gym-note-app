import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { TextField } from '@/common/components/TextField'

describe('TextField', () => {
  it('associates label, value and accessible error', async () => {
    const user = userEvent.setup()
    render(<TextField label="Email" />)

    const input = screen.getByLabelText('Email')
    await user.type(input, 'persona@example.com')

    expect(input).toHaveValue('persona@example.com')
  })

  it('describes the error and marks the input invalid', () => {
    render(<TextField label="Email" error="Email inválido" />)

    expect(screen.getByLabelText('Email')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Email inválido')
  })

  it('forwards native input props', () => {
    render(<TextField label="Peso" inputMode="decimal" placeholder="kg" />)

    const input = screen.getByLabelText('Peso')
    expect(input).toHaveAttribute('inputmode', 'decimal')
    expect(input).toHaveAttribute('placeholder', 'kg')
  })
})
