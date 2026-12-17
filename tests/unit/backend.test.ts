// @vitest-environment node
import { test, expect, vi, afterEach } from 'vitest'
import { DynamoDBDocumentClient, TransactGetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb'
import { encode, decode } from 'jpeg-js'
import { sanitize } from '../../amplify/images'
import { handler } from '../../amplify/handler'
import { empty, transaction } from '../../amplify/store'
import { parseAction } from '../../amplify/validation'
import { schema } from '../../amplify/schema'
afterEach(() => {
  vi.restoreAllMocks()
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
      info: { fieldName: 'act' },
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
  const board = JSON.parse(await handler({ info: { fieldName: 'catalogue' }, arguments: {} }))
  expect(board.wishes[0].raisedPaise).toBe(0)
  expect(JSON.stringify(board)).not.toContain(user)
  await act({ kind: 'profile', profile }, 'other')
  await expect(act({ kind: 'remove', id, owner: user }, 'other')).rejects.toThrow()
  await expect(handler({ info: { fieldName: 'delivery' }, arguments: { id } })).rejects.toThrow()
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
