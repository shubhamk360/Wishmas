import { Amplify, type ResourcesConfig } from 'aws-amplify'
import {
  signIn,
  signUp,
  confirmSignUp,
  resetPassword,
  confirmResetPassword,
  signOut,
  fetchAuthSession,
  fetchUserAttributes,
} from 'aws-amplify/auth'
import { generateClient } from 'aws-amplify/api'
import { Hub } from 'aws-amplify/utils'
import type { Adapter, Action, Board } from './contracts'

const queries = {
  catalogue: 'query Catalogue($cursor:Int){catalogue(cursor:$cursor)}',
  mailbox: 'query Mailbox{mailbox}',
  delivery: 'query Delivery($id:String!){delivery(id:$id)}',
  identify: 'query Identify($url:String!){identify(url:$url)}',
  act: 'mutation Act($input:String!){act(input:$input)}',
  upload: 'mutation Upload($input:String!){upload(input:$input)}',
}
export async function cloud(): Promise<Adapter> {
  const files = import.meta.glob('/amplify_outputs.json', { import: 'default' })
  // Hosted builds use only public Cognito and AppSync settings. Local sandboxes use the ignored outputs file.
  const hosted = import.meta.env.VITE_WISHMAS_PUBLIC_CONFIG
  const config = hosted ? JSON.parse(hosted) : await files['/amplify_outputs.json']?.()
  if (!config) throw Error('Missing Amplify outputs')
  Amplify.configure(config as ResourcesConfig)
  const client = generateClient()
  async function request(
    field: keyof typeof queries,
    variables: Record<string, unknown> = {},
    guest = false,
  ) {
    const result = await client.graphql({
      query: queries[field],
      variables,
      authMode: guest ? 'iam' : 'userPool',
    })
    if (!('data' in result) || result.errors?.length || typeof result.data?.[field] !== 'string')
      throw Error('We couldn’t complete that request. Please try again.')
    return result.data[field] as string
  }
  async function execute(action: Action) {
    const a = structuredClone(action)
    const photos = a.kind === 'publish' ? a.letter : a.kind === 'offer' ? a.item : undefined
    if (photos) {
      const encode = async (src: string) => {
        if (!src) return ''
        if (src.startsWith('https://')) return 'image:' + new URL(src).pathname.split('/').pop()
        return request('upload', { input: src })
      }
      photos.photo = await encode(photos.photo)
      if (photos.photos) photos.photos = await Promise.all(photos.photos.map(encode))
    }
    return request('act', { input: JSON.stringify(a) })
  }
  type Page = Board & { next: number | null; revision: number }
  async function read() {
    const guest = !(await fetchAuthSession()).tokens
    for (let retry = 0; retry < 3; retry++) {
      const board: Page = JSON.parse(await request('catalogue', { cursor: 0 }, guest))
      while (board.next !== null) {
        const more: Page = JSON.parse(await request('catalogue', { cursor: board.next }, guest))
        if (more.revision !== board.revision) break
        board.wishes.push(...more.wishes)
        board.next = more.next
      }
      if (board.next !== null) continue
      if (guest) return board
      const mail: Page = JSON.parse(await request('mailbox'))
      if (!mail.profile) {
        const attrs = await fetchUserAttributes()
        await execute({
          kind: 'profile',
          profile: { name: attrs.given_name ?? 'Santa', city: attrs['custom:city'] ?? '' },
        })
        continue
      }
      if (mail.revision === board.revision) return { ...mail, wishes: board.wishes }
    }
    throw Error('The board changed. Refresh to try again.')
  }
  return {
    execute,
    read,
    delivery: (id) => request('delivery', { id }),
    identify: async (url) => JSON.parse(await request('identify', { url })),
    subscribe: (refresh) =>
      Hub.listen('auth', ({ payload }) => {
        if (payload.event === 'signedOut') refresh()
      }),
    logout: () => signOut(),
    async authenticate({ email: username, password }, registration) {
      if (registration) {
        const result = await signUp({
          username,
          password,
          options: {
            userAttributes: {
              email: username,
              given_name: registration.name,
              'custom:city': registration.city,
            },
          },
        })
        if (!result.isSignUpComplete) throw Error('VERIFY')
      }
      const result = await signIn({ username, password })
      if (result.nextStep.signInStep === 'CONFIRM_SIGN_UP') throw Error('VERIFY')
      if (!result.isSignedIn) throw Error('Additional sign-in step required.')
    },
    async verify(username, confirmationCode) {
      await confirmSignUp({ username, confirmationCode })
    },
    async recover(username, confirmationCode, newPassword) {
      if (confirmationCode && newPassword)
        await confirmResetPassword({ username, confirmationCode, newPassword })
      else await resetPassword({ username })
    },
  }
}
