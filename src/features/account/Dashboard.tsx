import { Addresses, Decision, useAction } from './Delivery'
import { Link, useNavigate, useLocation } from 'react-router'
import { useBoard } from '../../services/Board'
import { money } from '../home/board'
import { Photo } from '../home/Letters'
import { Mail } from '../../components/Winter'
export function Dashboard() {
  const { profile, wishes, api, mine, saved, gifts, sent, received, messages } = useBoard()
  const navigate = useNavigate()
  const { search } = useLocation()
  const run = useAction()
  const lookup = (id: string) => wishes.find((w) => w.id === id)
  const title = (id: string) => (
    <Link className="text-link" to={'/wish/' + id}>
      {lookup(id)?.title}
    </Link>
  )
  const collection = (ids: string[]) =>
    wishes
      .filter((w) => ids.includes(w.id))
      .map((w) => (
        <div className="entry" key={w.id}>
          <Photo wish={w} />
          <div>
            {title(w.id)}
            <div>
              {w.state === 'group' ? money(w.raisedPaise) + ' of ' + money(w.targetPaise) : w.state}
            </div>
          </div>
        </div>
      ))
  const offers = (inbox: boolean) =>
    (inbox ? received : sent).map((o) => (
      <div className="entry" key={o.id}>
        <div>
          {title(o.wishId)} · <strong>{o.status}</strong>
          <p>
            {inbox ? 'From ' + o.from + ' · ' : ''}
            {o.method === 'direct' ? 'New gift' : o.condition} · {o.note}
          </p>
          {o.method !== 'direct' && (
            <>
              <b>{o.itemName}</b>
              <p>{o.details}</p>
              <div className="flex flex-wrap">
                {[o.photo, ...(o.photos ?? [])].map(
                  (src, i) =>
                    src && (
                      <a href={src} download="item.jpg" key={i}>
                        <img src={src} alt="Offered item" />
                      </a>
                    ),
                )}
              </div>
            </>
          )}
          <p>{o.message}</p>
          {inbox && o.status === 'pending' && <Decision offer={o} />}
          {!inbox && o.status === 'pending' && (
            <button
              className="text-link"
              onClick={() => run({ kind: 'delivery', op: 'withdraw', id: o.id })}
            >
              Withdraw offer
            </button>
          )}
          <Link className="text-link block" to={'/delivery/' + o.id}>
            {o.stage ? 'Delivery · ' + o.stage : 'Review offer'}
          </Link>
          {o.card && (
            <Link className="text-link" to={'/postcard/' + o.id}>
              Open postcard
            </Link>
          )}
        </div>
      </div>
    ))
  const sections = [
    ['My wishes', collection(mine)],
    ['Received offers', offers(true)],
    ['My gifting', offers(false)],
    ['Saved wishes', collection(saved)],
    [
      'Virtual pledges · No payments',
      gifts.map((g, i) => (
        <div key={i} className="entry">
          <div>
            {title(g.wishId)} · {money(g.amount)} · {lookup(g.wishId)?.state}{' '}
            {g.anonymous ? '· Anonymous' : ''}
            <small className="block">{new Date(g.created).toLocaleDateString('en-IN')}</small>
            <p>{g.message}</p>
          </div>
        </div>
      )),
    ],

    [
      'Christmas mail',
      messages.map((m, i) => (
        <div key={i} className="entry">
          <div>
            {title(m.wishId)} · {m.from}
            <p>{m.message}</p>
          </div>
        </div>
      )),
    ],
  ] as const
  return (
    <section className="page shell">
      <h1 className="flourish">My Christmas</h1>
      <div className="row-actions my-6 justify-center">
        <strong>
          {profile?.name} · {profile?.city}
        </strong>
        <Link className="text-link" to="/profile">
          Edit profile
        </Link>
        <button
          className="text-link"
          onClick={async () => {
            navigate('/', { replace: true })
            await api.logout()
          }}
        >
          Sign out
        </button>
      </div>
      <section className="impact">
        <Mail className="w-24" />
        <div>
          <b>{sent.filter((o) => o.status === 'completed').length}</b>Delivered
        </div>
        <div>
          <b>{received.filter((o) => o.status === 'completed').length}</b>Wishes received
        </div>
        <div>
          <b>{sent.filter((o) => o.card).length}</b>Postcards received
        </div>
        <div>
          <b>{money(gifts.reduce((s, g) => s + g.amount, 0))}</b> Virtual pledges
        </div>
      </section>
      <div className="row-actions justify-center my-6">
        <Link className="text-link" to="/dashboard/addresses">
          My addresses
        </Link>
        <Link className="text-link" to="/dashboard/notifications">
          Notifications
        </Link>
      </div>
      <div className="scrapbook">
        {sections.map(([heading, items]) => (
          <section className="sheet" key={heading}>
            <h2>{heading}</h2>
            {items.length ? items : <p>Nothing here yet.</p>}
          </section>
        ))}
        <section className="sheet">
          <h2>Postcard collection</h2>
          {[...sent, ...received]
            .filter((o) => o.card)
            .map((o) => (
              <Link key={o.id} className="text-link block" to={'/postcard/' + o.id}>
                {sent.includes(o) ? 'Received' : 'Sent'} · {lookup(o.wishId)?.title}
              </Link>
            ))}
        </section>
      </div>
      {import.meta.env.DEV && new URLSearchParams(search).get('tools') === '1' && api.reset && (
        <button
          className="text-link mt-12"
          onClick={() => {
            if (confirm('Erase this browser’s accounts and letters?'))
              void api.reset?.().then(() => location.reload())
          }}
        >
          Clear browser data
        </button>
      )}
    </section>
  )
}
export function Inbox() {
  const { notices, muted } = useBoard(),
    run = useAction()
  return (
    <div className="page shell">
      <section className="sheet fields max-w-xl mx-auto">
        <h2>Christmas notifications</h2>
        <Link className="text-link" to="/dashboard">
          My Christmas
        </Link>
        <button className="text-link" onClick={() => run({ kind: 'mute', value: !muted })}>
          {muted ? 'Show' : 'Hide'} unread count
        </button>
        <button className="text-link" onClick={() => run({ kind: 'read' })}>
          Mark all as read
        </button>
        {!notices.length && <p>Your mailbox is quiet.</p>}
        {notices.map((n) => (
          <div key={n.id}>
            <Link to="/dashboard" onClick={() => run({ kind: 'read', id: n.id })}>
              {n.read ? '' : 'New · '}
              {n.text === 'Group gift fully pledged · Simulated fulfilment'
                ? 'Group gift fully pledged · No money transferred'
                : n.text}
            </Link>{' '}
            {!n.read && (
              <button className="text-link" onClick={() => run({ kind: 'read', id: n.id })}>
                Mark as read
              </button>
            )}
          </div>
        ))}
      </section>
    </div>
  )
}
export function AddressBook() {
  return (
    <div className="page shell max-w-xl">
      <Link className="text-link" to="/dashboard">
        My Christmas
      </Link>
      <Addresses />
    </div>
  )
}
