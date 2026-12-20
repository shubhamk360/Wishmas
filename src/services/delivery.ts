import {
  addressText,
  places,
  tracking,
  card,
  type Address,
  type Notice,
  type Place,
  type Action,
} from './contracts'
import type { Records } from './rules'
export interface PrivateData {
  addresses: Record<string, Address[]>
  notices: Record<string, Notice[]>
  muted: Record<string, boolean>
  grants: Record<
    string,
    {
      owner: string
      donor: string
      wishId: string
      site: Place
      approved: number
      until: number
    }
  >
  blocks: Record<string, string[]>
  reports: { by: string; offer: string }[]
}
export const blank = (): PrivateData => ({
  addresses: {},
  notices: {},
  grants: {},
  blocks: {},
  reports: [],
  muted: {},
})
export function check(ok: unknown, message = 'This action is unavailable.'): asserts ok {
  if (!ok) throw Error(message)
}
export function notify(db: Records, user: string | undefined, wishId: string, text: string) {
  if (user) (db.notices[user] ??= []).unshift({ id: crypto.randomUUID(), wishId, text, read: false })
}
export function rejectOthers(db: Records, id: string) {
  for (const o of db.offers)
    if (o.wishId === id && o.status === 'pending') {
      o.status = 'declined'
      notify(db, o.donor, id, 'Offer declined')
    }
}
export function reveal(db: Records, user: string, id: string) {
  const g = db.grants[id]
  const o = db.offers.find((o) => o.id === id)
  check(
    g &&
      user &&
      (user === g.donor || user === g.owner) &&
      o?.status === 'accepted' &&
      g.owner !== g.donor &&
      o.stage === 'reserved' &&
      o.deadline === g.until &&
      db.wishes.some((w) => w.id === g.wishId && w.state === 'reserved') &&
      !db.blocks[g.owner]?.includes(g.donor) &&
      !db.blocks[g.donor]?.includes(g.owner) &&
      o.donor === g.donor &&
      g.wishId === o.wishId &&
      g.owner === db.owners[g.wishId] &&
      Date.now() < g.until,
    'Delivery access unavailable.',
  )
  return addressText(g.site)
}
export function expire(db: Records, now = Date.now()) {
  for (const o of db.offers) {
    if (o.status !== 'accepted' || !o.deadline || o.stage !== 'reserved') continue
    const w = db.wishes.find((w) => w.id === o.wishId)
    if (!w || w.state !== 'reserved') continue
    const owner = db.owners[w.id]
    if (now >= o.deadline) {
      w.state = 'open'
      w.version = (w.version ?? 0) + 1
      o.status = 'expired'
      delete o.stage
      delete db.grants[o.id]
      for (const u of [owner, o.donor]) notify(db, u, w.id, 'Reservation expired')
    } else if (o.deadline - now <= 3600000 && !o.warned) {
      o.warned = true
      notify(db, o.donor, w.id, 'Reservation expires in under an hour')
    }
  }
}
export function manage(
  db: Records,
  user: string,
  a: Extract<Action, { kind: 'address' | 'read' | 'mute' | 'delivery' | 'decide' | 'card' }>,
) {
  if (a.kind === 'mute') {
    db.muted[user] = !!a.value
    return ''
  }
  if (a.kind === 'read') {
    for (const n of db.notices[user] ?? []) if (!a.id || a.id === n.id) n.read = true
    return ''
  }
  if (a.kind === 'address') {
    check(places.includes(a.label))
    const list = db.addresses[user] ?? []
    const old = list.find((x) => x.label === a.label)
    const rest = list.filter((x) => x.label !== a.label)
    if (a.op === 'save') {
      check(a.site && places.includes(a.site))
      rest.unshift({ label: a.label, site: a.site })
    } else {
      check(old)
      if (a.op === 'default') rest.unshift(old)
      else check(a.op === 'remove')
    }
    db.addresses[user] = rest
    return ''
  }
  const o = db.offers.find((o) => o.id === a.id)
  check(o)
  const w = db.wishes.find((w) => w.id === o.wishId)
  check(w)
  const owner = db.owners[w.id],
    recipient = owner === user
  check(owner && owner !== o.donor && (recipient || o.donor === user))
  const other = recipient ? o.donor : owner
  const now = Date.now()
  if (a.kind === 'card') {
    check(recipient && o.status === 'completed' && !o.card)
    o.card = card.parse(a.card)
    notify(db, other, w.id, 'Thank-you postcard received')
    return w.id
  }
  if (a.kind === 'decide') {
    check(
      recipient &&
        w.state === 'open' &&
        !w.raisedPaise &&
        o.status === 'pending' &&
        !db.blocks[owner]?.includes(other) &&
        !db.blocks[other]?.includes(owner),
      'Only the requester can decide a pending offer.',
    )
    if (a.accept) {
      const address = db.addresses[user]?.find((x) => x.label === a.label)
      check(
        address && a.site === address.site && a.consent === true && a.adult === true,
        'Confirm the selected location and consent as an adult.',
      )
      o.status = 'accepted'
      o.stage = 'reserved'
      w.state = 'reserved'
      o.deadline = now + 86400000
      db.grants[o.id] = {
        owner,
        donor: o.donor,
        wishId: w.id,
        site: address.site,
        approved: now,
        until: o.deadline,
      }
      rejectOthers(db, w.id)
    } else o.status = 'declined'
    notify(db, other, w.id, 'Offer ' + o.status)
  } else {
    const op = a.op
    if (op === 'report' || op === 'block') {
      if (!db.reports.some((r) => r.by === user && r.offer === o.id))
        db.reports.push({ by: user, offer: o.id })
      if (op === 'block') {
        const list = (db.blocks[user] ??= [])
        if (!list.includes(other)) list.push(other)
        for (const x of db.offers) {
          const r = db.owners[x.wishId]
          if (!((r === user && x.donor === other) || (r === other && x.donor === user))) continue
          if (x.status === 'pending') x.status = 'cancelled'
          if (x.stage === 'reserved' && x.status === 'accepted')
            manage(db, user, { kind: 'delivery', id: x.id, op: 'cancel' })
          delete db.grants[x.id]
        }
      }
      return w.id
    }
    if (op === 'withdraw') {
      check(!recipient && o.status === 'pending')
      o.status = 'withdrawn'
    } else {
      check(o.status === 'accepted' && w.state === 'reserved')
      if (o.stage === 'reserved') check(o.deadline && o.deadline > now, 'Reservation expired.')
      if (op === 'cancel') {
        check(o.stage === 'reserved')
        o.status = 'cancelled'
        delete o.stage
        w.state = 'open'
        delete db.grants[o.id]
      } else if (op === 'order') {
        check(!recipient && o.stage === 'reserved' && o.method === 'direct')
        o.stage = 'ordered'
        delete db.grants[o.id]
      } else if (op === 'ship' || op === 'update') {
        check(
          !recipient &&
            (op === 'update'
              ? o.stage === 'shipped'
              : o.stage === (o.method === 'direct' ? 'ordered' : 'reserved')),
        )
        if (a.tracking) o.tracking = tracking.parse(a.tracking)
        o.stage = 'shipped'
        delete db.grants[o.id]
      } else {
        check(op === 'receive' && recipient && o.stage === 'shipped')
        o.stage = 'received'
        o.status = 'completed'
        w.state = 'fulfilled'
        delete db.grants[o.id]
        notify(db, owner, w.id, 'Wish fulfilled')
      }
    }
    notify(
      db,
      other,
      w.id,
      {
        cancel: 'Commitment cancelled',
        order: 'Gift ordered',
        ship: 'Gift shipped',
        receive: 'Delivery confirmed · Wish fulfilled',
        withdraw: 'Offer withdrawn',
        update: 'Delivery details updated',
      }[op],
    )
  }
  w.version = (w.version ?? 0) + 1
  return w.id
}
