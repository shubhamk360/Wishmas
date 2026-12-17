import { useState } from 'react'
import { ArrowRight, Shuffle } from 'lucide-react'
import { Mail, Snow, Village } from '../../components/Winter'
import { money, remaining, treeSelection, type Wish } from './board'
import { Link } from 'react-router'
import { useBoard } from '../../services/Board'
import { Photo } from './Letters'

type Read = { read: (wish: Wish) => void }
export function Surprise({ read }: Read) {
  const { wishes, mine } = useBoard()
  const [selection, setPick] = useState<Wish | null>()
  const pick =
    selection &&
    (wishes.find((w) => w.id === selection.id && w.state === 'open' && !mine.includes(w.id)) ?? null)
  return (
    <section className="surprise shell">
      <Mail />
      <div>
        <h2>Surprise me!</h2>
        <p>How much can you give? Find a letter you could finish.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const budget = Number(new FormData(e.currentTarget).get('amount')) * 100
            const options = wishes.filter(
              (w) =>
                !mine.includes(w.id) && w.state === 'open' && remaining(w) > 0 && remaining(w) <= budget,
            )
            const pool = options.length > 1 ? options.filter((w) => w.id !== pick?.id) : options
            setPick(pool[Math.floor(Math.random() * pool.length)] ?? null)
          }}
        >
          <label>
            ₹{' '}
            <input
              name="amount"
              aria-label="Budget in rupees"
              type="number"
              min="1"
              max="100000"
              required
              defaultValue={500}
              onChange={() => setPick(undefined)}
            />
          </label>
          <button className="btn red">
            <Shuffle />
            {pick ? 'Pick again' : 'Surprise me'}
          </button>
        </form>
        <div aria-live="polite">
          {pick === null && <p>No letter fits yet. You can still chip in on any open wish.</p>}
          {pick && (
            <button className="picked" key={pick.id} onClick={() => read(pick)}>
              <Photo wish={pick} />
              {pick.title} · {money(remaining(pick))} left <ArrowRight />
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
const positions = [
  [39, 40],
  [55, 60],
  [33, 68],
  [49, 77],
  [64, 70],
] as const

export function TreePreview({ read }: Read) {
  const choices = treeSelection(useBoard().wishes)
  return (
    <section id="tree">
      <Snow />
      <div className="shell tree-content">
        <div className="pine">
          <svg viewBox="0 0 320 320" aria-hidden="true">
            <ellipse cx="160" cy="295" rx="148" ry="18" fill="#dbf5ff" />
            <path d="M144 245h32v50h-32z" fill="#ab6243" />
            {[2, 1, 0].map((i) => (
              <g
                key={i}
                transform={'translate(160 ' + (38 + 46 * i) + ') scale(' + (1 + i * 0.43) + ' 1)'}
              >
                <path
                  d="M0 0 Q16 66 70 120 Q80 143 32 132Q19 151 0 137Q-12 150-32 132Q-80 145-70 120Q-18 64 0 0"
                  fill={['#22b37e', '#10866a', '#096652'][i]}
                  stroke="#093f40"
                  strokeWidth="3"
                />
                <path
                  d="M-69 118L-47 96Q-33 122-12 110Q12 147 45 96L69 118Q61 130 38 122Q22 140 0 129Q-16 144-35 122Q-59 132-69 118"
                  fill="#fffaf0"
                />
                <path
                  d="M-45 97Q0 120 44 91"
                  fill="none"
                  stroke="#ffda56"
                  strokeDasharray="1 10"
                  strokeLinecap="round"
                  strokeWidth="4"
                />
              </g>
            ))}
            <path
              className="star"
              d="M160 6L172 30L198 34L179 53L184 79L160 66L136 79L141 53L122 34L148 30Z"
              fill="#ffda56"
              stroke="#ffaf24"
              strokeWidth="4"
            />
          </svg>
          <img src="/gift.svg" alt="" />
          {choices.map((w, i) => (
            <button
              style={{ left: positions[i]![0] + '%', top: positions[i]![1] + '%' }}
              key={w.id}
              aria-label={'Read ' + w.title + ' on the Wish Tree'}
              title={w.title + ' · ' + money(remaining(w)) + ' left'}
              onClick={() => read(w)}
            />
          ))}
        </div>
        <div>
          <h2>The Wish Tree</h2>
          <p>
            {choices.length
              ? 'These letters are close to coming true. Tap an ornament to see who you could help.'
              : 'No nearly funded letters yet. Every contribution helps.'}
          </p>
          <Link to="/wish-tree" className="btn yellow w-fit mx-auto mb-5">
            Visit the Wish Tree <ArrowRight />
          </Link>
          {choices.map((w) => (
            <button className="tree-link" key={w.id} onClick={() => read(w)}>
              <Photo wish={w} />
              {w.title} · {money(remaining(w))} left <ArrowRight size={19} />
            </button>
          ))}
        </div>
      </div>
      <Village id="footer" />
    </section>
  )
}
