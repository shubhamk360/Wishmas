// Optional read-only policy checks. Send placeholder resources, never real identifiers.
import { spawnSync } from 'node:child_process'
import { policies, region } from './policies.mjs'
import assert from 'node:assert/strict'

const id = '111111111111'
const { WishmasSydneyBoundary: boundary, ...exec } = policies(id)
const iam = 'arn:aws:iam::' + id + ':'
const role = iam + 'role/wishmas-syd/'
const table = 'arn:aws:dynamodb:' + region + ':' + id + ':table/amplify-wishmas-example'
const catalogue = 'arn:aws:appsync:' + region + ':' + id + ':apis/example/types/Query/fields/catalogue'
let checked = 0
function check(label, docs, resource, context, yes, no) {
  const input = {
    PolicyInputList: docs.map((d) => JSON.stringify(d)),
    ActionNames: [...yes, ...no],
    ResourceArns: [resource],
    ContextEntries: Object.entries({ 'aws:RequestedRegion': region, ...context }).map(
      ([ContextKeyName, v]) => ({
        ContextKeyName,
        ContextKeyValues: [v],
        ContextKeyType: 'string',
      }),
    ),
  }
  const res = spawnSync(
    'aws',
    [
      '--profile',
      'wishmas-dev',
      '--region',
      region,
      'iam',
      'simulate-custom-policy',
      '--cli-input-json',
      JSON.stringify(input),
      '--output',
      'json',
      '--no-cli-pager',
    ],
    { encoding: 'utf8' },
  )
  if (res.status !== 0)
    throw Error(label + ': simulator unavailable ' + (res.stderr?.match(/\([a-zA-Z]+\)/)?.[0] ?? ''))
  const results = JSON.parse(res.stdout).EvaluationResults
  assert.equal(results.length, yes.length + no.length)
  for (const { EvalActionName: a, EvalDecision: d } of results) {
    assert.equal(d, yes.includes(a) ? 'allowed' : 'implicitDeny', label + ' ' + a)
    checked++
  }
}
const execution = Object.values(exec)
const helper = 'arn:aws:lambda:' + region + ':' + id + ':function:amplify-wishmas-wishmas-s-'
const invoke = ['lambda:InvokeFunction']
check('cleanup helper', execution, helper + 'CustomS3AutoDeleteObject-example', {}, invoke, [])
check('publish helper', execution, helper + 'CustomCDKBucketDeploymen-example', {}, invoke, [])
check('no business function invocation', execution, helper + 'wishmasoperations-example', {}, [], invoke)
const managed = { 'iam:PermissionsBoundary': iam + 'policy/WishmasSydneyBoundary' }
const lambda = { 'iam:PassedToService': 'lambda.amazonaws.com' }
check(
  'bounded',
  execution,
  role + 'operations/example',
  managed,
  ['iam:CreateRole', 'iam:PutRolePolicy', 'iam:DeleteRole'],
  ['iam:DeleteRolePermissionsBoundary'],
)
check(
  'unbounded',
  execution,
  role + 'operations/example',
  {},
  [],
  ['iam:CreateRole', 'iam:PutRolePolicy'],
)
check(
  'outside',
  execution,
  iam + 'role/unrelated',
  { ...managed, ...lambda },
  [],
  ['iam:CreateRole', 'iam:PassRole', 'iam:DeleteRole'],
)
const nested = iam + 'role/cdk-hnb659fds-cfn-exec-role-' + id + '-' + region
const cfn = { 'iam:PassedToService': 'cloudformation.amazonaws.com' }
check('nested stack', execution, nested, cfn, ['iam:PassRole'], ['iam:PutRolePolicy'])
check('no service substitution', execution, nested, lambda, [], ['iam:PassRole'])
check('no role substitution', execution, iam + 'role/unrelated', cfn, [], ['iam:PassRole'])
check('lambda', execution, role + 'operations/example', lambda, ['iam:PassRole'], [])
check('wrong service', execution, role + 'resolver/example', lambda, [], ['iam:PassRole'])
check(
  'boundary',
  execution,
  managed['iam:PermissionsBoundary'],
  {},
  [],
  ['iam:CreatePolicyVersion', 'iam:DeletePolicy'],
)
check(
  'lifecycle',
  execution,
  table,
  {},
  ['dynamodb:CreateTable', 'dynamodb:UpdateTable', 'dynamodb:DeleteTable'],
  ['dynamodb:GetItem'],
)
check(
  'other table',
  execution,
  table.replace('amplify-wishmas-', 'other-'),
  {},
  [],
  ['dynamodb:DeleteTable'],
)
check(
  'api',
  execution,
  '*',
  { 'aws:RequestTag/WishmasScope': 'wishmas-syd' },
  ['appsync:CreateGraphqlApi', 'cognito-idp:CreateUserPool', 'cognito-identity:CreateIdentityPool'],
  ['iam:CreateUser'],
)
check('untagged', execution, '*', {}, [], ['appsync:CreateGraphqlApi'])
const guest = { 'aws:PrincipalArn': role + 'identity/example' }
check('catalogue', [boundary], catalogue, guest, ['appsync:GraphQL'], [])
check('mailbox', [boundary], catalogue.replace('catalogue', 'mailbox'), guest, [], ['appsync:GraphQL'])
check('guest table', [boundary], table, guest, [], ['dynamodb:GetItem'])
check(
  'guest photos',
  [boundary],
  'arn:aws:s3:::amplify-wishmas-example/images/test',
  { ...guest, 's3:ResourceAccount': id },
  [],
  ['s3:GetObject'],
)
check(
  'operations',
  [boundary],
  table,
  { 'aws:PrincipalArn': role + 'operations/example' },
  ['dynamodb:GetItem'],
  ['dynamodb:DeleteTable'],
)
console.log(checked + ' policy decisions verified')
