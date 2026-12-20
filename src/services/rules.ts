import { blank, check, manage, notify, rejectOthers, type PrivateData } from './delivery'
import { product } from './products'
import { methods, available } from '../features/home/board'
import { featured, remaining, type Wish } from '../features/home/board'
import {
  letterSchema,
  noContact,
  offerSchema,
  profileSchema,
  type Board,
  type Action,
  type Gift,
  type Offer,
  type Profile,
} from './contracts'

export interface Records extends PrivateData {
  wishes: Wish[]
  owners: Record<string, string>
  profiles: Record<string, Profile>
  saved: Record<string, string[]>
  gifts: (Gift & { donor: string; key: string })[]
  offers: (Offer & { donor: string; warned?: boolean })[]
}
export function initial(): Records {
  return {
    ...blank(),
    wishes: featured.map((w) => ({ ...w })),
    owners: {},
    profiles: {},
    saved: {},
    gifts: [],
    offers: [],
  }
}
// Whitelist public fields independently of any additions to persistence records.
function publicWish(w: Wish): Wish {
  const {
    id,
    art,
    category,
    version,
    created,
    alternatives,
    state,
    raisedPaise,
    targetPaise,
    photo,
    photos,
    methods,
  } = w
  const safe = (value?: string) => (value && noContact(value) ? value : '')
  return {
    id,
    art,
    category,
    version,
    created,
    alternatives,
    state,
    raisedPaise,
    targetPaise,
    photo,
    photos,
    methods,
    name: safe(w.name),
    city: safe(w.city),
    title: safe(w.title),
    story: safe(w.story),
    size: safe(w.size),
    brand: safe(w.brand),
    colour: safe(w.colour),
    specs: safe(w.specs),
    url: w.url ? product(w.url)?.url : undefined,
  }
}
export function snapshot(db: Records, user: string): Board {
  const own = (id: string) => !!user && db.owners[id] === user
  const visible = (o: Records['offers'][number]): Offer => {
    const { donor, warned, ...view } = o
    void donor
    void warned
    return { ...view, reported: db.reports.some((r) => r.by === user && r.offer === o.id) }
  }
  const delivered = db.offers.filter((o) => o.status === 'completed' && !o.wishId.startsWith('seed'))
  return {
    addresses: db.addresses[user] ?? [],
    notices: db.notices[user] ?? [],
    muted: db.muted[user] ?? false,
    stats: {
      delivered: delivered.length,
      used: delivered.filter((o) => o.method !== 'direct').length,
      santas: new Set(delivered.map((o) => o.donor)).size,
      fulfilled: db.wishes.filter(
        (w) => w.state === 'fulfilled' && !w.id.startsWith('seed') && !w.raisedPaise,
      ).length,
    },
    profile: db.profiles[user],
    wishes: db.wishes.map(publicWish),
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
function parseLetter(input: unknown) {
  const l = letterSchema.parse(input)
  l.methods ??= l.targetPaise ? ['group'] : ['used']
  check(!l.methods.includes('direct') || l.url, 'Add a supported product link for direct gifting.')
  check(l.targetPaise || !l.methods.some((m) => m !== 'used'), 'Enter a price for new or group gifts.')
  l.url = product(l.url)?.url ?? ''
  return l
}
export const editable = (w: Wish, offers: Offer[]) =>
  w.state === 'open' && !w.raisedPaise && !offers.some((o) => o.wishId === w.id)

// Called inside one serialized IndexedDB transaction. Derive totals and identity here.
export function apply(db: Records, user: string, a: Action): string {
  const me = db.profiles[user]
  check(me, 'Sign in to continue.')
  if (a.kind === 'profile') {
    db.profiles[user] = profileSchema.parse(a.profile)
    return 'profile'
  }
  if (a.kind === 'publish' && !a.id) {
    const id = crypto.randomUUID()
    db.wishes.unshift({
      ...parseLetter(a.letter),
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
  if (
    a.kind === 'decide' ||
    a.kind === 'address' ||
    a.kind === 'card' ||
    a.kind === 'delivery' ||
    a.kind === 'read' ||
    a.kind === 'mute'
  )
    return manage(db, user, a)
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
      Object.assign(w, parseLetter(a.letter), { version: (w.version ?? 0) + 1 })
    }
    return w.id
  }
  check(db.owners[w.id] !== user, 'You cannot give to your own wish.')
  const owner = db.owners[w.id]
  check(
    !owner || (!db.blocks[owner]?.includes(user) && !db.blocks[user]?.includes(owner)),
    'Gifting unavailable.',
  )
  if (a.kind === 'give') {
    check(
      a.key &&
        Number.isSafeInteger(a.amount) &&
        a.amount > 0 &&
        a.amount % 100 === 0 &&
        a.message.length <= 180 &&
        noContact(a.message),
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
      available(w) &&
        methods(w).includes('group') &&
        a.amount <= remaining(w) &&
        (w.version ?? 0) === a.version,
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
    rejectOthers(db, w.id)
    w.state = remaining(w) ? 'group' : 'fulfilled'
    if (!remaining(w))
      for (const recipient of new Set([
        owner,
        ...db.gifts.filter((g) => g.wishId === w.id).map((g) => g.donor),
      ]))
        notify(db, recipient, w.id, 'Group gift fully pledged · Simulated fulfilment')
  } else {
    const item = offerSchema.parse(a.item)
    const method = item.method ?? 'used'
    check(w.state === 'open' && methods(w).includes(method), 'This wish is not accepting this method.')

    check(
      !db.offers.some((o) => o.wishId === w.id && o.donor === user && o.status === 'pending'),
      'You already offered this item.',
    )
    notify(db, owner, w.id, method === 'direct' ? 'New gift offer' : 'New pre-loved offer')
    db.offers.unshift({
      ...item,
      method,
      id: crypto.randomUUID(),
      donor: user,
      from: item.anonymous ? 'Secret Santa' : me.name,
      wishId: w.id,
      status: 'pending',
    })
  }
  w.version = (w.version ?? 0) + 1
  return w.id
}
