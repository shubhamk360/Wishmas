import rows from '../../assets/seed.json'

export const categories = [
  'Winter Essentials',
  'Education',
  'Toys & Fun',
  'Clothing',
  'Electronics',
  'Home Essentials',
  'Others',
] as const
export type Category = (typeof categories)[number]
export type Method = 'direct' | 'used' | 'group'
export const available = (w: Wish) => w.state === 'open' || w.state === 'group'
export function methods(w: Wish): Method[] {
  if (!available(w)) return []
  if (w.raisedPaise || w.state === 'group') return ['group']
  return w.methods ?? (w.targetPaise ? ['group'] : ['used'])
}
export const cost = (w: Wish) =>
  methods(w)[0] === 'group'
    ? money(remaining(w)) + ' left'
    : w.targetPaise
      ? money(w.targetPaise)
      : 'Pre-loved'
export const surprisePool = (ws: Wish[], mine: string[], budget: number) =>
  ws.filter(
    (w) =>
      methods(w).includes('direct') &&
      !mine.includes(w.id) &&
      w.targetPaise > 0 &&
      w.targetPaise <= budget,
  )
export interface Wish {
  id: string
  art: number
  photo?: string
  url?: string
  version?: number
  created?: number
  title: string
  name: string
  city: string
  story: string
  category: Category
  targetPaise: number
  raisedPaise: number
  state: 'open' | 'fulfilled' | 'matched' | 'reserved' | 'group'
  methods?: Method[]
  brand?: string
  size?: string
  colour?: string
  specs?: string
  alternatives?: boolean
  photos?: string[]
}

const mapping: Record<string, Category> = {
  'Winter wear': 'Winter Essentials',
  School: 'Education',
  Arts: 'Toys & Fun',
  Home: 'Home Essentials',
  Toys: 'Toys & Fun',
}

// Read-only fixtures. No preview interactions write to the SAM database.
export const featured: Wish[] = rows
  .slice(0, 6)
  .map(([title, name, city, story, price, raised, category], art) => ({
    id: 'seed' + art,
    art,
    title: String(title),
    name: String(name),
    city: String(city),
    story: String(story),
    category: mapping[String(category)] ?? 'Others',
    targetPaise: Number(price) * 100,
    raisedPaise: Number(raised) * 100,
    state: 'open',
  }))

export const remaining = (wish: Wish) => wish.targetPaise - wish.raisedPaise
export const money = (paise: number) => '₹' + (paise / 100).toLocaleString('en-IN')

export function nearly(w: Wish) {
  return (
    available(w) &&
    methods(w).includes('group') &&
    remaining(w) > 0 &&
    (remaining(w) <= 50000 || w.raisedPaise * 4 >= w.targetPaise * 3)
  )
}
export function treeSelection(wishes: Wish[], day = Math.floor(Date.now() / 86400000)) {
  const physical = wishes.filter((w) => methods(w).some((m) => m !== 'group'))
  const offset = day % Math.max(1, physical.length)
  const rotated = physical.slice(offset).concat(physical.slice(0, offset))
  const group = wishes
    .filter((w) => methods(w)[0] === 'group' && nearly(w))
    .sort((a, b) => remaining(a) - remaining(b) || a.id.localeCompare(b.id))
  return [...group.slice(0, 2), ...rotated.slice(0, 3), ...group.slice(2), ...rotated.slice(3)].slice(
    0,
    5,
  )
}
export function countdown(today: Date) {
  const month = today.getMonth()
  const date = today.getDate()
  const year = today.getFullYear()
  const christmas = Date.UTC(year + Number(month === 11 && date > 25), 11, 25)
  const days = (christmas - Date.UTC(year, month, date)) / 86_400_000
  return days ? days + (days === 1 ? ' day' : ' days') + ' until Christmas' : 'Merry Christmas!'
}
