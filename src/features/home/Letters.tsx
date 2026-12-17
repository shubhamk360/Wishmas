import { ArrowRight, Heart, Leaf, MapPin, RotateCcw } from 'lucide-react'
import { CategoryArt } from '../../components/CategoryArt'
import { categories, featured, money, remaining, type Category, type Wish } from './board'

export type Filter = Category | 'Pre-loved' | 'All'
type Choose = (filter: Filter) => void
export function Categories({ filter, choose }: { filter: Filter; choose: Choose }) {
  return (
    <section className="shell categories" aria-label="Browse wishes by category">
      <h2 className="flourish">Explore by category</h2>
      <div className="category-row">
        {categories.map((name, i) => (
          <a key={name} href="#letters" aria-current={filter === name} onClick={() => choose(name)}>
            <span>
              <CategoryArt index={i} />
            </span>
            {name}
          </a>
        ))}
      </div>
    </section>
  )
}

export function Photo({ wish }: { wish: Wish }) {
  return (
    <div
      className="photo"
      role="img"
      aria-label={wish.title}
      style={{ backgroundPosition: (wish.art % 3) * 50 + '% ' + (wish.art > 2 ? 100 : 0) + '%' }}
    />
  )
}
export function Funding({ wish }: { wish: Wish }) {
  if (!wish.targetPaise)
    return (
      <p className="used">
        <Leaf size={19} /> A pre-loved item is welcome
      </p>
    )
  return (
    <div className="funding">
      <div className="flex justify-between">
        <strong>{money(wish.raisedPaise)} pledged</strong> of {money(wish.targetPaise)}
      </div>
      <div
        className="track"
        role="progressbar"
        aria-label="Pledged"
        aria-valuenow={wish.raisedPaise / 100}
        aria-valuemin={0}
        aria-valuemax={wish.targetPaise / 100}
      >
        <div style={{ width: (100 * wish.raisedPaise) / wish.targetPaise + '%' }} />
      </div>
      <strong>{money(remaining(wish))} left</strong>
    </div>
  )
}
export function Letters({
  filter,
  choose,
  read,
  save,
}: {
  filter: Filter
  choose: Choose
  read: (w: Wish) => void
  save: () => void
}) {
  const list = featured.filter(
    (w) => filter === 'All' || w.category === filter || (filter === 'Pre-loved' && !w.targetPaise),
  )
  return (
    <section className="letters" id="letters">
      <div className="shell">
        <h2 className="flourish">{filter === 'All' ? 'Letters to Santa' : filter}</h2>
        <div className="letter-switch">
          {(['All', 'Pre-loved'] as const).map((item) => (
            <button key={item} aria-pressed={filter === item} onClick={() => choose(item)}>
              {item === 'All' ? 'All letters' : item}
            </button>
          ))}
        </div>
        <div className="cards">
          {list.map((w) => (
            <article className="postcard" key={w.id}>
              <div className="paper-head">
                <button className="polaroid" aria-label={'Read ' + w.title} onClick={() => read(w)}>
                  <Photo wish={w} />
                </button>
                <div className="stamp" aria-hidden="true">
                  <CategoryArt index={categories.indexOf(w.category)} />
                </div>
                <button className="save" aria-label={'Save ' + w.title} onClick={save}>
                  <Heart size={20} />
                </button>
              </div>
              <small>
                {w.category} · {w.targetPaise ? 'New' : 'Pre-loved'}
              </small>
              <h3>
                <button onClick={() => read(w)}>{w.title}</button>
              </h3>
              <p className="location">
                {w.name} <MapPin size={15} /> {w.city}
              </p>
              <p className="story">{w.story}</p>
              <Funding wish={w} />
              <button className={'btn ' + (w.targetPaise ? 'red' : 'green')} onClick={() => read(w)}>
                {w.targetPaise ? 'Be my Santa' : 'Offer this gift'}
                <ArrowRight />
              </button>
            </article>
          ))}
        </div>
        {!list.length && (
          <div className="empty" role="status">
            <CategoryArt index={6} />
            <h3>No featured letters here yet</h3>
            <button className="btn green" onClick={() => choose('All')}>
              <RotateCcw />
              Show all letters
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
