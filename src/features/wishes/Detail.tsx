import { Link, useNavigate, useParams } from 'react-router'
import { useBoard } from '../../services/Board'
import { editable } from '../../services/rules'
import { Photo, Funding, Save } from '../home/Letters'
export function Detail() {
  const { id } = useParams(),
    navigate = useNavigate()
  const { wishes, mine, received, sent, api } = useBoard()
  const w = wishes.find((w) => w.id === id)
  if (!w)
    return (
      <div className="page shell">
        Letter unavailable.{' '}
        <Link className="text-link" to="/explore">
          Explore wishes
        </Link>
      </div>
    )
  const own = mine.includes(w.id)
  return (
    <section className="page shell">
      <div className="detail sheet">
        <div className="detail-photo">
          <Photo wish={w} />
          <Save wish={w} />
        </div>
        <div className="fields">
          <small>
            {w.category} · {w.targetPaise ? 'New' : 'Pre-loved'}
          </small>
          <h1>{w.title}</h1>
          <p className="script">Dear Santa,</p>
          <p>{w.story}</p>
          <strong>
            {w.name} · {w.city}
          </strong>
          {w.url && (
            <a className="text-link" href={w.url} target="_blank" rel="noopener noreferrer nofollow">
              View product on {new URL(w.url).hostname}
            </a>
          )}
          <Funding wish={w} />
          {own ? (
            <>
              <p>This is your wish. A different account can help.</p>
              {editable(w, received) && (
                <div className="row-actions">
                  <Link className="btn green" to={'/edit/' + w.id}>
                    Edit wish
                  </Link>
                  <button
                    className="text-link"
                    onClick={async () => {
                      if (confirm('Remove this letter from the board?'))
                        try {
                          await api.execute({ kind: 'remove', id: w.id })
                          navigate('/dashboard', { replace: true })
                        } catch (e) {
                          alert((e as Error).message)
                        }
                    }}
                  >
                    Remove wish
                  </button>
                </div>
              )}
              <Link to="/dashboard" className="text-link">
                My Christmas
              </Link>
            </>
          ) : (
            w.state === 'open' &&
            (sent.some((o) => o.wishId === id && o.status === 'pending') ? (
              <Link className="text-link" to="/dashboard">
                Offer pending · See my gifts
              </Link>
            ) : (
              <Link className="btn red" to={'?give=' + w.id}>
                {w.targetPaise ? 'Be my Santa' : 'Offer this gift'}
              </Link>
            ))
          )}
          <Link className="text-link" to="/explore">
            Explore wishes
          </Link>
        </div>
      </div>
    </section>
  )
}
