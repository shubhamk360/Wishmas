import { useEffect, useRef, useState } from 'react'
import { ExternalLink, X } from 'lucide-react'
import { MotionConfig, motion, useReducedMotion } from 'motion/react'
import { Header, Hero, Brand, type Info } from './Header'
import { Categories, Letters, Photo, Funding, type Filter } from './Letters'
import { Surprise, TreePreview } from './Teasers'
import { featured, money, type Wish } from './board'

type Panel = Info | Wish
const details = {
  login: [
    'Sign in to Wishmas',
    'To sign in, register or save a letter, open the original demo and choose Sign in. Use fictional details and a unique demo password.',
  ],
  create: [
    'Send a letter to Santa',
    'Choose Make a wish in the original demo. Add your first name, city and story, then request a new or pre-loved gift. Leave out contact and delivery details.',
  ],
  how: [
    'How it works',
    'Write a letter for a gift you need. Another person can chip in from ₹1, cover the balance or offer a pre-loved item. The Wish Tree features up to five open letters with ₹500 or less left or at least 75% pledged.',
  ],
}
function Preview({ value, close, paused }: { value: Panel; close: () => void; paused: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  const wish = typeof value !== 'string' ? value : null
  return (
    <dialog
      aria-labelledby="panel-title"
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <motion.div
        initial={paused ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="panel"
      >
        <button className="close" onClick={close} aria-label="Close">
          <X />
        </button>
        {typeof value === 'string' ? (
          <>
            <img src="/gift.svg" alt="" width="64" />
            <h2 id="panel-title">{details[value][0]}</h2>
            <p>{details[value][1]}</p>
          </>
        ) : (
          <>
            <Photo wish={value} />
            <h2 id="panel-title">{value.title}</h2>
            <strong>
              {value.name} · {value.city}
            </strong>
            <p>{value.story}</p>
            <Funding wish={value} />
            <p>
              Find “{value.title}” in the original demo to{' '}
              {value.targetPaise ? 'chip in' : 'offer your item'}.
            </p>
          </>
        )}
        <small>
          Homepage preview · The original demo has a separate board. All payments and deliveries are
          simulated.
        </small>
        {value === 'how' ? (
          <button className="btn green" onClick={close}>
            Got it
          </button>
        ) : (
          <a
            className="btn red"
            href={'http://127.0.0.1:3000/' + (wish ? '#wishes' : '')}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open original demo <ExternalLink />
          </a>
        )}
      </motion.div>
    </dialog>
  )
}

export function Home() {
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState<boolean | null>(null)
  const stopped = paused ?? !!reduced
  const [filter, choose] = useState<Filter>('All')
  const [panel, open] = useState<Panel | null>(null)
  return (
    <MotionConfig reducedMotion={stopped ? 'always' : 'never'}>
      <div id="top" className={stopped ? 'paused' : ''}>
        <a className="sr-only focus:not-sr-only" href="#letters">
          Skip to letters
        </a>
        <Header
          paused={stopped}
          toggle={() => setPaused(!stopped)}
          open={open}
          reset={(used) => choose(used ? 'Pre-loved' : 'All')}
        />
        <main>
          <Hero create={() => open('create')} explore={() => choose('All')} />
          <Categories filter={filter} choose={choose} />
          <Letters filter={filter} choose={choose} read={open} save={() => open('login')} />
          <Surprise read={open} />
          <section className="impact" aria-label="Demo community totals">
            <p>
              Our Christmas so far <small>Demo board</small>
            </p>
            <div>
              <b>{featured.length}</b> Christmas letters
            </div>
            <div>
              <b>{money(featured.reduce((s, w) => s + w.raisedPaise, 0))}</b> pledged
            </div>
            <div>
              <b>{featured.filter((w) => !w.targetPaise).length}</b> pre-loved requests
            </div>
          </section>
          <TreePreview read={open} />
        </main>
        <footer className="shell">
          <Brand />
          <span>Demo letters · No real payments or deliveries</span>
          <button onClick={() => open('how')}>How it works</button>
        </footer>
        {panel && <Preview paused={stopped} value={panel} close={() => open(null)} />}
      </div>
    </MotionConfig>
  )
}
