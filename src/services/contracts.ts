import { z } from 'zod'
import { categories, type Wish } from '../features/home/board'

const text = (max: number) => z.string().trim().min(1, 'Please fill this in.').max(max)
export const profileSchema = z.object({
  name: text(30).regex(/^[\p{L}\p{M}'’-]+$/u, 'Use just a first name.'),
  city: text(40).regex(/^[\p{L}\p{M} .’-]+$/u, 'Enter a city only.'),
})
export const credentials = z.object({
  email: z.email('Enter a valid demo email.').max(150).toLowerCase(),
  password: z.string().min(10, 'Use at least 10 characters.').max(128),
})
export const photoSchema = z
  .string()
  .max(450000)
  .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/)
  .or(z.literal(''))
export const letterSchema = profileSchema.extend({
  title: text(60),
  story: text(240),
  category: z.enum(categories),
  photo: photoSchema,
  url: z
    .string()
    .trim()
    .max(1500)
    .refine((value) => {
      if (!value) return true
      try {
        const u = new URL(value)
        return u.protocol === 'https:' && u.hostname.includes('.') && !u.username && !u.password
      } catch {
        return false
      }
    }, 'Use an HTTPS product link.'),
  targetPaise: z.number().int().min(0).max(10000000).multipleOf(100),
})
export const offerSchema = z.object({
  condition: z.enum(['Like new', 'Gently used', 'Well used']),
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
  status: 'pending' | 'accepted' | 'declined'
  from: string
}
export type Gift = {
  wishId: string
  amount: number
  message: string
  anonymous: boolean
  created: number
}
export interface Board {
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
  | { kind: 'decide'; id: string; accept: boolean }
export interface Adapter {
  read(): Promise<Board>
  authenticate(input: Login, registration?: Profile, remember?: boolean): Promise<void>
  logout(): Promise<void>
  execute(action: Action): Promise<string>
  subscribe(refresh: () => void): () => void
}
