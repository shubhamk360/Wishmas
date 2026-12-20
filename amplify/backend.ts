import { schema, operations } from './schema'
import { defineAuth, defineBackend, defineData, defineStorage } from '@aws-amplify/backend'
import { Table, AttributeType, BillingMode, ProjectionType } from 'aws-cdk-lib/aws-dynamodb'
import { Stack, Duration } from 'aws-cdk-lib'
import { Rule, Schedule } from 'aws-cdk-lib/aws-events'
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets'
import { PolicyStatement } from 'aws-cdk-lib/aws-iam'
import type { CfnBucket } from 'aws-cdk-lib/aws-s3'

const auth = defineAuth({
  loginWith: { email: true },
  userAttributes: {
    givenName: { mutable: true },
    'custom:city': { dataType: 'String', mutable: true, maxLen: 40 },
  },
})
const data = defineData({ schema, authorizationModes: { defaultAuthorizationMode: 'userPool' } })
const storage = defineStorage({ name: 'wishmasPhotos' })
const backend = defineBackend({ auth, data, storage, operations })
// Password-based sign-in only. Keep the plan explicit for the rehearsal.
backend.auth.resources.cfnResources.cfnUserPool.userPoolTier='LITE'
const fn = backend.operations.resources.lambda
const stack = Stack.of(fn)
const table = new Table(stack, 'ChristmasMail', {
  partitionKey: { name: 'pk', type: AttributeType.STRING },
  sortKey: { name: 'sk', type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  timeToLiveAttribute: 'ttl',
})
table.addGlobalSecondaryIndex({
  indexName: 'pending',
  partitionKey: { name: 'queue', type: AttributeType.STRING },
  sortKey: { name: 'due', type: AttributeType.NUMBER },
  projectionType: ProjectionType.KEYS_ONLY,
})
const bucket = backend.storage.resources.bucket
const cfn = bucket.node.defaultChild as CfnBucket
cfn.lifecycleConfiguration = {
  rules: [
    {
      id: 'discard-staging',
      prefix: 'stage/',
      status: 'Enabled',
      expirationInDays: 1,
      noncurrentVersionExpirationInDays: 1,
    },
  ],
}
cfn.publicAccessBlockConfiguration = {
  blockPublicAcls: true,
  blockPublicPolicy: true,
  ignorePublicAcls: true,
  restrictPublicBuckets: true,
}
fn.addToRolePolicy(
  new PolicyStatement({
    resources: [bucket.arnForObjects('stage/*'), bucket.arnForObjects('images/*')],
    actions: ['s3:GetObject', 's3:PutObject'],
  }),
)
fn.addToRolePolicy(
  new PolicyStatement({ resources: [bucket.arnForObjects('images/*')], actions: ['s3:DeleteObject'] }),
)
fn.addToRolePolicy(
  new PolicyStatement({
    resources: [table.tableArn, table.tableArn + '/index/pending'],
    actions: [
      'dynamodb:GetItem',
      'dynamodb:PutItem',
      'dynamodb:UpdateItem',
      'dynamodb:Query',
      'dynamodb:ConditionCheckItem',
    ],
  }),
)
backend.operations.addEnvironment('BOARD_TABLE', table.tableName)
backend.operations.addEnvironment('PHOTO_BUCKET', bucket.bucketName)
new Rule(stack, 'RefreshReservations', {
  schedule: Schedule.rate(Duration.minutes(15)),
  targets: [new LambdaFunction(fn, { retryAttempts: 1 })],
})
