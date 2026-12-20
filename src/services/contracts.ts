import { product, safeTracking } from './products'
import { z } from 'zod'
import { categories, type Wish } from '../features/home/board'

// Defense in depth for obvious contact details. This cannot replace moderation.
export const noContact = (s: string) =>
  !/(?:@|https?:\/\/|(?:\p{Nd}[\s.()+-]*){9}|\b(?:flat|plot|house|apartment|room)\s*(?:no\.?\s*)?#?\d+|\b\d+\s+(?:[\p{L}]+\s+){1,4}(?:road|street|lane|avenue|marg|nagar)\b)/iu.test(
    s.normalize('NFKC'),
  )
const warning = 'Omit links, phone numbers, email and delivery details.'
const field = (max: number) => z.string().max(max).refine(noContact, warning)
const text = (max: number) =>
  z.string().trim().min(1, 'Please fill this in.').max(max).refine(noContact, warning)
export const profileSchema = z.object({
  name: text(30).regex(/^[\p{L}\p{M}'’-]+$/u, 'Use just a first name.'),
  city: text(40).regex(/^[\p{L}\p{M} .’-]+$/u, 'Enter a city only.'),
})
export const credentials = z.object({
  email: z.email('Enter a valid email address.').max(150).toLowerCase(),
  password: z.string().min(10, 'Use at least 10 characters.').max(128),
})
export const photoSchema = z
  .string()
  .max(450000)
  .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/)
  .or(
    z
      .string()
      .max(4096)
      .regex(/^https:\/\/[a-z0-9.-]+\.amazonaws\.com\/images\/[a-f0-9-]{36}\?/),
  )
  .or(z.literal(''))
  .or(z.string().regex(/^image:[a-f0-9-]{36}$/))
export const letterSchema = profileSchema.extend({
  title: text(60),
  story: text(240),
  category: z.enum(categories),
  photo: photoSchema,
  methods: z
    .array(z.enum(['direct', 'used', 'group']))
    .min(1)
    .max(3)
    .optional(),
  brand: field(60).optional(),
  size: field(40).optional(),
  colour: field(40).optional(),
  specs: field(400).optional(),
  alternatives: z.boolean().optional(),
  photos: z.array(photoSchema).max(3).optional(),
  url: z
    .string()
    .trim()
    .max(1500)
    .refine(
      (v) => !v || !!product(v),
      'Use a full HTTPS Amazon India, Flipkart or Myntra product link.',
    ),
  targetPaise: z.number().int().min(0).max(10000000).multipleOf(100),
})
export const offerSchema = z.object({
  method: z.enum(['used', 'direct']).optional(),
  anonymous: z.boolean().optional(),
  condition: z.enum(['Unused', 'Like new', 'Gently used', 'Used but functional', 'Other', 'Well used']),
  itemName: field(80).optional(),
  details: field(400).optional(),
  message: field(180).optional(),
  photos: z.array(photoSchema).max(3).optional(),
  note: text(180),
  photo: photoSchema,
})
export type Profile = z.infer<typeof profileSchema>
export type Letter = z.infer<typeof letterSchema>
export type Item = z.infer<typeof offerSchema>
type Login = z.infer<typeof credentials>
export type Offer = Item & {
  id: string
  wishId: string
  status: 'pending' | 'accepted' | 'declined' | 'expired' | 'withdrawn' | 'cancelled' | 'completed'
  stage?: 'reserved' | 'ordered' | 'shipped' | 'received'
  deadline?: number
  tracking?: z.infer<typeof tracking>
  card?: z.infer<typeof card>
  reported?: boolean
  from: string
}
export type Gift = {
  wishId: string
  amount: number
  message: string
  anonymous: boolean
  created: number
}
export const places = ['Home', 'Hostel', 'Office', 'Other'] as const
export type Place = (typeof places)[number]
export type Address = { label: Place; site: Place }
export const locations: Record<Place, string> = {
  Home: '12 Snowflake House, Snow Lane',
  Hostel: '7 North Pole Hall, College Road',
  Office: '25 Elf Works, Pine Street',
  Other: '9 Star Lodge, Bell Avenue',
}
export const addressText = (site: Place) =>
  'Not for shipping · Robin Example · ' +
  locations[site] +
  ', Winter Village, near Santa Square, Frost City, Story State, 000000, India · +91 00000 00000'
export const tracking = z.object({
  partner: field(40),
  reference: z.string().max(50),
  link: z
    .string()
    .max(300)
    .refine((v) => !v || safeTracking(v), 'Use an approved HTTPS tracking link or leave blank.'),
  date: z.union([z.iso.date(), z.literal('')]),
  note: field(120),
})
export const card = z.object({
  theme: z.enum(['Holly', 'Snow', 'Candy']),
  message: text(400),
})
export type Notice = {
  id: string
  wishId: string
  text: string
  read: boolean
}
export interface Board {
  addresses: Address[]
  notices: Notice[]
  muted: boolean
  stats: { delivered: number; used: number; santas: number; fulfilled: number }
  profile?: Profile
  wishes: Wish[]
  saved: string[]
  mine: string[]
  gifts: Gift[]
  messages: { wishId: string; message: string; from: string }[]
  sent: Offer[]
  received: Offer[]
}
export type Action =
  | { kind: 'profile'; profile: Profile }
  | { kind: 'save'; id: string; saved: boolean }
  | { kind: 'publish'; letter: Letter; id?: string; version?: number }
  | { kind: 'remove'; id: string }
  | {
      kind: 'give'
      id: string
      amount: number
      message: string
      anonymous: boolean
      key: string
      version: number
    }
  | { kind: 'offer'; id: string; item: Item }
  | {
      kind: 'decide'
      id: string
      accept: boolean
      consent?: boolean
      adult?: boolean
      site?: Place
      label?: Place
    }
  | {
      kind: 'address'
      op: 'save' | 'remove' | 'default'
      label: Place
      site?: Place
    }
  | {
      kind: 'delivery'
      id: string
      op: 'withdraw' | 'cancel' | 'order' | 'ship' | 'receive' | 'report' | 'block' | 'update'
      tracking?: z.infer<typeof tracking>
    }
  | { kind: 'card'; id: string; card: z.infer<typeof card> }
  | { kind: 'read'; id?: string }
  | { kind: 'mute'; value: boolean }
export interface Adapter {
  identify?(url: string): Promise<ReturnType<typeof product>>
  verify?(email: string, code: string): Promise<void>
  recover?(email: string, code?: string, password?: string): Promise<void>
  delivery(id: string): Promise<string>
  demo?(role: 'rahul' | 'priya'): Promise<void>
  reset?(): Promise<void>
  read(): Promise<Board>
  authenticate(input: Login, registration?: Profile, remember?: boolean): Promise<void>
  logout(): Promise<void>
  execute(action: Action): Promise<string>
  subscribe(refresh: () => void): () => void
}
