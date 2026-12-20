import { ArrowRight, Heart, Leaf, MapPin, RotateCcw } from 'lucide-react'
import { CategoryArt } from '../../components/CategoryArt'
import { useState } from 'react'
import { methods, available, categories, money, remaining, type Category, type Wish } from './board'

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
  if (wish.art === 6)
    return <img className="photo custom" src={wish.photo || '/gift.svg'} alt={wish.title} />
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
  if (!wish.raisedPaise && wish.targetPaise > 0)
    return (
      <p className="used">
        {money(wish.targetPaise)} · {wish.state === 'open' ? 'Available' : wish.state}
      </p>
    )
  if (!wish.targetPaise)
    return (
      <p className="used">
        <Leaf size={19} /> {wish.state !== 'open' ? wish.state : 'A pre-loved item is welcome'}
      </p>
    )
  if (wish.targetPaise < 0) return <p className="used">Add a price to preview funding</p>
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
      <strong>{remaining(wish) ? money(remaining(wish)) + ' left' : 'Fully pledged'}</strong>{' '}
      <small>· Virtual pledges</small>
    </div>
  )
}
import { Link, useNavigate, useLocation } from 'react-router'
import { useBoard } from '../../services/Board'
export function Save({ wish: w }: { wish: Wish }) {
  const { saved, api, profile } = useBoard()
  const navigate = useNavigate(),
    location = useLocation()
  const active = saved.includes(w.id)
  return (
    <button
      className="save"
      aria-label={(active ? 'Unsave ' : 'Save ') + w.title}
      aria-pressed={active}
      onClick={() => {
        if (!profile)
          return navigate('/login', { state: { back: location.pathname + location.search, save: w.id } })
        void api.execute({ kind: 'save', id: w.id, saved: !active }).catch((err) => alert(err.message))
      }}
    >
      <Heart size={20} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Options({ wish: w }: { wish: Wish }) {
  const labels = { direct: 'Gift This', used: 'I Have Something Similar', group: 'Chip In Together' }
  return (
    <div className="gift-options">
      {methods(w).map((m, i) => (
        <Link
          key={m}
          to={'/wish/' + w.id + '?give=' + w.id + '&method=' + m}
          className={i ? 'text-link' : 'btn ' + (m === 'used' ? 'green' : 'red')}
        >
          {labels[m]}
          {!i && <ArrowRight />}
        </Link>
      ))}
    </div>
  )
}
export function Gallery({ wish, open }: { wish: Wish; open?: () => void }) {
  const [index, set] = useState(0)
  const images = [wish.photo, ...(wish.photos ?? [])].filter(Boolean)
  const image = <Photo wish={{ ...wish, photo: images[index] ?? wish.photo }} />
  return (
    <>
      {open ? (
        <button className="polaroid" aria-label={'Read ' + wish.title} onClick={open}>
          {image}
        </button>
      ) : (
        image
      )}
      {images.length > 1 && (
        <div className="thumbnails">
          {images.map((src, i) => (
            <button type="button" key={i} aria-pressed={index === i} onClick={() => set(i)}>
              <img src={src} alt={'Photo ' + (i + 1)} />
            </button>
          ))}
        </div>
      )}
    </>
  )
}
export function Card({ wish: w, preview = false }: { wish: Wish; preview?: boolean }) {
  const { mine } = useBoard()
  const read = useNavigate()
  const link = '/wish/' + w.id
  const canGive = available(w) && !mine.includes(w.id)
  return (
    <article className="postcard">
      <div className="paper-head">
        <Gallery
          wish={w}
          open={() => {
            if (!preview) read(link)
          }}
        />
        <div className="stamp" aria-hidden="true">
          <CategoryArt index={categories.indexOf(w.category)} />
        </div>
        {!preview && <Save wish={w} />}
      </div>
      <small>
        {[
          w.category,
          w.size,
          w.colour,
          methods(w)[0] === 'group'
            ? 'Virtual pledges'
            : methods(w)[0] === 'used'
              ? 'Pre-loved'
              : methods(w).includes('direct')
                ? 'New gift'
                : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </small>
      <h3>
        <button disabled={preview} onClick={() => read(link)}>
          {w.title}
        </button>
      </h3>
      <p className="location">
        {w.name} <MapPin size={15} /> {w.city}
      </p>
      <p className="story">{w.story}</p>
      <Funding wish={w} />
      {!preview &&
        (canGive ? (
          <Options wish={w} />
        ) : (
          <Link className="btn green" to={link}>
            View letter
          </Link>
        ))}
    </article>
  )
}
export function Letters({ filter, choose }: { filter: Filter; choose: Choose }) {
  const { wishes } = useBoard()
  const list = wishes
    .filter(
      (w) =>
        available(w) &&
        (filter === 'All' ||
          w.category === filter ||
          (filter === 'Pre-loved' && methods(w).includes('used'))),
    )
    .slice(0, 6)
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
            <Card key={w.id} wish={w} />
          ))}
        </div>
        <Link className="btn green mx-auto w-fit mt-9" to="/explore">
          Explore all wishes <ArrowRight />
        </Link>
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
