// Reproduce the Amplify graph locally without invoking the deployment CLI.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import './prepare.mjs'

const read = (p) => JSON.parse(readFileSync(p))
const root = 'amplify-wishmas-wishmas-sandbox-f4937de1d6'
const out = mkdtempSync(resolve('.amplify/local/review-'))
const ctx = {
  'amplify-backend-name': 'wishmas',
  'amplify-backend-namespace': read('package.json').name,
  'amplify-backend-type': 'sandbox',
}
execFileSync(process.execPath, ['--import', 'tsx', 'amplify/backend.ts'], {
  stdio: 'inherit',
  env: {
    HOME: process.env.HOME,
    PATH: resolve('node_modules/.bin') + ':' + process.env.PATH,
    AWS_CONFIG_FILE: '/dev/null',
    AWS_SHARED_CREDENTIALS_FILE: '/dev/null',
    AWS_EC2_METADATA_DISABLED: 'true',
    AWS_REGION: 'ap-southeast-2',
    CDK_DEFAULT_REGION: 'ap-southeast-2',
    CDK_DEFAULT_ACCOUNT: '111111111111',
    CDK_CONTEXT_JSON: JSON.stringify(ctx),
    CDK_OUTDIR: out,
  },
})
const manifest = read(out + '/manifest.json')
assert(manifest.artifacts[root], 'Review stack name, policies and asset locations')
assert(!manifest.missing?.length)
const assets = read(out + '/' + root + '.assets.json')
assert.equal(Object.keys(assets.dockerImages || {}).length, 0)
const native = read('infra/handlers.json')
const files = readdirSync(out).filter((n) => n.endsWith('.template.json'))
assert.equal(files.length, 5)
const resources = files.flatMap((f) => Object.values(read(out + '/' + f).Resources))
const roles = {}
for (const { Type: t, Properties: p } of resources) {
  assert(
    native[t] || ['Custom::CDKBucketDeployment', 'Custom::S3AutoDeleteObjects'].includes(t),
    'Review ' + t,
  )
  if (t === 'AWS::IAM::Role') {
    assert(JSON.stringify(p.PermissionsBoundary).includes(':policy/WishmasSydneyBoundary'))
    assert(p.Path.startsWith('/wishmas-syd/'))
    const job = p.Path.split('/')[2]
    roles[job] = (roles[job] || 0) + 1
    const trust = p.AssumeRolePolicyDocument.Statement
    assert.equal(trust.length, 1)
    if (job === 'identity') {
      assert.equal(trust[0].Principal.Federated, 'cognito-identity.amazonaws.com')
      assert(trust[0].Condition.StringEquals['cognito-identity.amazonaws.com:aud'])
      assert(trust[0].Condition['ForAnyValue:StringLike']['cognito-identity.amazonaws.com:amr'])
    } else
      assert.equal(
        trust[0].Principal.Service,
        job === 'resolver' ? 'appsync.amazonaws.com' : 'lambda.amazonaws.com',
      )
  }
  if (t === 'AWS::IAM::ManagedPolicy') {
    assert.equal(p.Path, '/wishmas-syd/catalogue/')
    assert.equal(p.PolicyDocument.Statement.length, 1)
    assert.equal(p.PolicyDocument.Statement[0].Action, 'appsync:GraphQL')
    assert(JSON.stringify(p.PolicyDocument.Statement[0].Resource).includes('catalogue'))
  }
  if (['AWS::Cognito::IdentityPool', 'AWS::Cognito::UserPool', 'AWS::AppSync::GraphQLApi'].includes(t)) {
    assert(JSON.stringify(p).includes('WishmasScope'))
  }
}
assert.deepEqual(roles, { identity: 2, resolver: 6, publish: 1, operations: 1, cleanup: 2 })
const boot = read('.amplify/local/preview/bootstrap.json').Resources
assert.equal(Object.values(boot).filter((r) => r.Type === 'AWS::IAM::Role').length, 5)
for (const [name, x] of Object.entries(boot)) {
  if (x.Type !== 'AWS::IAM::Role') continue
  const trust = x.Properties.AssumeRolePolicyDocument.Statement
  assert.equal(trust.length, 1)
  if (name === 'CloudFormationExecutionRole') {
    assert.equal(trust[0].Principal.Service, 'cloudformation.amazonaws.com')
    assert.equal(x.Properties.ManagedPolicyArns.length, 4)
  } else
    assert.equal(
      trust[0].Condition.ArnEquals['aws:PrincipalArn'],
      'arn:aws:iam::111111111111:role/example-project-role',
    )
}
console.log(
  'Verified',
  files.length,
  'templates,',
  resources.length,
  'resources,',
  Object.keys(assets.files).length,
  'file assets in',
  out,
)
