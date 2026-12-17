import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Hero } from './Header'
import { Categories, Letters, type Filter } from './Letters'
import { Surprise, TreePreview } from './Teasers'
import { type Wish } from './board'
import { useBoard } from '../../services/Board'
export function Home() {
  const { stats } = useBoard()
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
          Our Christmas so far <small>Simulated · excludes sample letters</small>
        </p>
        <div>
          <b>{stats.fulfilled}</b>Wishes fulfilled
        </div>
        <div>
          <b>{stats.delivered}</b>Gifts delivered
        </div>
        <div>
          <b>{stats.used}</b>Pre-loved gifts
        </div>
        <div>
          <b>{stats.santas}</b>Santas
        </div>
      </section>
      <TreePreview read={read} />
    </>
  )
}
