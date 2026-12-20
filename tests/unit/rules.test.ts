import { test, expect } from 'vitest'
import { apply, snapshot, initial } from '../../src/services/rules'
import { treeSelection } from '../../src/features/home/board'
import type { Letter } from '../../src/services/contracts'
const letter: Letter = {
  name: 'Maya',
  city: 'Pune',
  title: 'Coat',
  story: 'For school',
  targetPaise: 70000,
  category: 'Clothing',
  photo: '',
  url: '',
}
function setup(targetPaise = 70000) {
  const db = initial()
  for (const name of ['owner', 'donor', 'other']) db.profiles[name] = { name, city: 'Delhi' }
  const id = apply(db, 'owner', { kind: 'publish', letter: { ...letter, targetPaise } })
  const give = {
    kind: 'give' as const,
    id,
    amount: 20000,
    key: 'first',
    message: 'Happy holidays',
    anonymous: true,
    version: 1,
  }
  return { db, id, give }
}
test('rejects guest, self, fractional, zero, negative, excessive and invalid amounts', () => {
  const { db, give } = setup()
  for (const u of ['', 'owner']) expect(() => apply(db, u, give)).toThrow()
  for (const amount of [0, -1, 99, 12.1, NaN, Infinity, 70100])
    expect(() => apply(db, 'donor', { ...give, amount })).toThrow()
})
test('idempotent retry, changed payload rejection, private histories and stale versions', () => {
  const { db, give } = setup()
  apply(db, 'donor', give)
  apply(db, 'donor', give)
  expect(db.wishes[0]?.raisedPaise).toBe(20000)
  expect(() => apply(db, 'donor', { ...give, amount: 100 })).toThrow()
  expect(() => apply(db, 'other', give)).toThrow()
  expect(snapshot(db, 'donor').gifts).toHaveLength(1)
  expect(snapshot(db, 'owner').messages[0]?.from).toBe('Anonymous Santa')
  expect(JSON.stringify(snapshot(db, ''))).not.toMatch(/donor|Happy holidays|owner/)
  apply(db, 'other', { ...give, version: 2, amount: 50000 })
  expect(db.wishes[0]?.state).toBe('fulfilled')
  expect(() => apply(db, 'donor', { ...give, key: 'new', version: 3 })).toThrow()
})
test('tree promotes sixth eligible wish after completion', () => {
  const { db } = setup()
  db.wishes = []
  for (let i = 1; i <= 6; i++)
    apply(db, 'owner', { kind: 'publish', letter: { ...letter, targetPaise: i * 100 } })
  const first = treeSelection(db.wishes)[0]!
  apply(db, 'other', {
    kind: 'give',
    id: first.id,
    key: 'a',
    amount: 100,
    version: 1,
    anonymous: false,
    message: '',
  })
  expect(treeSelection(db.wishes).map((w) => w.targetPaise)).toEqual([200, 300, 400, 500, 600])
})
test('offer decisions require ownership and matching closes competing offers', () => {
  const { db, id } = setup(0)
  const send = {
    kind: 'offer' as const,
    id,
    item: { condition: 'Like new' as const, note: 'size seven', photo: '' },
  }
  apply(db, 'donor', send)
  expect(() => apply(db, 'donor', send)).toThrow()
  apply(db, 'other', send)
  const decide = { kind: 'decide' as const, id: db.offers[0]!.id, accept: true }
  expect(() => apply(db, 'other', decide)).toThrow()
  expect(() => apply(db, 'owner', decide)).toThrow()
  apply(db, 'owner', { kind: 'address', op: 'save', label: 'Home', site: 'Home' })
  apply(db, 'owner', { ...decide, consent: true, adult: true, site: 'Home', label: 'Home' })
  expect(db.offers.map((o) => o.status)).toEqual(['accepted', 'declined'])
  expect(() => apply(db, 'owner', { ...decide, id: db.offers[1]!.id })).toThrow()
})
test('owners can only manage untouched wishes and URLs must be HTTPS', () => {
  const { db, id, give } = setup()
  expect(() => apply(db, 'donor', { kind: 'remove', id })).toThrow()
  expect(() =>
    apply(db, 'owner', { kind: 'publish', letter: { ...letter, url: 'javascript:alert(1)' } }),
  ).toThrow()
  apply(db, 'donor', give)
  expect(() => apply(db, 'owner', { kind: 'remove', id })).toThrow()
})
