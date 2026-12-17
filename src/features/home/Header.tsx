import { useState } from 'react'
import {
  Bell,
  Menu,
  X,
  UserRound,
  Gift,
  Pause,
  Play,
  Snowflake,
  Compass,
  WandSparkles,
} from 'lucide-react'
import santa from '../../assets/santa.webp'
import { Lights, Mail, Snow, Village } from '../../components/Winter'
import { countdown } from './board'

import { Link, NavLink } from 'react-router'
import { useBoard } from '../../services/Board'

function returnToTop(event: React.MouseEvent<HTMLAnchorElement>) {
  if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
}

export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Wishmas home" onClick={returnToTop}>
      <img src="/gift.svg" width="48" height="48" alt="" />
      Wish<span>mas</span>
    </Link>
  )
}
export function Header({ paused, toggle }: { paused: boolean; toggle: () => void }) {
  const { profile, notices, muted } = useBoard()
  const count = notices.filter((n) => !n.read).length
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <div className="strip">
        <Snowflake size={17} />
        {countdown(new Date())}
        <Snowflake size={17} />
        {profile && (
          <Link
            className="inline-flex items-center"
            aria-label="Notifications"
            to="/dashboard/notifications"
          >
            <Bell size={16} />
            {!muted && count > 0 && count}
          </Link>
        )}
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
            <NavLink to="/" end onClick={returnToTop}>
              Home
            </NavLink>
            <Link to="/explore">Explore wishes</Link>
            <Link to="/wish-tree">Wish Tree</Link>
            <Link to="/pre-loved">Pre-loved</Link>
            <Link to="/how-it-works">How it works</Link>
          </nav>
          <div className="actions">
            <Link
              className="signin"
              to={profile ? '/dashboard' : '/login'}
              aria-label={profile ? 'My Christmas' : 'Sign in'}
              onClick={() => setExpanded(false)}
            >
              <UserRound />
              <span>{profile ? 'My Christmas' : 'Sign in'}</span>
            </Link>
            <Link className="btn red" to="/create" onClick={() => setExpanded(false)}>
              <Gift /> Make a wish
            </Link>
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
export function Hero() {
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
          <p>Everyone deserves a Santa. Anyone can be one.</p>
          <div className="hero-actions">
            <Link to="/explore" className="btn yellow">
              <Compass />
              Explore wishes
            </Link>
            <Link className="btn outline-btn" to="/create">
              <WandSparkles />
              Make a wish
            </Link>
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
