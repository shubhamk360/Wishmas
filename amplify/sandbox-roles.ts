import { Aspects, Aws, CfnResource, Stack, Tags } from 'aws-cdk-lib'

// Bound only the reviewed sandbox. CDK also creates low-level roles for its S3 helpers.
export function limitSandboxRoles(stack: Stack) {
  if (!stack.stackName.startsWith('amplify-wishmas-wishmas-sandbox-')) return
  Tags.of(stack).add('WishmasScope', 'wishmas-syd')
  Aspects.of(stack).add({
    visit(resource) {
      if (!CfnResource.isCfnResource(resource)) return
      if (resource.cfnResourceType === 'AWS::IAM::ManagedPolicy') {
        resource.addPropertyOverride('Path', '/wishmas-syd/catalogue/')
      }
      if (resource.cfnResourceType !== 'AWS::IAM::Role') return
      const path = resource.node.path
      const purpose = [
        ['/auth/amplifyAuth/', 'identity'],
        ['/wishmas-operations-lambda/', 'operations'],
        ['LambdaDataSource/ServiceRole/', 'resolver'],
        ['/Custom::CDKBucketDeployment', 'publish'],
        ['/Custom::S3AutoDeleteObjects', 'cleanup'],
      ] as const
      const match = purpose.find(([part]) => path.includes(part))
      if (!match) throw new Error('Review new sandbox IAM role before deployment: ' + path)
      resource.addPropertyOverride('Path', '/wishmas-syd/' + match[1] + '/')
      resource.addPropertyOverride(
        'PermissionsBoundary',
        'arn:aws:iam::' + Aws.ACCOUNT_ID + ':policy/WishmasSydneyBoundary',
      )
    },
  })
}
