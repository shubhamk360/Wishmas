import { render, screen, cleanup } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { Provider, useBoard } from '../../src/services/Board'
import type { Adapter } from '../../src/services/contracts'
import { initial, snapshot } from '../../src/services/rules'

afterEach(cleanup)
function Profile() {
  const { api, profile } = useBoard()
  return (
    <button onClick={() => void api.read().catch(() => undefined)}>{profile?.name ?? 'Guest'}</button>
  )
}
test('an adapter failure hides previously visible private state without switching accounts', async () => {
  const state = initial()
  state.profiles.a = { name: 'Maya', city: 'Pune' }
  const read = vi
    .fn()
    .mockResolvedValueOnce(snapshot(state, 'a'))
    .mockRejectedValue(Error('expired session'))
  const adapter: Adapter = {
    read,
    subscribe: () => () => {},
    execute: vi.fn(),
    authenticate: vi.fn(),
    delivery: vi.fn(),
    logout: vi.fn(),
  }
  render(
    <Provider adapter={adapter}>
      <Profile />
    </Provider>,
  )
  const button = await screen.findByRole('button', { name: 'Maya' })
  button.click()
  await screen.findByText(/Could not load Christmas mail/)
  expect(screen.queryByText('Maya')).toBeNull()
  expect(screen.queryByText('Guest')).toBeNull()
  expect(screen.queryByText(/expired session/)).toBeNull()
  expect(adapter.authenticate).not.toHaveBeenCalled()
})
