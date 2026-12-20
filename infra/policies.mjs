// Account IDs are substituted only in the ignored local output directory.
export const region = 'ap-southeast-2'
export const doc = (...Statement) => ({ Version: '2012-10-17', Statement })
export const allow = (service, verbs, Resource, Condition) => ({
  Effect: 'Allow',
  Action: verbs.split(/\s+/).map((v) => service + ':' + v),
  Resource,
  Condition,
})

export function policies(id) {
  const arn = (service, resource) => 'arn:aws:' + service + ':' + region + ':' + id + ':' + resource
  const iam = 'arn:aws:iam::' + id + ':'
  const role = iam + 'role/wishmas-syd/'
  const catalogue = iam + 'policy/wishmas-syd/catalogue/*'
  const boundary = iam + 'policy/WishmasSydneyBoundary'
  const asset = 'arn:aws:s3:::cdk-hnb659fds-assets-' + id + '-' + region
  const bucket = 'arn:aws:s3:::amplify-wishmas-*'
  const table = arn('dynamodb', 'table/amplify-wishmas-*')
  const fn = arn('lambda', 'function:amplify-wishmas-*')
  const log = arn('logs', 'log-group:amplify-wishmas-*')
  const api = arn('appsync', 'apis/*')
  const local = { StringEquals: { 'aws:RequestedRegion': region } }
  const owned = { StringEquals: { 's3:ResourceAccount': id } }
  const purpose = (...paths) => ({ ArnLike: { 'aws:PrincipalArn': paths.map((p) => role + p + '/*') } })
  const helper = (...paths) => ({ ...purpose(...paths), ...owned })
  const pass = (service, ...paths) =>
    allow(
      'iam',
      'PassRole',
      paths.map((p) => role + p + '/*'),
      { StringEquals: { 'iam:PassedToService': service + '.amazonaws.com' } },
    )
  const tagged = { StringEquals: { 'aws:ResourceTag/WishmasScope': 'wishmas-syd' } }
  const createTagged = {
    StringEquals: { ...local.StringEquals, 'aws:RequestTag/WishmasScope': 'wishmas-syd' },
  }
  const actions = (type, service, resource, exclude = []) =>
    allow(
      service,
      type
        .filter((a) => a.startsWith(service + ':') && !exclude.includes(a.split(':')[1]))
        .map((a) => a.split(':')[1])
        .join(' '),
      resource,
    )
  return {
    // A ceiling, never a grant. Separate by IAM path so the guest role cannot use
    // runtime permissions even if someone changes its inline policy.
    WishmasSydneyBoundary: doc(
      allow('appsync', 'GraphQL', api + '/types/Query/fields/catalogue', purpose('identity')),
      allow('lambda', 'InvokeFunction', fn, purpose('resolver')),
      allow(
        'logs',
        'CreateLogGroup CreateLogStream PutLogEvents',
        [log, arn('logs', 'log-group:/aws/lambda/amplify-wishmas-*')],
        purpose('operations', 'publish', 'cleanup'),
      ),
      allow(
        'dynamodb',
        'GetItem PutItem UpdateItem Query ConditionCheckItem',
        [table, table + '/index/pending'],
        purpose('operations'),
      ),
      allow(
        's3',
        'GetObject PutObject',
        [bucket + '/stage/*', bucket + '/images/*'],
        helper('operations'),
      ),
      allow('s3', 'DeleteObject', bucket + '/images/*', helper('operations')),
      allow(
        's3',
        'GetObject GetObjectVersion ListBucket GetBucketLocation',
        [asset, asset + '/*'],
        helper('publish'),
      ),
      allow(
        's3',
        'ListBucket ListBucketVersions GetBucketLocation GetBucketVersioning DeleteObject DeleteObjectVersion',
        [bucket, bucket + '/*'],
        helper('publish', 'cleanup'),
      ),
      allow('s3', 'PutBucketPolicy GetBucketPolicy', bucket, helper('cleanup')),
      allow('s3', 'GetBucketTagging', 'arn:aws:s3:::amplify-wishmas-wishmas-s-*', helper('cleanup')),
      allow(
        's3',
        'GetObject GetObjectVersion PutObject PutObjectTagging AbortMultipartUpload',
        bucket + '/*',
        helper('publish'),
      ),
    ),
    WishmasSydneyRoles: doc(
      allow('iam', 'CreateRole PutRolePermissionsBoundary', role + '*', {
        ArnEquals: { 'iam:PermissionsBoundary': boundary },
      }),
      allow(
        'iam',
        'GetRole ListAttachedRolePolicies ListRolePolicies GetRolePolicy TagRole UntagRole UpdateRole UpdateRoleDescription DeleteRole',
        role + '*',
      ),
      allow('iam', 'PutRolePolicy DeleteRolePolicy UpdateAssumeRolePolicy', role + '*', {
        ArnEquals: { 'iam:PermissionsBoundary': boundary },
      }),
      allow('iam', 'AttachRolePolicy DetachRolePolicy', role + 'identity/*', {
        ArnLike: { 'iam:PolicyARN': catalogue },
      }),
      allow(
        'iam',
        'AttachRolePolicy DetachRolePolicy',
        ['operations', 'publish', 'cleanup'].map((p) => role + p + '/*'),
        {
          ArnEquals: {
            'iam:PolicyARN': 'arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole',
          },
        },
      ),
      allow(
        'iam',
        'CreatePolicy GetPolicy GetPolicyVersion ListPolicyVersions ListEntitiesForPolicy CreatePolicyVersion DeletePolicyVersion DeletePolicy TagPolicy UntagPolicy',
        catalogue,
      ),
      // Nested stacks inherit the parent's service role. Only CloudFormation may receive it.
      allow('iam', 'PassRole', iam + 'role/cdk-hnb659fds-cfn-exec-role-' + id + '-' + region, {
        StringEquals: { 'iam:PassedToService': 'cloudformation.amazonaws.com' },
      }),
      pass('appsync', 'resolver'),
      pass('lambda', 'operations', 'publish', 'cleanup'),
      pass('cognito-identity', 'identity'),
    ),
    WishmasSydneyCompute: doc(
      allow(
        'cloudformation',
        'CreateStack DescribeStacks DescribeStackEvents DescribeStackResources ListStackResources GetStackPolicy GetTemplate SetStackPolicy UpdateStack DeleteStack UpdateTerminationProtection ContinueUpdateRollback RollbackStack',
        arn('cloudformation', 'stack/amplify-wishmas-wishmas-*/*'),
      ),
      allow('cloudformation', 'ListStacks ValidateTemplate', '*', local),
      allow(
        'lambda',
        'CreateFunction DeleteFunction GetFunction GetFunctionConfiguration GetFunctionCodeSigningConfig GetFunctionRecursionConfig GetFunctionScalingConfig GetRuntimeManagementConfig GetPolicy RemovePermission UpdateFunctionCode UpdateFunctionConfiguration ListTags TagResource UntagResource',
        fn,
      ),
      allow('lambda', 'InvokeFunction', [
        arn('lambda', 'function:amplify-wishmas-wishmas-s-CustomS3AutoDeleteObject-*'),
        arn('lambda', 'function:amplify-wishmas-wishmas-s-CustomCDKBucketDeploymen-*'),
      ]),
      allow('lambda', 'AddPermission', fn, {
        StringEquals: { 'lambda:Principal': 'events.amazonaws.com' },
      }),
      allow(
        'lambda',
        'PublishLayerVersion ListLayerVersions DeleteLayerVersion GetLayerVersion',
        [
          arn('lambda', 'layer:modelIntrospectionSchemaBucketDeploymentAwsCliLayer13C432F7'),
          arn('lambda', 'layer:modelIntrospectionSchemaBucketDeploymentAwsCliLayer13C432F7:*'),
          arn('lambda', 'layer:amplifyDataAmplifyCodegenAssetsAmplifyCodegenAssetsDeploymentAwsCliLayerE322F905'),
          arn('lambda', 'layer:amplifyDataAmplifyCodegenAssetsAmplifyCodegenAssetsDeploymentAwsCliLayerE322F905:*'),
        ],
      ),
      allow(
        'lambda',
        'PublishLayerVersion ListLayerVersions DeleteLayerVersion GetLayerVersion',
        arn('lambda', 'layer:amplify-wishmas-*'),
      ),
      allow(
        'logs',
        'CreateLogGroup DeleteLogGroup PutRetentionPolicy DeleteRetentionPolicy ListTagsForResource TagResource UntagResource GetDataProtectionPolicy',
        log,
      ),
      allow('logs', 'DescribeLogGroups DescribeIndexPolicies', '*', local),
      allow(
        'events',
        'DescribeRule ListTagsForResource ListTargetsByRule PutRule PutTargets RemoveTargets DeleteRule TagResource UntagResource',
        arn('events', 'rule/amplify-wishmas-*'),
      ),
      allow('events', 'ListRules', '*', local),
      allow(
        'ssm',
        'PutParameter GetParameter GetParameters DeleteParameter AddTagsToResource RemoveTagsFromResource ListTagsForResource',
        arn('ssm', 'parameter/amplify/resource_reference/wishmas/wishmas-sandbox-*/*'),
      ),
      allow(
        'ssm',
        'GetParameter GetParameters',
        arn('ssm', 'parameter/cdk-bootstrap/hnb659fds/version'),
      ),
      allow('ssm', 'DescribeParameters', '*', local),
      allow('s3', 'GetObject GetObjectVersion', asset + '/*', owned),
      allow('s3', 'GetBucketLocation ListBucket', asset, owned),
    ),
    WishmasSydneyStorage: doc(
      allow('s3', 'CreateBucket', bucket, { StringEquals: { 's3:locationconstraint': region } }),
      allow(
        's3',
        'DeleteBucket GetBucketPolicy PutBucketPolicy DeleteBucketPolicy GetBucketAcl GetBucketCORS PutBucketCORS GetBucketLocation GetBucketVersioning GetBucketLogging GetBucketNotification GetBucketOwnershipControls GetBucketPublicAccessBlock PutBucketPublicAccessBlock GetBucketTagging PutBucketTagging GetBucketWebsite GetBucketObjectLockConfiguration GetEncryptionConfiguration GetLifecycleConfiguration PutLifecycleConfiguration GetReplicationConfiguration GetAccelerateConfiguration GetBucketAbac ListBucket ListBucketVersions ListTagsForResource TagResource UntagResource',
        bucket,
        owned,
      ),
      allow('s3', 'ListAllMyBuckets', '*'),
      allow(
        'dynamodb',
        'CreateTable DescribeTable UpdateTable DeleteTable DescribeTimeToLive UpdateTimeToLive ListTagsOfResource TagResource UntagResource DescribeContinuousBackups DescribeContributorInsights DescribeKinesisStreamingDestination GetResourcePolicy',
        table,
      ),
      allow('dynamodb', 'ListTables', '*', local),
    ),
    // AWS generates these IDs. No Cognito admin operations or AppSync data-plane access.
    WishmasSydneyApi: doc(
      allow('cognito-idp', 'CreateUserPool', '*', createTagged),
      allow('cognito-idp', 'ListUserPools', '*', local),
      allow(
        'cognito-idp',
        'DescribeUserPool DeleteUserPool UpdateUserPool GetUserPoolMfaConfig SetUserPoolMfaConfig AddCustomAttributes ListTagsForResource TagResource UntagResource CreateUserPoolClient DescribeUserPoolClient UpdateUserPoolClient DeleteUserPoolClient ListUserPoolClients ListUserPoolClientSecrets',
        arn('cognito-idp', 'userpool/*'),
        tagged,
      ),
      allow('cognito-identity', 'CreateIdentityPool', '*', createTagged),
      allow('cognito-identity', 'ListIdentityPools SetIdentityPoolRoles', '*', local),
      allow(
        'cognito-identity',
        'DescribeIdentityPool UpdateIdentityPool DeleteIdentityPool ListTagsForResource TagResource UntagResource GetIdentityPoolRoles',
        arn('cognito-identity', 'identitypool/*'),
        tagged,
      ),
      allow('appsync', 'CreateGraphqlApi', '*', createTagged),
      allow('appsync', 'ListGraphqlApis', '*', local),
      allow('appsync', 'DeleteGraphqlApi UpdateGraphqlApi TagResource UntagResource', api, tagged),
      actions(graphql, 'appsync', api, [
        'CreateGraphqlApi',
        'ListGraphqlApis',
        'DeleteGraphqlApi',
        'UpdateGraphqlApi',
        'TagResource',
        'UntagResource',
      ]),
    ),
  }
}

import { readFileSync } from 'node:fs'
const handlers = JSON.parse(readFileSync(new URL('./handlers.json', import.meta.url)))
const graphql = [
  ...new Set(
    Object.entries(handlers)
      .filter(([name]) => name.startsWith('AWS::AppSync::'))
      .flatMap(([, values]) => values),
  ),
]
