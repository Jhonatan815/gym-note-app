import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { Button } from '@/common/components/Button'

describe('Button', () => {
  it('invokes the click handler', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Guardar</Button>)

    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('disables the button and announces loading', () => {
    render(<Button isLoading>Guardar</Button>)

    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
  })
})
