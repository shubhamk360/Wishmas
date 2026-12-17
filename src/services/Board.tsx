import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Adapter, Board } from './contracts'

const Context = createContext<(Board & { api: Adapter }) | null>(null)
export function useBoard() {
  const state = useContext(Context)
  if (!state) throw Error('Missing board')
  return state
}
export function Provider({ children, adapter }: { children: ReactNode; adapter: Adapter }) {
  const [data, set] = useState<Board>()
  const [failed, fail] = useState(false)
  const [api] = useState(() => {
    let seq = 0
    async function read() {
      const current = ++seq
      const data = await adapter.read()
      if (current === seq) set(data)
      return data
    }
    return {
      ...adapter,
      read,
      async execute(a) {
        try {
          return await adapter.execute(a)
        } finally {
          await read()
        }
      },
      async authenticate(...args) {
        await adapter.authenticate(...args)
        await read()
      },
      async logout() {
        await adapter.logout()
        await read()
      },
    } satisfies Adapter
  })
  useEffect(() => {
    const refresh = () => void api.read().catch(() => fail(true))
    refresh()
    const timer = window.setInterval(refresh, 30000)
    const stop = api.subscribe(refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      stop()
      window.removeEventListener('focus', refresh)
    }
  }, [api])
  if (failed)
    return (
      <main className="page">
        Could not load Christmas mail. Check the selected adapter and connection.{' '}
        <button onClick={() => location.reload()}>Retry</button>
      </main>
    )
  if (!data)
    return (
      <main className="page" role="status">
        Sorting the Christmas mail…
      </main>
    )
  return <Context.Provider value={{ ...data, api }}>{children}</Context.Provider>
}
