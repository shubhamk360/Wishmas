import { useState } from 'react'
import { Menu, X, UserRound, Gift, Pause, Play, Snowflake, Compass, WandSparkles } from 'lucide-react'
import santa from '../../assets/santa.webp'
import { Lights, Mail, Snow, Village } from '../../components/Winter'
import { countdown } from './board'

export type Info = 'create' | 'login' | 'how'
export function Brand() {
  return (
    <a className="brand" href="#top" aria-label="Wishmas home">
      <img src="/gift.svg" width="48" height="48" alt="" />
      Wish<span>mas</span>
    </a>
  )
}
export function Header({
  paused,
  toggle,
  open,
  reset,
}: {
  paused: boolean
  toggle: () => void
  open: (value: Info) => void
  reset: (used?: boolean) => void
}) {
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <div className="strip">
        <Snowflake size={17} />
        {countdown(new Date())}
        <Snowflake size={17} />
        <button aria-label={paused ? 'Play animations' : 'Pause animations'} onClick={toggle}>
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>
      <header
        onKeyDown={(e) => {
          if (e.key === 'Escape') setExpanded(false)
        }}
      >
        <div className="shell mast">
          <Brand />
          <nav className={expanded ? 'expanded' : ''} id="links" onClick={() => setExpanded(false)}>
            <a href="#letters" onClick={() => reset()}>
              Explore wishes
            </a>
            <a href="#tree">Wish Tree</a>
            <a href="#letters" onClick={() => reset(true)}>
              Pre-loved
            </a>
            <button onClick={() => open('how')}>How it works</button>
          </nav>
          <div className="actions">
            <button
              className="signin"
              aria-label="Sign in"
              onClick={() => {
                setExpanded(false)
                open('login')
              }}
            >
              <UserRound />
              <span>Sign in</span>
            </button>
            <button
              className="btn red"
              onClick={() => {
                setExpanded(false)
                open('create')
              }}
            >
              <Gift /> Make a wish
            </button>
            <button
              id="menu"
              aria-label="Toggle menu"
              aria-controls="links"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
    </>
  )
}
export function Hero({ create, explore }: { create: () => void; explore: () => void }) {
  return (
    <section className="hero">
      <Lights />
      <Snow />
      <div className="shell scene">
        <div className="intro">
          <h1>
            Make a wish.
            <br />
            <span>
              Be a Santa.
              <svg viewBox="0 0 450 32" aria-hidden="true">
                <path fill="#fff3d5" d="M5 23Q174-13 443 16Q451 19 440 22Q218 4 9 30Q-4 31 5 23" />
              </svg>
            </span>
          </h1>
          <p>
            Share a Christmas wish, chip in for a gift, or give something you’ve loved a second home.
          </p>
          <div className="hero-actions">
            <a href="#letters" className="btn yellow" onClick={explore}>
              <Compass />
              Explore wishes
            </a>
            <button className="btn outline-btn" onClick={create}>
              <WandSparkles />
              Make a wish
            </button>
          </div>
        </div>
        <div className="artwork">
          <div className="airmail">
            <svg viewBox="0 0 160 120" aria-hidden="true">
              <path
                d="M0 112C91 116 90 28 51 55S92 102 122 24"
                fill="none"
                stroke="white"
                strokeDasharray="6 7"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
            <Mail />
          </div>
          <img
            src={santa}
            width="1536"
            height="1024"
            fetchPriority="high"
            alt="Santa and his reindeer sharing a green parcel under the Christmas tree"
          />
        </div>
      </div>
      <Village id="hill" />
    </section>
  )
}
