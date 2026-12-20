import { load, save, due, limit } from './store'
import { apply, snapshot } from '../src/services/rules'
import { check, expire, reveal } from '../src/services/delivery'
import { profileSchema } from '../src/services/contracts'
import { treeSelection } from '../src/features/home/board'
import { product } from '../src/services/products'
import { parseAction } from './validation'
import { signPhotos, stage, publishImages, discard } from './images'
type Event = {
  source?: string
  // Amplify Gen 2 maps ctx.stash.fieldName directly onto the Lambda payload.
  fieldName?: string
  identity?: { sub?: string }
  arguments: { input?: string; id?: string; cursor?: number; url?: string }
}
async function processEvent(event: Event) {
  const fn = event.fieldName,
    user = event.identity?.sub
  if (!fn && event.source === 'aws.events') {
    if (await due()) {
      const state = await load()
      expire(state.db)
      await save(state)
    }
    return ''
  }
  check(fn === 'catalogue' || user)
  const { input = '', id = '', cursor = 0, url = '' } = event.arguments
  if (fn === 'act' || fn === 'upload') {
    check(user)
    await limit(user)
  }
  if (fn === 'act') check(input.length <= 12000)
  if (fn === 'identify') check(url.length <= 1500)
  if (fn === 'identify') return JSON.stringify(product(url) ?? null)
  if (fn === 'upload' && user) {
    return stage(user, input)
  }
  const state = await load(),
    { db } = state
  expire(db)
  if (fn === 'catalogue') {
    check(cursor >= 0 && Number.isInteger(cursor))
    const board = snapshot(db, '')
    const featured = treeSelection(board.wishes).map((w) => w.id)
    const next = cursor + 12 < board.wishes.length ? cursor + 12 : null
    board.wishes = board.wishes.slice(cursor, cursor + 12)
    return JSON.stringify({ ...(await signPhotos(board)), next, featured, revision: state.version })
  }
  check(user)
  if (fn === 'delivery') return reveal(db, user, id)
  if (fn === 'mailbox') {
    const board = snapshot(db, user)
    board.wishes = []
    return JSON.stringify({ ...(await signPhotos(board)), revision: state.version })
  }
  check(fn === 'act')
  const a = parseAction(input)
  if (a.kind === 'profile' && !db.profiles[user]) db.profiles[user] = profileSchema.parse(a.profile)
  // Verify business permissions before copying any staged objects.
  if (a.kind === 'publish' || a.kind === 'offer' || a.kind === 'remove')
    apply(structuredClone(db), user, a)
  const obsolete = await publishImages(user, a, db)
  const result = apply(db, user, a)
  await save(state)
  await discard(obsolete)
  return result
}
export async function handler(event: Event) {
  try {
    return await processEvent(event)
  } catch {
    throw Error('Request unavailable. Refresh your Christmas mail and check your details.')
  }
}
