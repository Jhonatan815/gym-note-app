import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { StatusMessage } from '@/common/components/StatusMessage'

describe('StatusMessage', () => {
  it('uses status for neutral feedback and alert for errors', () => {
    const { rerender } = render(<StatusMessage>Guardado</StatusMessage>)
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')

    rerender(<StatusMessage tone="error">Error</StatusMessage>)
    expect(screen.getByRole('alert')).toHaveTextContent('Error')
  })

  it('announces success as a polite status', () => {
    render(<StatusMessage tone="success">Guardado</StatusMessage>)

    const message = screen.getByRole('status')
    expect(message).toHaveAttribute('aria-live', 'polite')
    expect(message).toHaveTextContent('Guardado')
  })
})
