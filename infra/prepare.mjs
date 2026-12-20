// Offline only. Start from the exact CDK version pinned by package-lock.json.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { parse } from 'yaml'
import { policies, region, allow, doc } from './policies.mjs'

const live = process.argv[2] === '--render'
const id = live ? process.env.ACCOUNT : '111111111111'
const principal = live
  ? process.env.DEVELOPER_ROLE
  : 'arn:aws:iam::111111111111:role/example-project-role'
assert.match(id, /^\d{12}$/)
assert.match(principal, new RegExp('^arn:aws:iam::' + id + ':role/[a-zA-Z0-9_+=,.@/-]+$'))
if (live)
  assert(
    process.env.AWS_PROFILE === 'wishmas-dev' &&
      process.env.AWS_REGION === region &&
      id !== '111111111111',
  )
const folder = '.amplify/local/' + (live ? 'rendered' : 'preview')
mkdirSync(folder, { recursive: true, mode: 0o700 })
const write = (name, value) =>
  writeFileSync(folder + '/' + name + '.json', JSON.stringify(value, null, 2) + '\n', { mode: 0o600 })
const standard = readFileSync(
  'node_modules/@aws-cdk/toolkit-lib/lib/api/bootstrap/bootstrap-template.yaml',
  'utf8',
)
const { Resources: r, Outputs } = parse(standard)
assert.equal(Outputs.BootstrapVersion.Value, '34', 'Review CDK template changes first')
writeFileSync(folder + '/upstream.yaml', standard)
const docs = policies(id)
const iam = 'arn:aws:iam::' + id + ':'
const arn = (s, x) => 'arn:aws:' + s + ':' + region + ':' + id + ':' + x
const version = arn('ssm', 'parameter/cdk-bootstrap/hnb659fds/version')
const assets = 'arn:aws:s3:::cdk-hnb659fds-assets-' + id + '-' + region
const stack = arn('cloudformation', 'stack/amplify-wishmas-wishmas-sandbox-f4937de1d6/*')
const toolkit = arn('cloudformation', 'stack/CDKToolkit/*')
const local = { StringEquals: { 'aws:RequestedRegion': region } }
const policiesToAttach = []
for (const [name, value] of Object.entries(docs)) {
  assert(JSON.stringify(value).length <= 6144)
  write(name, value)
  if (name !== 'WishmasSydneyBoundary') policiesToAttach.push(iam + 'policy/' + name)
}

// Materialize the one supported configuration. Never pass through administrator
// defaults, optional trust accounts or a custom KMS key from the upstream YAML.
delete r.FileAssetsBucketEncryptionKey
delete r.FileAssetsBucketEncryptionKeyAlias
delete r.CdkBoostrapPermissionsBoundaryPolicy
Outputs.FileAssetKeyArn.Value = 'AWS_MANAGED_KEY'
Outputs.FileAssetKeyArn.Export.Name = 'CdkBootstrap-hnb659fds-FileAssetKeyArn'
const bucket = r.StagingBucket.Properties
bucket.BucketName = assets.split(':::')[1]
delete bucket.AccessControl
bucket.BucketEncryption = {
  ServerSideEncryptionConfiguration: [{ ServerSideEncryptionByDefault: { SSEAlgorithm: 'AES256' } }],
}
bucket.PublicAccessBlockConfiguration = bucket.PublicAccessBlockConfiguration['Fn::If'][1]
const repo = r.ContainerAssetsRepository.Properties
repo.RepositoryName = 'cdk-hnb659fds-container-assets-' + id + '-' + region
delete repo.RepositoryPolicyText // No container images or EMR in this assembly.
const v = allow('ssm', 'GetParameter GetParameters', version)
const status = allow(
  'cloudformation',
  'DescribeStacks DescribeStackResources DescribeStackEvents ListStackResources GetTemplate',
  [stack, toolkit],
)
const inline = (...s) => [{ PolicyName: 'WishmasOnly', PolicyDocument: doc(...s) }]
for (const [name, x] of Object.entries(r)) {
  if (x.Type !== 'AWS::IAM::Role') continue
  const props = x.Properties
  delete props.PermissionsBoundary
  const roleName = props.RoleName['Fn::Sub'].replace('${Qualifier}', 'hnb659fds')
  props.RoleName = { 'Fn::Sub': roleName }
  if (name === 'CloudFormationExecutionRole') {
    props.ManagedPolicyArns = policiesToAttach
    continue
  }
  delete props.ManagedPolicyArns
  props.AssumeRolePolicyDocument = doc({
    Effect: 'Allow',
    Action: ['sts:AssumeRole', 'sts:TagSession'],
    Principal: { AWS: iam + 'root' },
    Condition: { ArnEquals: { 'aws:PrincipalArn': principal }, Null: { 'sts:ExternalId': 'true' } },
  })
}
r.LookupRole.Properties.Policies = inline(v, status, allow('sts', 'GetCallerIdentity', '*'))
r.DeploymentActionRole.Properties.Policies = inline(
  v,
  status,
  allow(
    'cloudformation',
    'CreateChangeSet DescribeChangeSet DescribeChangeSetHooks DeleteChangeSet ExecuteChangeSet CreateStack UpdateStack DeleteStack UpdateTerminationProtection RollbackStack ContinueUpdateRollback CancelUpdateStack ListChangeSets GetStackPolicy',
    stack,
  ),
  allow('cloudformation', 'ListStacks ValidateTemplate GetTemplateSummary', '*', local),
  allow('iam', 'PassRole', iam + 'role/cdk-hnb659fds-cfn-exec-role-' + id + '-' + region, {
    StringEquals: { 'iam:PassedToService': 'cloudformation.amazonaws.com' },
  }),
  allow('s3', 'GetBucketLocation GetBucketVersioning GetEncryptionConfiguration ListBucket', assets),
  allow('s3', 'GetObject GetObjectVersion', assets + '/*'),
  allow('sts', 'GetCallerIdentity', '*'),
)
r.FilePublishingRoleDefaultPolicy.Properties.PolicyDocument = doc(
  allow(
    's3',
    'GetBucketLocation GetBucketVersioning GetEncryptionConfiguration ListBucket ListBucketMultipartUploads',
    assets,
  ),
  allow(
    's3',
    'GetObject GetObjectVersion PutObject AbortMultipartUpload ListMultipartUploadParts',
    assets + '/*',
  ),
)
// Keep CDK's repository-specific image policy. Login tokens do not grant repository access.
for (const key of ['FilePublishingRoleDefaultPolicy', 'ImagePublishingRoleDefaultPolicy']) {
  r[key].Properties.PolicyName = key
}
r.CdkBootstrapVersion.Properties.Name = '/cdk-bootstrap/hnb659fds/version'
const template = { Description: 'Wishmas Sydney CDK bootstrap, version 34', Resources: r, Outputs }
const raw = JSON.stringify(template)
assert(!/AdministratorAccess|ReadOnlyAccess|Fn::If|\$\{Qualifier\}|TrustedAccounts/.test(raw))
assert.equal(Object.keys(r).length, 11)
assert(JSON.stringify(template, null, 2).length < 51200)
write('bootstrap', template)
console.log('Generated local bootstrap and five managed policy documents in ' + folder)
