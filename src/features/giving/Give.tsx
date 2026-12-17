import { useState, useRef, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { X } from 'lucide-react'
import { useBoard } from '../../services/Board'
import { Upload } from '../../components/Upload'
import { Funding, Photo } from '../home/Letters'
import { money, remaining, type Wish } from '../home/board'
import type { Action, Item } from '../../services/contracts'

export function Give({ wish }: { wish: Wish }) {
  const { mine, api, sent, profile } = useBoard()
  const [params, update] = useSearchParams()
  const dialog = useRef<HTMLDialogElement>(null)
  const lock = useRef(false)
  const [key] = useState(() => crypto.randomUUID())
  const [version] = useState(wish.version ?? 0)
  const left = remaining(wish) / 100
  const [value, set] = useState(String(Math.min(left, 500)))
  const [photo, change] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const [success, done] = useState('')
  const amount = Number(value)
  const valid = Number.isSafeInteger(amount) && amount >= 1 && amount <= left
  function close() {
    const next = new URLSearchParams(params)
    next.delete('give')
    update(next, { replace: true })
  }
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  const blocked = mine.includes(wish.id)
    ? 'This is your letter. Someone else can help.'
    : wish.state !== 'open'
      ? 'This wish is complete.'
      : (wish.version ?? 0) !== version
        ? 'This letter changed. Reopen it for the current balance.'
        : sent.some((o) => o.wishId === wish.id && o.status === 'pending')
          ? 'You have a pending offer.'
          : ''
  return (
    <dialog
      ref={dialog}
      aria-labelledby="giving-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) close()
      }}
    >
      <div className="panel giving">
        <button className="close" aria-label="Close" disabled={busy} onClick={close}>
          <X />
        </button>
        {success ? (
          <div className="celebrate" role="status">
            <div aria-hidden="true">
              {Array.from({ length: 36 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 31) % 100) + '%',
                    background: ['#e9425a', '#39cb96', '#fcbb22', '#7bbfff'][i % 4],
                    animationDelay: (i % 8) * 0.07 + 's',
                  }}
                />
              ))}
            </div>
            <img src="/gift.svg" width="95" alt="" />
            <h2 id="giving-title">{success}</h2>
            <p>
              {wish.targetPaise
                ? money(amount * 100) + ' pledged for ' + wish.name + '.'
                : 'Your offer is awaiting a decision from ' + wish.name + '.'}
            </p>
            {wish.targetPaise > 0 && <Funding wish={wish} />}
            <small>Demo only. No payment or delivery took place.</small>
            <button className="btn green" onClick={close}>
              Continue browsing
            </button>
            <Link to="/dashboard" className="text-link">
              My Christmas
            </Link>
          </div>
        ) : (
          <>
            <div className="giving-title">
              <Photo wish={wish} />
              <h2 id="giving-title">{wish.title}</h2>
            </div>
            <p>
              {wish.story} <b>— {wish.name}</b>
            </p>
            <Funding wish={wish} />
            {!profile ? (
              <Link
                className="btn red"
                to="/login"
                state={{ back: location.pathname + location.search }}
              >
                Sign in to give
              </Link>
            ) : blocked ? (
              <p role="alert">{blocked}</p>
            ) : (
              <form
                className="fields"
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (lock.current || uploading) return
                  const form = new FormData(e.currentTarget)
                  const action: Action = wish.targetPaise
                    ? {
                        kind: 'give',
                        id: wish.id,
                        version,
                        key,
                        amount: amount * 100,
                        anonymous: form.has('anonymous'),
                        message: String(form.get('message') || ''),
                      }
                    : {
                        kind: 'offer',
                        id: wish.id,
                        item: {
                          photo,
                          condition: form.get('condition') as Item['condition'],
                          note: String(form.get('note')).trim(),
                        },
                      }
                  if (action.kind === 'offer' && !action.item.note)
                    return fail('Describe the item before sending.')
                  lock.current = true
                  wait(true)
                  try {
                    await api.execute(action)
                    done(
                      !wish.targetPaise
                        ? 'Offer sent!'
                        : amount === left
                          ? 'Wish fulfilled!'
                          : 'Thank you, Santa!',
                    )
                  } catch (err) {
                    fail((err as Error).message)
                    lock.current = false
                  } finally {
                    wait(false)
                  }
                }}
              >
                {wish.targetPaise ? (
                  <>
                    <label>
                      Your pledge (₹)
                      <input
                        type="number"
                        min="1"
                        max={left}
                        required
                        value={value}
                        onChange={(e) => set(e.target.value)}
                      />
                    </label>
                    <input
                      aria-label="Choose pledge"
                      type="range"
                      min="1"
                      max={left}
                      value={valid ? amount : 1}
                      onChange={(e) => set(e.target.value)}
                    />
                    <div className="quick">
                      {[100, 250, 500, left]
                        .filter((v, i) => i === 3 || v < left)
                        .map((v) => (
                          <button
                            key={v}
                            type="button"
                            aria-pressed={v === amount}
                            onClick={() => set(String(v))}
                          >
                            {v === left ? 'Full gift' : money(v * 100)}
                          </button>
                        ))}
                    </div>
                    <div aria-live="polite">
                      <div className="track">
                        <div
                          style={{
                            width:
                              ((wish.raisedPaise + (valid ? amount * 100 : 0)) / wish.targetPaise) *
                                100 +
                              '%',
                          }}
                        />
                      </div>
                      {valid
                        ? amount === left
                          ? 'You’ll complete this wish!'
                          : money((left - amount) * 100) + ' left after your pledge'
                        : 'Enter whole rupees within the balance.'}
                    </div>
                    <label className="check">
                      <input name="anonymous" type="checkbox" />
                      Give anonymously
                    </label>
                    <label>
                      Christmas message (optional)
                      <textarea
                        rows={2}
                        name="message"
                        maxLength={180}
                        placeholder="A note for the requester"
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label>
                      Condition
                      <select name="condition">
                        <option>Like new</option>
                        <option>Gently used</option>
                        <option>Well used</option>
                      </select>
                    </label>
                    <Upload onBusy={setUploading} photo={photo} change={change} />
                    <label>
                      Description
                      <textarea
                        name="note"
                        required
                        maxLength={180}
                        placeholder="Size, fit and signs of wear"
                      />
                    </label>
                  </>
                )}
                <small>
                  Simulation only. No money or deliveries. Keep personal contact details out of your
                  note.
                </small>
                {error && <span role="alert">{error}</span>}
                <button
                  className="btn red"
                  disabled={busy || uploading || (!!wish.targetPaise && !valid)}
                >
                  {busy ? 'Sending…' : wish.targetPaise ? 'Confirm pledge' : 'Send offer'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </dialog>
  )
}
