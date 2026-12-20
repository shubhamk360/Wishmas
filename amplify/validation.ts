import { z } from 'zod'
import {
  letterSchema,
  profileSchema,
  offerSchema,
  tracking,
  card,
  places,
  type Action,
} from '../src/services/contracts'
const id = z.uuid(),
  place = z.enum(places),
  version = z.number().int().nonnegative()
export function parseAction(input: string): Action {
  return z
    .discriminatedUnion('kind', [
      z.object({ kind: z.literal('profile'), profile: profileSchema }),
      z.object({
        kind: z.literal('publish'),
        id: id.optional(),
        version: version.optional(),
        letter: letterSchema,
      }),
      z.object({ kind: z.literal('save'), id, saved: z.boolean() }),
      z.object({ kind: z.literal('remove'), id }),
      z.object({
        kind: z.literal('give'),
        id,
        amount: z.number().int().positive(),
        anonymous: z.boolean(),
        message: z.string().max(180),
        key: id,
        version,
      }),
      z.object({ kind: z.literal('offer'), id, item: offerSchema }),
      z.object({
        kind: z.literal('decide'),
        id,
        accept: z.boolean(),
        consent: z.boolean().optional(),
        adult: z.boolean().optional(),
        site: place.optional(),
        label: place.optional(),
      }),
      z.object({
        kind: z.literal('delivery'),
        id,
        op: z.enum(['withdraw', 'cancel', 'order', 'ship', 'receive', 'report', 'block', 'update']),
        tracking: tracking.optional(),
      }),
      z.object({
        kind: z.literal('address'),
        op: z.enum(['save', 'remove', 'default']),
        label: place,
        site: place.optional(),
      }),
      z.object({ kind: z.literal('mute'), value: z.boolean() }),
      z.object({ kind: z.literal('read'), id: id.optional() }),
      z.object({ kind: z.literal('card'), id, card }),
    ])
    .parse(JSON.parse(input))
}
