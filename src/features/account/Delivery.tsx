import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Mail } from '../../components/Winter'
import { useBoard } from '../../services/Board'
import { addressText, places, type Action, type Offer, type Place } from '../../services/contracts'
import { product } from '../../services/products'
import { Photo } from '../home/Letters'

export function useAction() {
  const { api } = useBoard()
  return async (action: Action) => {
    try {
      await api.execute(action)
    } catch (e) {
      alert((e as Error).message)
    }
  }
}
export function Addresses() {
  const { addresses } = useBoard(),
    run = useAction()
  const [label, set] = useState<Place>('Home')
  const current = addresses.find((a) => a.label === label)
  return (
    <section className="sheet fields">
      <h2>My addresses</h2>
      <p>
        Choose a fictional location only. These details cannot be used for deliveries. Saving makes this
        the default.
      </p>
      {addresses.map((a, i) => (
        <div key={a.label}>
          <strong>
            {a.label} {!i && '· Default'}
          </strong>
          <p>{addressText(a.site)}</p>
          <div className="row-actions">
            {!!i && (
              <button
                className="text-link"
                onClick={() => run({ kind: 'address', op: 'default', label: a.label })}
              >
                Set default
              </button>
            )}
            <button
              className="text-link"
              onClick={() => run({ kind: 'address', op: 'remove', label: a.label })}
            >
              Delete {a.label}
            </button>
          </div>
        </div>
      ))}
      <form
        className="fields"
        onSubmit={(e) => {
          e.preventDefault()
          void run({
            kind: 'address',
            op: 'save',
            label,
            site: new FormData(e.currentTarget).get('site') as Place,
          })
        }}
      >
        <label>
          Address label
          <select value={label} onChange={(e) => set(e.target.value as Place)}>
            {places.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Fictional location
          <select name="site" key={label + current?.site} defaultValue={current?.site ?? label}>
            {places.map((p) => (
              <option key={p} value={p}>
                {addressText(p)}
              </option>
            ))}
          </select>
        </label>
        <button className="btn green">{current ? 'Update' : 'Add'} demo address</button>
      </form>
    </section>
  )
}
export function Decision({ offer: o }: { offer: Offer }) {
  const { addresses } = useBoard(),
    run = useAction()
  const [accept, set] = useState(false)
  return (
    <div className="fields mt-3">
      <div className="row-actions">
        <button className="btn green" onClick={() => set(!accept)}>
          Accept
        </button>
        <button className="text-link" onClick={() => run({ kind: 'decide', id: o.id, accept: false })}>
          Decline
        </button>
      </div>
      {accept &&
        (!addresses.length ? (
          <Addresses />
        ) : (
          <form
            key={JSON.stringify(addresses)}
            className="fields"
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              const chosen = addresses.find((a) => a.label === form.get('address'))
              void run({
                kind: 'decide',
                id: o.id,
                accept: true,
                label: chosen?.label,
                site: chosen?.site,
                adult: form.has('agree'),
                consent: form.has('agree'),
              })
            }}
          >
            <label>
              Share one fictional address
              <select
                name="address"
                onChange={(e) => {
                  const box = e.currentTarget.form?.elements.namedItem('agree')
                  if (box instanceof HTMLInputElement) box.checked = false
                }}
              >
                {addresses.map((a) => (
                  <option key={a.label} value={a.label}>
                    {a.label} · {addressText(a.site)}
                  </option>
                ))}
              </select>
            </label>
            <p>
              By accepting this gift offer, you agree to share your selected delivery details with this
              Santa so they can send your gift. Only share an address you are comfortable disclosing.
            </p>
            <small>Revoking access cannot erase information already viewed or copied.</small>
            <label className="check">
              <input name="agree" type="checkbox" required />I agree to share this fictional address and
              phone number. I am an adult receiving this gift for myself or as the child’s parent or
              guardian.
            </label>
            <button className="btn red">Approve and reserve</button>
          </form>
        ))}
    </div>
  )
}
function Grant({ offer }: { offer: Offer }) {
  const { api } = useBoard()
  const [remaining, tick] = useState(0),
    [details, show] = useState('')
  useEffect(() => {
    const update = () => tick(Math.max(0, Math.ceil(((offer.deadline ?? 0) - Date.now()) / 1000)))
    update()
    const hide = () => {
      if (document.hidden) show('')
    }
    document.addEventListener('visibilitychange', hide)
    const timer = setInterval(update, 1000)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [offer.deadline])
  if (!remaining) return <p>Checking reservation…</p>
  return (
    <>
      <strong>
        Reserved for {Math.floor(remaining / 3600)}h {Math.floor(remaining / 60) % 60}m {remaining % 60}s
      </strong>
      <button
        className="text-link"
        onClick={() =>
          api
            .delivery(offer.id)
            .then(show)
            .catch(() => show(''))
        }
      >
        View delivery details
      </button>
      {details && (
        <>
          <p>{details}</p>
          <button
            className="text-link"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(await api.delivery(offer.id))
                alert('Demo address copied')
              } catch {
                show('')
              }
            }}
          >
            Copy Address
          </button>
        </>
      )}
    </>
  )
}
function Tracking({ offer: o }: { offer: Offer }) {
  const run = useAction()
  return (
    <form
      className="fields"
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const get = (key: string) => String(data.get(key) ?? '')
        void run({
          kind: 'delivery',
          id: o.id,
          op: o.stage === 'shipped' ? 'update' : 'ship',
          tracking: {
            partner: get('partner'),
            reference: get('reference'),
            date: get('date'),
            link: get('link'),
            note: get('note'),
          },
        })
      }}
    >
      <details>
        <summary>Optional tracking · demo only</summary>
        <label>
          Delivery partner
          <input name="partner" defaultValue={o.tracking?.partner} />
        </label>
        <label>
          Tracking ID
          <input name="reference" defaultValue={o.tracking?.reference} />
        </label>
        <label>
          Tracking URL
          <input
            name="link"
            type="url"
            placeholder="https://www.delhivery.com/track/…"
            defaultValue={o.tracking?.link}
          />
        </label>
        <label>
          Expected delivery
          <input type="date" name="date" defaultValue={o.tracking?.date} />
        </label>
        <label>
          Note
          <input name="note" defaultValue={o.tracking?.note} />
        </label>
      </details>
      <button className="btn red">
        {o.stage === 'shipped' ? 'Update tracking' : 'Mark as shipped'}
      </button>
    </form>
  )
}
export function Delivery() {
  const { id } = useParams(),
    { sent, received, wishes } = useBoard(),
    run = useAction()
  const outgoing = sent.find((x) => x.id === id),
    o = outgoing ?? received.find((x) => x.id === id)
  const w = wishes.find((x) => x.id === o?.wishId)
  if (!o || !w) return <p className="page shell">Delivery unavailable.</p>
  const direct = o.method === 'direct',
    reserved = o.stage === 'reserved' && o.status === 'accepted'
  const timeline = ['Offer sent', 'Reserved', ...(direct ? ['Ordered'] : []), 'Shipped', 'Received']
  const action = (op: 'order' | 'cancel' | 'receive' | 'report' | 'block') =>
    run({ kind: 'delivery', id: o.id, op })
  return (
    <section className="page shell">
      <div className="sheet fields max-w-xl mx-auto">
        <Link className="text-link" to="/dashboard">
          My Christmas
        </Link>
        <h2>{w.title}</h2>
        <Photo wish={w} />
        <p>{[w.brand, w.size, w.colour, w.specs].filter(Boolean).join(' · ')}</p>
        <strong>
          {o.status} · {o.stage}
        </strong>
        <ol className="journey">
          {timeline.map((t, i) => (
            <li key={t} data-done={i <= timeline.findIndex((x) => x.toLowerCase() === o.stage)}>
              {t}
            </li>
          ))}
        </ol>
        <small>
          Ordering and dispatch are self-reported. Fictional simulation only. Do not purchase or ship
          anything.
        </small>
        {reserved && <Grant key={o.id} offer={o} />}
        {reserved && outgoing && direct && (
          <>
            {w.url && product(w.url) && (
              <a className="text-link" target="_blank" rel="noreferrer" href={w.url}>
                Open retailer
              </a>
            )}
            <button className="btn green" onClick={() => action('order')}>
              Mark as ordered
            </button>
          </>
        )}
        {reserved && (
          <button className="text-link" onClick={() => action('cancel')}>
            {outgoing ? 'Cancel commitment' : 'Revoke access and cancel'}
          </button>
        )}
        {o.tracking && (
          <p>
            {[o.tracking.partner, o.tracking.reference, o.tracking.date, o.tracking.note].join(' ')}{' '}
            {o.tracking.link && (
              <a className="text-link" target="_blank" rel="noreferrer" href={o.tracking.link}>
                Track gift
              </a>
            )}
          </p>
        )}
        {outgoing && (o.stage === 'ordered' || o.stage === 'shipped' || (reserved && !direct)) && (
          <Tracking offer={o} />
        )}
        {!outgoing && o.stage === 'shipped' && (
          <button className="btn red" onClick={() => action('receive')}>
            Confirm receipt
          </button>
        )}
        {o.status === 'completed' && (
          <>
            <p className="script">Wish fulfilled!</p>
            {(!outgoing || o.card) && (
              <Link className="btn green" to={'/postcard/' + id}>
                {o.card ? 'Open postcard' : 'Write thank-you postcard'}
              </Link>
            )}
          </>
        )}
        <button className="text-link" disabled={o.reported} onClick={() => action('report')}>
          {o.reported ? 'Issue recorded' : 'Report issue or missing gift'}
        </button>
        <button
          className="text-link"
          onClick={() => {
            if (confirm('Block further gifts and revoke any active sharing?')) void action('block')
          }}
        >
          Report and block
        </button>
      </div>
    </section>
  )
}
export function Postcard() {
  const { id } = useParams(),
    { sent, received } = useBoard(),
    run = useAction()
  const incoming = received.find((o) => o.id === id)
  const o = incoming ?? sent.find((o) => o.id === id)
  const [theme, set] = useState<'Holly' | 'Candy' | 'Snow'>('Holly'),
    [message, write] = useState(''),
    [open, unseal] = useState(false)
  if (!o || o.status !== 'completed' || (!incoming && !o.card)) return <p>Postcard unavailable.</p>
  return (
    <section className="page shell">
      <div className="sheet fields max-w-xl mx-auto">
        <Link className="text-link" to="/dashboard">
          My Christmas
        </Link>
        <h2>Christmas post</h2>
        {!o.card && (
          <>
            <label>
              Stationery
              <select value={theme} onChange={(e) => set(e.target.value as typeof theme)}>
                <option>Holly</option>
                <option>Snow</option>
                <option>Candy</option>
              </select>
            </label>
            <label>
              Thank-you message
              <textarea maxLength={400} value={message} onChange={(e) => write(e.target.value)} />
            </label>
          </>
        )}
        {o.card && !open ? (
          <button onClick={() => unseal(true)}>
            <Mail className="w-48 mx-auto" />
            Unseal your letter
          </button>
        ) : (
          <div className={'thanks ' + (o.card?.theme ?? theme)}>
            <img src="/gift.svg" width="56" className="float-right" alt="Christmas stamp" />
            Dear {o.from},<p>{o.card?.message ?? message}</p>
          </div>
        )}
        {!o.card && (
          <button
            className="btn red"
            disabled={!message.trim()}
            onClick={() => run({ kind: 'card', id: o.id, card: { message, theme } })}
          >
            Send postcard
          </button>
        )}
      </div>
    </section>
  )
}
