// @vitest-environment node
import { test, expect, vi, afterEach } from 'vitest'
import { DynamoDBDocumentClient, TransactGetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb'
import { encode, decode } from 'jpeg-js'
import { sanitize } from '../../amplify/images'
import { handler } from '../../amplify/handler'
import { empty, limit, transaction } from '../../amplify/store'
import { parseAction } from '../../amplify/validation'
import { schema } from '../../amplify/schema'
afterEach(() => {
  vi.restoreAllMocks()
})

test('rate limiting aliases DynamoDB reserved words', async () => {
  const send = vi.spyOn(DynamoDBDocumentClient.prototype, 'send').mockResolvedValue(undefined)
  await limit('fictional')
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      input: expect.objectContaining({
        UpdateExpression: 'SET #ttl = :end ADD #n :one',
        ExpressionAttributeNames: { '#n': 'requests', '#ttl': 'ttl' },
      }),
    }),
  )
})

test('transformed AppSync schema exposes only the guest catalogue', () => {
  const s = schema.transform().schema
  expect(s.match(/allow: public/g)).toHaveLength(1)
  expect(s).toMatch(/catalogue.*allow: public/)
  for (const field of ['mailbox', 'delivery', 'upload', 'act', 'identify'])
    expect(s).toMatch(new RegExp(field + '.*allow: private'))
  expect(s).not.toContain('updateWish')
})
test('Lambda checks identity, ignores ownership and totals, limits public projection', async () => {
  const user = crypto.randomUUID()
  const rows = new Map<string, Record<string, unknown>>()
  const send = vi.spyOn(DynamoDBDocumentClient.prototype, 'send')
  send.mockImplementation(async (cmd) => {
    if (cmd instanceof TransactGetCommand)
      return { Responses: cmd.input.TransactItems!.map((t) => ({ Item: rows.get(t.Get!.Key!.sk) })) }
    if (cmd instanceof TransactWriteCommand)
      for (const item of cmd.input.TransactItems!) rows.set(item.Put!.Item!.sk, item.Put!.Item!)
    return {}
  })
  const act = (action: unknown, sub: string = user) =>
    handler({
      identity: { sub },
      fieldName: 'act',
      arguments: { input: JSON.stringify(action) },
    })
  await expect(act({}, '')).rejects.toThrow()
  const profile = { name: 'Asha', city: 'Pune' }
  await act({ kind: 'profile', profile })
  const id = await act({
    kind: 'publish',
    letter: {
      ...profile,
      owner: 'someone',
      title: 'Coat',
      story: 'Winter',
      targetPaise: 10000,
      raisedPaise: 9999,
      category: 'Clothing',
      photo: '',
      url: '',
      methods: ['group'],
    },
  })
  const board = JSON.parse(await handler({ fieldName: 'catalogue', arguments: {} }))
  expect(board.wishes[0].raisedPaise).toBe(0)
  expect(JSON.stringify(board)).not.toContain(user)
  await act({ kind: 'profile', profile }, 'other')
  await expect(act({ kind: 'remove', id, owner: user }, 'other')).rejects.toThrow()
  await expect(handler({ fieldName: 'delivery', arguments: { id } })).rejects.toThrow()
  expect(() => parseAction('{"kind":"decide","accept":1}')).toThrow()
})
test('conditional commit keeps grants and the winning reservation in a single revision', () => {
  const db = empty(),
    before = Object.values(db).map((v) => JSON.stringify(v))
  db.addresses.a = [{ label: 'Home', site: 'Home' }]
  db.grants.b = { owner: 'a', donor: 'b', site: 'Home', approved: 0, until: 1, wishId: 'c' }
  const writes = transaction({ before, db, version: 5 })!.input.TransactItems!
  expect(writes.map((w) => w.Put?.Item?.sk)).toEqual(['revision', 'addresses', 'grants'])
  expect(writes[0]?.Put?.ConditionExpression).toBe('#v = :version')
  expect(writes[0]?.Put?.ExpressionAttributeValues?.[':version']).toBe(5)
})
test('Lambda rejects forged JPEGs and re-encodes clean pixels', () => {
  expect(() => sanitize('data:image/jpeg;base64,/9j/AAAA')).toThrow()
  const input = encode({ data: Buffer.alloc(16), width: 2, height: 2, comments: ['private'] })
  const output = sanitize('data:image/jpeg;base64,' + input.data.toString('base64'))
  expect(decode(output).width).toBe(2)
  expect(output.toString()).not.toContain('private')
})

test('Lambda authorizes delivery independently of client claims and redacts guest data', async () => {
  const rows = new Map<string, Record<string, unknown>>()
  vi.spyOn(DynamoDBDocumentClient.prototype, 'send').mockImplementation(async (cmd) => {
    if (cmd instanceof TransactGetCommand)
      return { Responses: cmd.input.TransactItems!.map((t) => ({ Item: rows.get(t.Get!.Key!.sk) })) }
    if (cmd instanceof TransactWriteCommand)
      for (const item of cmd.input.TransactItems!) rows.set(item.Put!.Item!.sk, item.Put!.Item!)
    return {}
  })
  const invoke = (sub: string, fieldName: string, args: { input?: string; id?: string } = {}) =>
    handler({ fieldName, identity: { sub }, arguments: args })
  const act = (user: string, a: unknown) => invoke(user, 'act', { input: JSON.stringify(a) })
  const profile = { name: 'Mira', city: 'Pune' }
  for (const u of ['owner', 'santa', 'stranger']) await act(u, { kind: 'profile', profile })
  const id = await act('owner', {
    kind: 'publish',
    letter: {
      ...profile,
      category: 'Others',
      title: 'Book',
      story: 'Winter reading',
      targetPaise: 0,
      methods: ['used'],
      url: '',
      photo: '',
    },
  })
  const offer = {
    kind: 'offer',
    id,
    item: { method: 'used', condition: 'Unused', note: 'Hardcover', photo: '' },
  }
  await expect(act('owner', offer)).rejects.toThrow()
  await act('santa', offer)
  const key = JSON.parse(await invoke('owner', 'mailbox')).received[0].id
  const access = (sub: string) => invoke(sub, 'delivery', { id: key })
  await expect(access('santa')).rejects.toThrow()
  await act('owner', { kind: 'address', op: 'save', label: 'Home', site: 'Hostel' })
  const approve = {
    kind: 'decide',
    id: key,
    accept: true,
    consent: true,
    adult: true,
    label: 'Home',
    site: 'Hostel',
    owner: 'owner',
  }
  for (const actor of ['stranger', 'santa']) await expect(act(actor, approve)).rejects.toThrow()
  await act('owner', approve)
  await expect(act('owner', approve)).rejects.toThrow()
  await expect(access('santa')).resolves.toContain('Hall')
  await expect(access('owner')).resolves.toContain('00000')
  for (const actor of ['', 'stranger']) await expect(access(actor)).rejects.toThrow()
  for (const data of [await invoke('', 'catalogue'), await invoke('stranger', 'mailbox')])
    expect(data).not.toMatch(/Hostel|00000 00000|Hall|Hardcover/)
  await act('santa', { kind: 'delivery', op: 'ship', id: key })
  await expect(access('santa')).rejects.toThrow()
  await expect(act('santa', { kind: 'delivery', op: 'receive', id: key })).rejects.toThrow()
  await act('owner', { kind: 'delivery', op: 'receive', id: key })
})

test('image publication uses only validated caller staging keys and denies arbitrary URLs', async () => {
  const { publishImages } = await import('../../amplify/images')
  const { S3Client, CopyObjectCommand } = await import('@aws-sdk/client-s3')
  const send = vi.spyOn(S3Client.prototype, 'send').mockResolvedValue(undefined)
  const token = crypto.randomUUID()
  const item = {
    method: 'used' as const,
    condition: 'Unused' as const,
    note: 'Excellent',
    photo: 'image:' + token,
  }
  const action = { kind: 'offer' as const, id: crypto.randomUUID(), item }
  await publishImages('caller', action, empty())
  const cmd = send.mock.calls[0]![0]
  expect(cmd).toBeInstanceOf(CopyObjectCommand)
  expect((cmd as InstanceType<typeof CopyObjectCommand>).input.CopySource).toMatch(new RegExp('/stage/caller/' + token + '$'))
  for (const photo of [
    'https://example.invalid/private',
    'image:../escape',
    'data:image/jpeg;base64,/9j/AAAA',
  ]) {
    await expect(
      publishImages('caller', { ...action, item: { ...item, photo } }, empty()),
    ).rejects.toThrow()
  }
  expect(send).toHaveBeenCalledTimes(1)
  expect(() => sanitize('data:image/jpeg;base64,' + 'A'.repeat(450001))).toThrow()
})
