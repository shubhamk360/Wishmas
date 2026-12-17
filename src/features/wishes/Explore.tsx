import { Link, useSearchParams } from 'react-router'
import { useBoard } from '../../services/Board'
import { Card } from '../home/Letters'
import { methods, available, categories, remaining, nearly } from '../home/board'
import { Mail } from '../../components/Winter'

export function Explore({ used = false }: { used?: boolean }) {
  const { wishes, saved, profile } = useBoard()
  const [params, update] = useSearchParams()
  const get = (k: string) => params.get(k) || ''
  function change(k: string, v: string) {
    const next = new URLSearchParams(params)
    if (k !== 'page') next.delete('page')
    if (v) next.set(k, v)
    else next.delete(k)
    update(next, { replace: k === 'search' })
  }
  const filter = (k: string, title: string, options: string[]) => (
    <label>
      {title}
      <select value={get(k)} onChange={(e) => change(k, e.target.value)}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  )
  const list = wishes.filter(
    (w) =>
      (!used || (w.methods?.includes('used') ?? !w.targetPaise)) &&
      (!get('category') || get('category') === w.category) &&
      (!get('city') || get('city') === w.city) &&
      (!get('type') || methods(w).includes(get('type') === 'New' ? 'direct' : 'used')) &&
      (!get('budget') || (available(w) && remaining(w) <= Number(get('budget')) * 100)) &&
      [w.title, w.story, w.name, w.category, w.city]
        .join(' ')
        .toLowerCase()
        .includes(get('search').trim().toLowerCase()) &&
      (!get('show') ||
        get('show') === (available(w) ? 'Open' : w.state === 'reserved' ? 'Reserved' : 'Completed') ||
        (get('show') === 'Nearly funded' && nearly(w)) ||
        (get('show') === 'Saved' && saved.includes(w.id))),
  )
  if (get('order') === 'Least left') list.sort((a, b) => remaining(a) - remaining(b))
  if (get('order') === 'Most funded')
    list.sort((a, b) => b.raisedPaise / (b.targetPaise || 1) - a.raisedPaise / (a.targetPaise || 1))
  const pages = Math.ceil(list.length / 6)
  const page = Math.max(1, Math.min(pages, parseInt(get('page')) || 1))
  return (
    <section className="page shell">
      <h1 className="flourish">{used ? 'Pre-loved gifts' : 'Explore wishes'}</h1>
      <p className="sub">
        {used
          ? 'Give an item you loved a second home. Requesters choose which offer to accept.'
          : 'Find a letter by story, city or shopping budget.'}
      </p>
      <div className="filters3 fields">
        <label>
          Search
          <input
            type="search"
            placeholder="Find a letter…"
            value={get('search')}
            onChange={(e) => change('search', e.target.value)}
          />
        </label>
        {filter('category', 'Category', [...categories])}
        {filter('city', 'City', [...new Set(wishes.map((w) => w.city))].sort())}
        {!used && (
          <>
            <label>
              Budget (₹)
              <input
                type="number"
                min="0"
                placeholder="Any"
                value={get('budget')}
                onChange={(e) => change('budget', e.target.value)}
              />
            </label>
            {filter('type', 'Preference', ['New', 'Pre-loved'])}
          </>
        )}
        {filter('show', 'Show', [
          'Open',
          'Reserved',
          ...(used ? [] : ['Nearly funded']),
          'Completed',
          'Saved',
        ])}
        <label>
          Sort
          <select value={get('order')} onChange={(e) => change('order', e.target.value)}>
            <option value="">Newest first</option>
            {!used && (
              <>
                <option>Least left</option>
                <option>Most funded</option>
              </>
            )}
          </select>
        </label>
        <button className="text-link" onClick={() => update({})}>
          Clear filters
        </button>
      </div>
      {!list.length ? (
        <div className="empty">
          <Mail />
          {get('show') === 'Saved' && !profile ? (
            <Link
              className="text-link"
              state={{ back: location.pathname + location.search }}
              to="/login"
            >
              Sign in to see saved letters
            </Link>
          ) : (
            <h3>No letters match these filters yet.</h3>
          )}
        </div>
      ) : (
        <div className="cards">
          {list.slice((page - 1) * 6, page * 6).map((w) => (
            <Card key={w.id} wish={w} />
          ))}
        </div>
      )}
      {pages > 1 && (
        <div className="row-actions justify-center mt-8">
          <button
            disabled={page <= 1}
            className="btn green"
            onClick={() => change('page', String(page - 1))}
          >
            Previous
          </button>
          Page {page} of {pages}
          <button
            disabled={page >= pages}
            className="btn green"
            onClick={() => change('page', String(page + 1))}
          >
            Next
          </button>
        </div>
      )}
    </section>
  )
}
