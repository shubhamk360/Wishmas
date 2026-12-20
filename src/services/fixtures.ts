import { initial, apply, type Records } from './rules'
export function demo(db: Records = initial()) {
  if (db.profiles['demo-rahul']) {
    for (const w of db.wishes) {
      if (w.id.startsWith('seed') && w.specs?.startsWith('Fictional sample')) w.specs = ''
    }
    return db
  }
  const owner = 'demo-rahul',
    donor = 'demo-priya'
  db.profiles[owner] = { name: 'Rahul', city: 'Varanasi' }
  db.profiles[donor] = { name: 'Priya', city: 'Pune' }
  db.profiles['demo-sam'] = { name: 'Sam', city: 'Delhi' }
  db.addresses[owner] = [{ label: 'Hostel', site: 'Hostel' }]
  for (const w of db.wishes) if (w.id.startsWith('seed')) db.owners[w.id] = owner
  for (const i of [0, 5]) {
    const w = db.wishes.find((w) => w.id === 'seed' + i)
    if (w && !db.gifts.some((g) => g.wishId === w.id) && w.state === 'open') {
      w.raisedPaise = 0
      w.methods = ['direct', 'group']
      w.specs = ''
    }
  }
  for (const [i, title] of [
    'Winter hat',
    'Wool socks',
    'Drawing kit',
    'Reading lamp',
    'Pencil case',
  ].entries()) {
    const id = 'seed-demo-' + i
    db.wishes.push({
      ...initial().wishes[i]!,
      id,
      title,
      category: i === 2 || i === 4 ? 'Education' : i === 3 ? 'Home Essentials' : 'Winter Essentials',
      name: 'Rahul',
      city: 'Varanasi',
      art: 6,
      story: 'A little comfort for my morning classes.',
      targetPaise: 45000,
      raisedPaise: i === 4 ? 45000 : 0,
      methods: i === 4 ? ['group'] : ['direct'],
      state: i === 4 ? 'fulfilled' : 'open',
      specs: '',
    })
    db.owners[id] = owner
    if (i === 4) continue
    const send = {
      kind: 'offer',
      id,
      item: { method: 'direct', note: 'New gift', photo: '', condition: 'Unused' },
    } as const
    apply(db, donor, send)
    const key = db.offers[0]!.id
    if (i === 0) {
      apply(db, 'demo-sam', send)
      continue
    }
    apply(db, owner, {
      kind: 'decide',
      id: key,
      accept: true,
      label: 'Hostel',
      consent: true,
      adult: true,
      site: 'Hostel',
    })
    if (i === 1) continue
    for (const op of ['order', 'ship'] as const) apply(db, donor, { kind: 'delivery', op, id: key })
    if (i === 2) continue
    apply(db, owner, { kind: 'delivery', op: 'receive', id: key })
    apply(db, owner, {
      kind: 'card',
      id: key,
      card: {
        theme: 'Snow',
        message: 'My reading corner is glowing. Thank you for the Christmas magic!',
      },
    })
  }
  return db
}
