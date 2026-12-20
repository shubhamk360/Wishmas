import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { decode, encode } from 'jpeg-js'
import { check } from '../src/services/delivery'
import type { Board, Action } from '../src/services/contracts'
import type { Records } from '../src/services/rules'
const storage = new S3Client({})
const Bucket = process.env.PHOTO_BUCKET!
type Album = { photo?: string; photos?: string[] }
const refs = (a?: Album) => [a?.photo, ...(a?.photos ?? [])].filter((x): x is string => !!x)
export function sanitize(input: string) {
  check(input.length <= 450000 && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(input))
  const { data, width, height } = decode(Buffer.from(input.slice(23), 'base64'), {
    maxResolutionInMP: 1,
    maxMemoryUsageInMB: 32,
    tolerantDecoding: false,
  })
  check(width > 0 && height > 0 && Math.max(width, height) <= 640)
  const clean = encode({ data, width, height }, 80).data
  check(clean.length <= 337500)
  return clean
}
export async function stage(user: string, input: string) {
  const id = crypto.randomUUID()
  await storage.send(
    new PutObjectCommand({
      Bucket,
      Key: 'stage/' + user + '/' + id,
      Body: sanitize(input),
      ContentType: 'image/jpeg',
      CacheControl: 'private,no-store',
    }),
  )
  return 'image:' + id
}
export async function publishImages(user: string, a: Action, db: Records) {
  const previous =
    (a.kind === 'publish' || a.kind === 'remove') && a.id
      ? db.wishes.find((w) => w.id === a.id)
      : undefined
  if (previous) check(db.owners[previous.id] === user)
  const old = refs(previous)
  const album = a.kind === 'publish' ? a.letter : a.kind === 'offer' ? a.item : undefined
  if (!album && a.kind !== 'remove') return []
  const images = refs(album)
  for (const token of images) {
    check(/^image:[a-f0-9-]{36}$/.test(token))
    if (old.includes(token)) continue
    const id = crypto.randomUUID()
    await storage.send(
      new CopyObjectCommand({
        Bucket,
        Key: 'images/' + id,
        CopySource: Bucket + '/stage/' + user + '/' + token.slice(6),
      }),
    )
    if (album) {
      if (album.photo === token) album.photo = 'image:' + id
      album.photos = album.photos?.map((t) => (t === token ? 'image:' + id : t))
    }
  }
  return old.filter((token) => !images.includes(token))
}
export async function discard(tokens: string[]) {
  await Promise.allSettled(
    tokens.map((t) => storage.send(new DeleteObjectCommand({ Bucket, Key: 'images/' + t.slice(6) }))),
  )
}
export async function signPhotos(board: Board) {
  const sign = async (token: string) => {
    check(/^image:[a-f0-9-]{36}$/.test(token))
    return getSignedUrl(
      storage,
      new GetObjectCommand({
        Bucket,
        Key: 'images/' + token.slice(6),
        ResponseCacheControl: 'private, no-store',
      }),
      { expiresIn: 180 },
    )
  }
  for (const a of [...board.wishes, ...board.sent, ...board.received]) {
    if (a.photo) a.photo = await sign(a.photo)
    if (a.photos) a.photos = await Promise.all(a.photos.map(sign))
  }
  return board
}
