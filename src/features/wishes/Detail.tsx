import { Link, useNavigate, useParams } from 'react-router'
import { useBoard } from '../../services/Board'
import { product } from '../../services/products'
import { editable } from '../../services/rules'
import { Options, Gallery, Card, Funding, Save } from '../home/Letters'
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
          <Gallery wish={w} />
          <Save wish={w} />
        </div>
        <div className="fields">
          <small>{[w.category, w.brand, w.colour, w.size].filter(Boolean).join(' · ')}</small>
          <h1>{w.title}</h1>
          <p>
            {w.specs} {w.alternatives && 'Similar alternatives welcome.'}
          </p>
          <p className="script">Dear Santa,</p>
          <p>{w.story}</p>
          <strong>
            {w.name} · {w.city}
          </strong>
          {w.url && product(w.url) && (
            <a
              className="text-link"
              href={product(w.url)?.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
            >
              Inspect only · Opening this link does not reserve or order a gift. View on{' '}
              {new URL(w.url).hostname}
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
            (w.state === 'open' || w.state === 'group') &&
            (sent.some((o) => o.wishId === id && o.status === 'pending') ? (
              <Link className="text-link" to="/dashboard">
                Offer pending · See my gifts
              </Link>
            ) : (
              <Options wish={w} />
            ))
          )}
          <Link className="text-link" to="/explore">
            Explore wishes
          </Link>
        </div>
      </div>
      <div className="cards mt-10">
        {wishes
          .filter((r) => r.category === w.category && r.id !== id && r.state === 'open')
          .slice(0, 3)
          .map((r) => (
            <Card key={r.id} wish={r} />
          ))}
      </div>
    </section>
  )
}
