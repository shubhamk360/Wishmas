import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useBoard } from '../../services/Board'
import { money } from '../home/board'
import { Photo } from '../home/Letters'
import { Mail } from '../../components/Winter'
export function Dashboard() {
  const { profile, wishes, api, mine, saved, gifts, sent, received, messages } = useBoard()
  const navigate = useNavigate()
  const [error, fail] = useState('')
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
              {w.state === 'open' && w.targetPaise
                ? money(w.raisedPaise) + ' of ' + money(w.targetPaise)
                : w.state}
            </div>
          </div>
        </div>
      ))
  const offers = (inbox: boolean) =>
    (inbox ? received : sent).map((o) => (
      <div className="entry" key={o.id}>
        {o.photo && <img src={o.photo} alt="Offered item" />}
        <div>
          {title(o.wishId)} · <strong>{o.status}</strong>
          <p>
            {inbox ? 'From ' + o.from + ' · ' : ''}
            {o.condition} · {o.note}
          </p>
          {inbox && o.status === 'pending' && (
            <div className="row-actions mt-3">
              {[true, false].map((accept) => (
                <button
                  key={String(accept)}
                  className={accept ? 'btn green' : 'text-link'}
                  onClick={async () => {
                    try {
                      await api.execute({ kind: 'decide', accept, id: o.id })
                    } catch (e) {
                      fail((e as Error).message)
                    }
                  }}
                >
                  {accept ? 'Accept' : 'Decline'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    ))
  const sections = [
    ['My wishes', collection(mine)],
    ['Saved wishes', collection(saved)],
    [
      'My contributions',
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
    ['My offers', offers(false)],
    ['Received offers', offers(true)],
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
          <b>{money(gifts.reduce((s, g) => s + g.amount, 0))}</b> contributed
        </div>
        <div>
          <b>
            {
              new Set([...gifts, ...sent.filter((o) => o.status === 'accepted')].map((g) => g.wishId))
                .size
            }
          </b>
          wishes helped
        </div>
        <div>
          <b>{saved.length}</b>saved letters
        </div>
      </section>
      {error && <p role="alert">{error}</p>}
      <div className="scrapbook">
        {sections.map(([heading, items]) => (
          <section className="sheet" key={heading}>
            <h2>{heading}</h2>
            {items.length ? items : <p>Nothing here yet.</p>}
          </section>
        ))}
      </div>
    </section>
  )
}
