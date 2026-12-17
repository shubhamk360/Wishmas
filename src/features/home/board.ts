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
  state: 'open' | 'fulfilled' | 'matched'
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
    w.state === 'open' &&
    remaining(w) > 0 &&
    (remaining(w) <= 50000 || w.raisedPaise * 4 >= w.targetPaise * 3)
  )
}
export function treeSelection(wishes: Wish[]) {
  return wishes
    .filter(nearly)
    .sort((a, b) => remaining(a) - remaining(b) || a.id.localeCompare(b.id))
    .slice(0, 5)
}

export function countdown(today: Date) {
  const month = today.getMonth()
  const date = today.getDate()
  const year = today.getFullYear()
  const christmas = Date.UTC(year + Number(month === 11 && date > 25), 11, 25)
  const days = (christmas - Date.UTC(year, month, date)) / 86_400_000
  return days ? days + (days === 1 ? ' day' : ' days') + ' until Christmas' : 'Merry Christmas!'
}
