import { render, screen, fireEvent } from '@testing-library/react'
import { test, expect, vi } from 'vitest'
import { MemoryRouter, Routes, Route } from 'react-router'
import { Letters } from '../../src/features/home/Letters'
import { featured } from '../../src/features/home/board'
vi.mock('../../src/services/Board', () => ({
  useBoard: () => ({ wishes: featured, mine: [], saved: [] }),
}))
test('pre-loved letters offer the item without money controls', () => {
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Letters filter="Pre-loved" choose={vi.fn()} />} />
        <Route path="/wish/seed2" element={<p>Boot details</p>} />
      </Routes>
    </MemoryRouter>,
  )
  expect(screen.queryByRole('progressbar')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Winter boots' }))
  expect(screen.getByText('Boot details')).toBeTruthy()
})
