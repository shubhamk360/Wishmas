import { defineAuth } from '@aws-amplify/backend'

export const auth = defineAuth({
  loginWith: { email: true },
  userAttributes: {
    givenName: { mutable: true },
    'custom:city': { dataType: 'String', mutable: true, maxLen: 40 },
  },
})
