import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Hero } from './Header'
import { Categories, Letters, type Filter } from './Letters'
import { Surprise, TreePreview } from './Teasers'
import { money, type Wish } from './board'
import { useBoard } from '../../services/Board'
export function Home() {
  const { wishes } = useBoard()
  const [filter, choose] = useState<Filter>('All')
  const navigate = useNavigate()
  const read = (w: Wish) => navigate('/wish/' + w.id)
  return (
    <>
      <Hero />
      <Categories filter={filter} choose={choose} />
      <Letters filter={filter} choose={choose} />
      <Surprise read={read} />
      <section className="impact" aria-label="Demo community totals">
        <p>
          Our Christmas so far <small>Demo board</small>
        </p>
        <div>
          <b>{wishes.length}</b> Christmas letters
        </div>
        <div>
          <b>{money(wishes.reduce((s, w) => s + w.raisedPaise, 0))}</b> pledged
        </div>
        <div>
          <b>{wishes.filter((w) => !w.targetPaise).length}</b> pre-loved requests
        </div>
      </section>
      <TreePreview read={read} />
    </>
  )
}
