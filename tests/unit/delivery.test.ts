import { test, expect } from 'vitest'
import { apply, initial, snapshot } from '../../src/services/rules'
import { expire, reveal } from '../../src/services/delivery'
import { product, safeTracking } from '../../src/services/products'
import { surprisePool, treeSelection } from '../../src/features/home/board'
function setup() {
  const db = initial()
  for (const name of ['Ali', 'Bea', 'Cal']) db.profiles[name] = { name, city: 'Pune' }
  const id = apply(db, 'Ali', {
    kind: 'publish',
    letter: {
      title: 'Toy',
      url: 'https://www.amazon.in/dp/B012345678',
      photo: '',
      targetPaise: 10000,
      methods: ['direct', 'used', 'group'],
      category: 'Others',
      name: 'Ali',
      city: 'Pune',
      story: 'A train',
    },
  })
  const offer = {
    kind: 'offer',
    id,
    item: { condition: 'Unused', note: 'new', photo: '', method: 'direct', anonymous: true },
  } as const
  expect(() => apply(db, 'Ali', offer)).toThrow()
  for (const user of ['Cal', 'Bea']) apply(db, user, offer)
  const key = db.offers[0]!.id
  const address = { kind: 'address', op: 'save', label: 'Home', site: 'Hostel' } as const
  apply(db, 'Ali', address)
  const accept = {
    kind: 'decide',
    id: key,
    accept: true,
    consent: true,
    adult: true,
    site: 'Hostel',
    label: 'Home',
  } as const
  const give = {
    kind: 'give',
    id,
    version: 3,
    key: 'gift',
    amount: 100,
    message: '',
    anonymous: true,
  } as const
  return { db, key, accept, address, give, id }
}
test('consent, immutable snapshot, participant isolation, race, shipping and postcard', () => {
  const { db, key, accept, address, give, id } = setup()
  expect(() => reveal(db, 'Bea', key)).toThrow()
  expect(surprisePool(db.wishes, [], 10000).map((w) => w.id)).toContain(id)
  expect(surprisePool(db.wishes, [id], 10000)).toEqual([])
  apply(db, 'Ali', accept)
  expect(() => apply(db, 'Ali', { ...accept, id: db.offers[1]!.id })).toThrow()
  expect(() => apply(db, 'Cal', { ...give, version: 4 })).toThrow()
  apply(db, 'Ali', { ...address, site: 'Office' })
  for (const u of ['Ali', 'Bea']) expect(reveal(db, u, key)).toContain('Hall')
  expect(() => reveal(db, 'Cal', key)).toThrow()
  expect(JSON.stringify(snapshot(db, ''))).not.toMatch(/Hall|Hostel|Bea/)
  expect(snapshot(db, 'Ali').received[0]?.from).toBe('Secret Santa')
  expect(treeSelection(db.wishes).map((w) => w.id)).not.toContain(id)
  const order = { kind: 'delivery', id: key, op: 'order' } as const
  expect(() => apply(db, 'Ali', order)).toThrow()
  expect(() => apply(db, 'Bea', { ...order, op: 'ship' })).toThrow()
  apply(db, 'Bea', order)
  expire(db, Date.now() + 99000000)
  expect(() => reveal(db, 'Bea', key)).toThrow()
  apply(db, 'Bea', { ...order, op: 'ship' })
  expect(() => apply(db, 'Bea', { ...order, op: 'receive' })).toThrow()
  apply(db, 'Ali', { ...order, op: 'receive' })
  apply(db, 'Ali', { kind: 'card', id: key, card: { theme: 'Snow', message: 'Thanks!' } })
  expect(snapshot(db, 'Bea').notices[0]?.text).toContain('postcard')
  expect(snapshot(db, 'Bea').sent[0]?.card?.message).toBe('Thanks!')
  expect(snapshot(db, '').stats.delivered).toBe(1)
})
test('first pledge closes offers, expiration and cancellation release wish', () => {
  for (const op of ['pledge', 'expiry', 'cancel']) {
    const { db, accept, key, give } = setup()
    if (op === 'pledge') {
      apply(db, 'Cal', give)
      expect(() => apply(db, 'Ali', accept)).toThrow()
      continue
    }
    apply(db, 'Ali', accept)
    if (op === 'expiry') expire(db, Date.now() + 86400001)
    else apply(db, 'Ali', { kind: 'delivery', id: key, op: 'cancel' })
    expect(() => reveal(db, 'Bea', key)).toThrow()
    expect(db.wishes[0]?.state).toBe('open')
  }
})
test('only supported product paths and tracking destinations', () => {
  for (const link of [
    'https://127.0.0.1',
    'https://amazon.in.evil.com/dp/B012345678',
    'https://amazon.in/redirect',
    'https://user@amazon.in/dp/B012345678',
  ])
    expect(product(link)).toBeUndefined()
  expect(safeTracking('https://www.delhivery.com/track/123')).toBe(true)
  expect(safeTracking('https://www.delhivery.com/track?redirect=abc')).toBe(false)
})
test('stale or incomplete consent, conflicting roles and blocked senders fail closed', () => {
  const { db, accept, key, address } = setup()
  for (const missing of [{ consent: false }, { adult: false }, { site: 'Office' as const }])
    expect(() => apply(db, 'Ali', { ...accept, ...missing })).toThrow()
  expect(() => apply(db, 'Bea', accept)).toThrow()
  apply(db, 'Ali', { ...address, site: 'Other' })
  expect(() => apply(db, 'Ali', accept)).toThrow()
  expect(db.grants).toEqual({})
  apply(db, 'Ali', { ...accept, site: 'Other' })
  expect(reveal(db, 'Bea', key)).toContain('+91 00000 00000')
  expect(() => reveal(db, 'Cal', key)).toThrow()
  apply(db, 'Ali', { kind: 'delivery', op: 'block', id: key })
  expect(() => reveal(db, 'Bea', key)).toThrow()
  expect(Object.keys(db.grants)).toHaveLength(0)
})
test('expiry denies access before cleanup and a declined Santa never sees the snapshot', () => {
  const { db, key, accept } = setup()
  apply(db, 'Ali', accept)
  expect(() => reveal(db, 'Cal', db.offers[1]!.id)).toThrow()
  const o = db.offers[0]!
  o.deadline = db.grants[key]!.until = Date.now() - 1
  expect(() => reveal(db, 'Bea', key)).toThrow()
  expect(() => apply(db, 'Bea', { kind: 'delivery', id: key, op: 'order' })).toThrow()
  expect(Object.keys(db.grants)).toContain(key)
  expect(JSON.stringify(snapshot(db, 'Ali').notices)).not.toMatch(/Hostel|00000|Hall/)
})
test('ordinary letters reject visible contact details and never spread private record fields', () => {
  const { db } = setup()
  const w = db.wishes[0]!
  const base = { ...w, url: w.url!, photo: '' }
  for (const story of ['Write to me@example.invalid', 'Call +91 00000 00000', '12 Candy Cane Lane'])
    expect(() => apply(db, 'Ali', { kind: 'publish', letter: { ...base, story } })).toThrow()
  Object.assign(w, {
    phone: 'hidden-number',
    address: 'hidden-address',
    requesterSub: 'private-id',
    story: 'call 0000000000',
  })
  for (const actor of ['', 'Cal'])
    expect(JSON.stringify(snapshot(db, actor).wishes)).not.toMatch(/hidden-|private-id|0000000000/)
})
