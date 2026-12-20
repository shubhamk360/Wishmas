import { a, defineFunction } from '@aws-amplify/backend'
export const operations = defineFunction({
  name: 'wishmas-operations',
  entry: './handler.ts',
  resourceGroupName: 'data',
  runtime: 22,
  timeoutSeconds: 20,
  memoryMB: 512,
  logging: { retention: '1 week' },
})
const resolver = a.handler.function(operations)
export const schema = a.schema({
  catalogue: a
    .query()
    .arguments({ cursor: a.integer() })
    .returns(a.string())
    .authorization((allow) => [allow.guest(), allow.authenticated()])
    .handler(resolver),
  mailbox: a
    .query()
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(resolver),
  delivery: a
    .query()
    .arguments({ id: a.string().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(resolver),
  identify: a
    .query()
    .arguments({ url: a.string().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(resolver),
  act: a
    .mutation()
    .arguments({ input: a.string().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(resolver),
  upload: a
    .mutation()
    .arguments({ input: a.string().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(resolver),
})
