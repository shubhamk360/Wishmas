import { featured, remaining, type Wish } from '../features/home/board'
import {
  letterSchema,
  offerSchema,
  profileSchema,
  type Board,
  type Action,
  type Gift,
  type Offer,
  type Profile,
} from './contracts'

export interface Records {
  wishes: Wish[]
  owners: Record<string, string>
  profiles: Record<string, Profile>
  saved: Record<string, string[]>
  gifts: (Gift & { donor: string; key: string })[]
  offers: (Offer & { donor: string })[]
}
export function initial(): Records {
  return {
    wishes: featured.map((w) => ({ ...w })),
    owners: {},
    profiles: {},
    saved: {},
    gifts: [],
    offers: [],
  }
}
export function snapshot(db: Records, user: string): Board {
  const own = (id: string) => !!user && db.owners[id] === user
  const visible = (o: Offer): Offer => ({
    id: o.id,
    wishId: o.wishId,
    from: o.from,
    condition: o.condition,
    note: o.note,
    photo: o.photo,
    status: o.status,
  })
  return {
    profile: db.profiles[user],
    wishes: db.wishes,
    saved: db.saved[user] ?? [],
    mine: db.wishes.filter((w) => own(w.id)).map((w) => w.id),
    gifts: db.gifts
      .filter((g) => g.donor === user)
      .map(({ wishId, amount, message, anonymous, created }) => ({
        wishId,
        amount,
        message,
        anonymous,
        created,
      })),
    messages: db.gifts
      .filter((g) => own(g.wishId) && g.message)
      .map((g) => ({
        wishId: g.wishId,
        message: g.message,
        from: g.anonymous ? 'Anonymous Santa' : db.profiles[g.donor]!.name,
      })),
    sent: db.offers.filter((o) => o.donor === user).map(visible),
    received: db.offers.filter((o) => own(o.wishId)).map(visible),
  }
}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message)
}
export const editable = (w: Wish, offers: Offer[]) =>
  w.state === 'open' && !w.raisedPaise && !offers.some((o) => o.wishId === w.id)

// Called inside one serialized IndexedDB transaction. Derive totals and identity here.
export function apply(db: Records, user: string, a: Action): string {
  const me = db.profiles[user]
  check(me, 'Sign in to continue.')
  if (a.kind === 'profile') {
    db.profiles[user] = profileSchema.parse(a.profile)
    return user
  }
  if (a.kind === 'publish' && !a.id) {
    const id = crypto.randomUUID()
    db.wishes.unshift({
      ...letterSchema.parse(a.letter),
      id,
      art: 6,
      created: Date.now(),
      version: 1,
      state: 'open',
      raisedPaise: 0,
    })
    db.owners[id] = user
    return id
  }
  if (a.kind === 'decide') {
    const offer = db.offers.find((o) => o.id === a.id)
    check(offer && db.owners[offer.wishId] === user, 'Only the requester can decide.')
    const w = db.wishes.find((w) => w.id === offer.wishId)
    check(w && w.state === 'open' && offer.status === 'pending', 'This offer has already been decided.')
    offer.status = a.accept ? 'accepted' : 'declined'
    if (a.accept) {
      w.state = 'matched'
      for (const other of db.offers)
        if (other.wishId === w.id && other.status === 'pending') other.status = 'declined'
    }
    w.version = (w.version ?? 0) + 1
    return w.id
  }
  const w = db.wishes.find((w) => w.id === a.id)
  check(w, 'This letter is no longer available.')
  if (a.kind === 'save') {
    const next = new Set(db.saved[user])
    if (a.saved) next.add(w.id)
    else next.delete(w.id)
    db.saved[user] = [...next]
    return w.id
  }
  if (a.kind === 'remove' || a.kind === 'publish') {
    check(
      db.owners[w.id] === user && editable(w, db.offers),
      'Only your own untouched letters can be changed.',
    )
    if (a.kind === 'remove') {
      db.wishes = db.wishes.filter((item) => item.id !== w.id)
      delete db.owners[w.id]
      for (const u in db.saved) db.saved[u] = db.saved[u]!.filter((id) => id !== w.id)
    } else {
      check(w.version === a.version, 'Letter changed. Reopen it to edit.')
      Object.assign(w, letterSchema.parse(a.letter), { version: (w.version ?? 0) + 1 })
    }
    return w.id
  }
  check(db.owners[w.id] !== user, 'You cannot give to your own wish.')
  if (a.kind === 'give') {
    check(
      a.key &&
        Number.isSafeInteger(a.amount) &&
        a.amount > 0 &&
        a.amount % 100 === 0 &&
        a.message.length <= 180,
      'Use positive whole rupees and a short message.',
    )
    const previous = db.gifts.find((g) => g.key === a.key && g.donor === user)
    if (previous) {
      check(
        previous.amount === a.amount &&
          previous.wishId === w.id &&
          previous.message === a.message.trim() &&
          previous.anonymous === a.anonymous,
        'Request key already used.',
      )
      return w.id
    }
    check(
      w.state === 'open' && a.amount <= remaining(w) && (w.version ?? 0) === a.version,
      'Balance changed. Reopen the letter to try again.',
    )
    db.gifts.unshift({
      donor: user,
      key: a.key,
      wishId: w.id,
      amount: a.amount,
      message: a.message.trim(),
      anonymous: a.anonymous,
      created: Date.now(),
    })
    w.raisedPaise += a.amount
    if (!remaining(w)) w.state = 'fulfilled'
  } else {
    check(w.state === 'open' && !w.targetPaise, 'This wish is not accepting items.')
    check(
      !db.offers.some((o) => o.wishId === w.id && o.donor === user && o.status === 'pending'),
      'You already offered this item.',
    )
    db.offers.unshift({
      ...offerSchema.parse(a.item),
      id: crypto.randomUUID(),
      donor: user,
      from: me.name,
      wishId: w.id,
      status: 'pending',
    })
  }
  w.version = (w.version ?? 0) + 1
  return w.id
}
