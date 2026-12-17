import { render, screen, fireEvent } from '@testing-library/react'
import { test, expect, vi } from 'vitest'
import { Letters } from '../../src/features/home/Letters'

test('pre-loved letters offer the item without money controls', () => {
  const read = vi.fn()
  render(<Letters filter="Pre-loved" choose={vi.fn()} read={read} save={vi.fn()} />)
  expect(screen.queryByRole('progressbar')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Winter boots' }))
  expect(read).toHaveBeenCalledWith(expect.objectContaining({ id: 'seed2' }))
})
