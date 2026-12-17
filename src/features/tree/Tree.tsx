import { Link, useSearchParams } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Snow, Village } from '../../components/Winter'
import { useBoard } from '../../services/Board'
import { treeSelection, cost, methods, type Wish } from '../home/board'
import { Photo } from '../home/Letters'
import './tree.css'

const positions = [
  [50, 31],
  [36, 47],
  [64, 50],
  [46, 65],
  [72, 71],
]
const hue = (w: Wish) =>
  methods(w)[0] === 'group'
    ? '#974bc3'
    : methods(w)[0] === 'used'
      ? '#157958'
      : w.category === 'Education'
        ? '#2377be'
        : w.category === 'Winter Essentials'
          ? '#e73048'
          : '#bd7700'
function Evergreen() {
  return (
    <svg viewBox="0 0 560 620" aria-hidden="true">
      <defs>
        <linearGradient id="needle" x2="0.23" y2="1">
          <stop stopColor="#51dea1" />
          <stop offset=".54" stopColor="#0a946b" />
          <stop offset="1" stopColor="#005344" />
        </linearGradient>
        <linearGradient id="frost" x2="0" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#bde6fa" />
        </linearGradient>
        <linearGradient id="golden" x2=".65" y2="1">
          <stop stopColor="#fffbd5" />
          <stop offset=".36" stopColor="#fff475" />
          <stop offset="1" stopColor="#ff9616" />
        </linearGradient>
        <g id="parcel" stroke="#53263c" strokeWidth="4" strokeLinejoin="round">
          <path fill="#ffca3c" d="M0 0Q-48-8-29-25Q-12-38 0 0Q17-36 29-24Q44-8 0 0" />
          <rect x="-40" width="80" height="64" rx="5" fill="currentColor" />
          <rect x="-45" width="90" height="17" rx="4" fill="currentColor" />
          <path d="M-6 0H7V64H-6Z" fill="#ffcf50" />
        </g>
      </defs>
      <ellipse cx="280" cy="577" rx="270" ry="33" fill="url(#frost)" />
      <ellipse cx="280" cy="570" rx="240" ry="20" fill="white" />
      <path d="M255 490H305L311 570Q280 580 249 570Z" fill="#96503d" stroke="#53263c" strokeWidth="5" />
      {[4, 3, 2, 1, 0].map((i) => (
        <g
          key={i}
          transform={
            'translate(280 ' +
            (54 + 78 * i) +
            ') scale(' +
            (0.88 + i * 0.39) +
            ' ' +
            (1.09 + i * 0.04) +
            ')'
          }
        >
          <path
            d="M0 0Q-34 76-97 114Q-108 125-76 124Q-80 140-44 132Q-29 153 0 135Q31 151 45 132Q79 142 76 124Q106 125 98 114Q36 77 0 0Z"
            fill="url(#needle)"
            stroke="#043e3b"
            strokeWidth="4"
          />
          <path
            d="M0 0Q14 85 95 115Q64 119 31 96Q47 116 60 119Q36 124 11 110L0 134Z"
            fill="#003c39"
            opacity=".25"
          />
          <path
            d="M-98 114Q-81 103-65 89Q-60 108-43 104Q-24 130 0 111Q22 126 42 102Q58 113 69 92L98 114Q104 123 73 119Q78 138 44 126Q28 147 0 130Q-23 147-43 126Q-76 139-73 119Q-108 122-98 114"
            fill="url(#frost)"
          />
          <path d="M-64 86Q-5 129 64 86" stroke="#532538" strokeWidth="2.5" fill="none" />
          {Array.from({ length: 9 + i * 2 }, (_, j) => {
            const t = j / (8 + i * 2)
            return (
              <ellipse
                key={j}
                className="bulb"
                cx={128 * t - 64}
                cy={87 + 86 * t * (1 - t)}
                rx={4 / (0.88 + i * 0.39)}
                ry="4"
                fill={['#ffef88', '#ff7273', '#90faff', '#fff6d5'][(i + j) % 4]}
                style={{ animationDelay: -j * 0.32 + 's' }}
              />
            )
          })}
        </g>
      ))}
      <g className="tree-star">
        <path
          d="M280 8L300 51L348 56L313 89L322 137L280 114L238 137L247 89L212 56L260 51Z"
          fill="url(#golden)"
          stroke="#fca91b"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M280 8V80L212 56L260 51ZM280 80L322 137L313 89L348 56Z" fill="#fff" opacity=".45" />
      </g>
      <use href="#parcel" transform="translate(90 510) rotate(-9)" color="#ed3553" />
      <use href="#parcel" transform="translate(175 546) scale(.8)" color="#6494ff" />
      <use href="#parcel" transform="translate(457 510) rotate(6)" color="#f34675" />
      <use href="#parcel" transform="translate(375 540) scale(.83)" color="#2caf9b" />
    </svg>
  )
}
export function Tree() {
  const { wishes } = useBoard()
  const [, update] = useSearchParams()
  const choices = treeSelection(wishes)
  return (
    <section className="forest">
      <Snow />
      <Village id="wood" />
      <div className="starlight" aria-hidden="true">
        {Array.from({ length: 26 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 99) + '%',
              top: ((i * 71) % 81) + '%',
              animationDelay: -i * 0.37 + 's',
            }}
          />
        ))}
      </div>
      <div className="shell clearing">
        <div className="tree-copy">
          <p className="script">A little closer to Christmas</p>
          <h1>The Wish Tree</h1>
          <p>
            Discover winter essentials, school supplies, pre-loved gifts and nearly finished group
            letters. Pick one to help it come true.
          </p>
        </div>
        <div className="evergreen">
          <Evergreen />
          {choices.map((w, i) => (
            <button
              key={w.id}
              className="orb"
              aria-label={'Help ' + w.title + ' · ' + cost(w)}
              style={{
                left: positions[i]![0] + '%',
                top: positions[i]![1] + '%',
                backgroundColor: hue(w),
              }}
              onClick={() => update({ give: w.id })}
            >
              <span className="digit">{i + 1}</span>
              <span className="bubble" aria-hidden="true">
                <Photo wish={w} />
                <strong>
                  {w.title}
                  <br />
                  {cost(w)}
                </strong>
              </span>
            </button>
          ))}
        </div>
        <div className="tree-list">
          {!choices.length && (
            <p>
              No letters qualify right now. <Link to="/explore">Explore open wishes</Link>
            </p>
          )}
          {choices.map((w, i) => (
            <button key={w.id} onClick={() => update({ give: w.id })}>
              <b style={{ background: hue(w) }}>{i + 1}</b>
              <Photo wish={w} />
              <span>
                {w.title}
                <small>
                  {w.name} · {cost(w)}
                </small>
              </span>
              <ArrowRight />
            </button>
          ))}
          <Link to="/explore?show=Completed">See completed wishes</Link>
        </div>
      </div>
    </section>
  )
}
