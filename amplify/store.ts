import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import {
  DynamoDBDocumentClient,
  TransactGetCommand,
  TransactWriteCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb'
import { initial, type Records } from '../src/services/rules'
import { check } from '../src/services/delivery'
const client = DynamoDBDocumentClient.from(new DynamoDBClient({}))
const TableName = process.env.BOARD_TABLE!
const key = (sk: string) => ({ pk: 'WINTER', sk })
export function empty() {
  const db = initial()
  db.wishes = []
  return db
}
const fields = Object.keys(empty()) as (keyof Records)[]
// Bound the hackathon board. Each collection occupies a separate item, including grants.
export async function load() {
  const { Responses } = await client.send(
    new TransactGetCommand({
      TransactItems: ['revision', ...fields].map((sk) => ({ Get: { TableName, Key: key(sk) } })),
    }),
  )
  const db = empty()
  fields.forEach((field, i) => {
    const value = Responses?.[i + 1]?.Item?.value
    if (value) Object.assign(db, { [field]: JSON.parse(value) })
  })
  return {
    db,
    version: Number(Responses?.[0]?.Item?.version ?? 0),
    before: fields.map((k) => JSON.stringify(db[k])),
  }
}
export function transaction({ db, version, before }: Awaited<ReturnType<typeof load>>) {
  const pending = db.offers.filter(
    (o) => o.status === 'accepted' && o.stage === 'reserved' && o.deadline,
  )
  const due = Math.min(...pending.map((o) => o.deadline! - (o.warned ? 0 : 3600000)))
  const changes = fields.flatMap((k, i) => {
    const value = JSON.stringify(db[k])
    check(Buffer.byteLength(value) < 290000, 'Demo capacity reached')
    return value === before[i] ? [] : [{ Put: { TableName, Item: { ...key(k), value } } }]
  })
  if (!changes.length) return
  return new TransactWriteCommand({
    TransactItems: [
      {
        Put: {
          TableName,
          Item: {
            ...key('revision'),
            version: version + 1,
            ...(Number.isFinite(due) ? { queue: 'active', due } : {}),
          },
          ConditionExpression: version ? '#v = :version' : 'attribute_not_exists(pk)',
          ExpressionAttributeNames: version ? { '#v': 'version' } : undefined,
          ExpressionAttributeValues: version ? { ':version': version } : undefined,
        },
      },
      ...changes,
    ],
  })
}
export async function save(state: Awaited<ReturnType<typeof load>>) {
  const command = transaction(state)
  if (command) await client.send(command)
}
export async function due() {
  const result = await client.send(
    new QueryCommand({
      TableName,
      IndexName: 'pending',
      Limit: 1,
      KeyConditionExpression: '#q = :active AND due <= :now',
      ExpressionAttributeNames: { '#q': 'queue' },
      ExpressionAttributeValues: { ':active': 'active', ':now': Date.now() },
    }),
  )
  return !!result.Count
}
export async function limit(user: string) {
  const minute = Math.floor(Date.now() / 60000)
  await client.send(
    new UpdateCommand({
      TableName,
      Key: { pk: 'RATE#' + user, sk: String(minute) },
      UpdateExpression: 'SET #ttl = :end ADD #n :one',
      ConditionExpression: 'attribute_not_exists(#n) OR #n < :max',
      ExpressionAttributeNames: { '#n': 'requests', '#ttl': 'ttl' },
      ExpressionAttributeValues: { ':one': 1, ':max': 45, ':end': (minute + 2) * 60 },
    }),
  )
}
