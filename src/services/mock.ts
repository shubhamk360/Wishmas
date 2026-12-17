import { demo } from './fixtures'
import { blank, expire, reveal } from './delivery'
import { credentials, profileSchema, type Adapter } from './contracts'
import { apply, initial, snapshot, type Records } from './rules'

interface Store extends Records {
  accounts: Record<string, { id: string; salt: string; hash: string }>
  sessions: Record<string, { user: string; until: number }>
}
const key = 'wishmas-demo-v3'
const opened = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open(key, 1)
  request.onupgradeneeded = () => request.result.createObjectStore('board')
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
const channel = new BroadcastChannel(key)
async function access<T>(write: boolean, run: (db: Store) => T): Promise<T> {
  const db = await opened
  return new Promise((resolve, reject) => {
    const tx = db.transaction('board', write ? 'readwrite' : 'readonly')
    const store = tx.objectStore('board')
    const request = store.get(1)
    let result: T
    request.onsuccess = () => {
      try {
        const data: Store = request.result ?? { ...initial(), accounts: {}, sessions: {} }
        if (!data.grants) Object.assign(data, blank())
        demo(data)
        expire(data)
        result = run(data)
        if (write) store.put(data, 1)
      } catch (error) {
        reject(error)
        tx.abort()
      }
    }
    tx.onabort = () => reject(tx.error ?? Error('Could not save your change.'))
    tx.oncomplete = () => {
      if (write) channel.postMessage('refresh')
      resolve(result)
    }
  })
}
async function digest(password: string, salt: string) {
  const enc = new TextEncoder()
  const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), hash: 'SHA-256', iterations: 600000 },
    material,
    256,
  )
  return Array.from(new Uint8Array(bits)).join('-')
}
const ready = access(true, () => undefined)
const token = () => sessionStorage.getItem(key) ?? localStorage.getItem(key) ?? ''
function identity(db: Store) {
  const session = db.sessions[token()]
  return session && session.until > Date.now() ? session.user : ''
}
export const mock: Adapter = {
  delivery: (id) => access(false, (db) => reveal(db, identity(db), id)),
  ...(import.meta.env.DEV
    ? {
        demo: async (role: 'rahul' | 'priya') => {
          const id = crypto.randomUUID()
          await access(true, (db) => {
            db.sessions[id] = { user: 'demo-' + role, until: Date.now() + 28800000 }
          })
          sessionStorage.setItem(key, id)
        },
        reset: () =>
          access(true, (db) => {
            Object.assign(db, initial(), { accounts: {}, sessions: {} })
          }),
      }
    : {}),
  read: async () => {
    await ready
    return access(false, (db) => snapshot(db, identity(db)))
  },
  subscribe(refresh) {
    channel.addEventListener('message', refresh)
    return () => channel.removeEventListener('message', refresh)
  },
  async authenticate(input, registration, remember) {
    const { email, password } = credentials.parse(input)
    const account = await access(false, (db) => db.accounts[email])
    const salt = account?.salt ?? crypto.randomUUID()
    const hash = await digest(password, salt)
    const next = crypto.randomUUID()
    await access(true, (db) => {
      if (registration) {
        if (db.accounts[email]) throw Error('This email is already registered.')
        const id = crypto.randomUUID()
        db.accounts[email] = { id, salt, hash }
        db.profiles[id] = profileSchema.parse(registration)
      } else if (!account || hash !== account.hash) throw Error('Incorrect email or password.')
      for (const [id, s] of Object.entries(db.sessions))
        if (s.until <= Date.now()) delete db.sessions[id]
      db.sessions[next] = { user: db.accounts[email]!.id, until: Date.now() + 8 * 3600000 }
      sessionStorage.setItem(key, next)
      if (remember) localStorage.setItem(key, next)
    })
  },
  async logout() {
    const old = token()
    sessionStorage.setItem(key, '')
    if (localStorage.getItem(key) === old) localStorage.removeItem(key)
    await access(true, (db) => {
      delete db.sessions[old]
    })
  },
  execute: (a) => access(true, (db) => apply(db, identity(db), a)),
}
