import { useState, useEffect } from 'react'
import { Link, Routes, Route, useLocation, useSearchParams } from 'react-router'
import { MotionConfig, useReducedMotion } from 'motion/react'
import { Account, Protect } from '../features/account/Account'
import { Delivery, Postcard } from '../features/account/Delivery'
import { Dashboard, AddressBook, Inbox } from '../features/account/Dashboard'
import { Create } from '../features/wishes/Create'
import { Explore } from '../features/wishes/Explore'
import { Detail } from '../features/wishes/Detail'
import { Home } from '../features/home/Home'
import { Header, Brand } from '../features/home/Header'
import { Tree } from '../features/tree/Tree'
import { Give } from '../features/giving/Give'
import { useBoard } from '../services/Board'
import { Mail } from '../components/Winter'

function How() {
  return (
    <section className="page shell">
      <h1 className="flourish">How it works</h1>
      <div className="sheet fields max-w-xl mx-auto">
        <Mail className="w-24 mx-auto" />
        <h3>Send a letter</h3>
        <p>Ask for a new gift, welcome a pre-loved treasure or invite Santas to pledge together.</p>
        <h3>Be a Santa</h3>
        <p>
          Offer a new product or an item you own. The recipient chooses one Santa and approves a
          Winter Village address. Follow the gift’s journey together in My Christmas.
        </p>
        <h3>Pick an ornament</h3>
        <p>Discover physical gifts and nearly completed group letters.</p>
        <p>
          Pledges are virtual. No money changes hands. Winter Village addresses cannot receive
          parcels. Please don’t buy or ship anything.
        </p>
        <Link className="btn red" to="/explore">
          Find a letter
        </Link>
      </div>
    </section>
  )
}
export function App() {
  const { wishes } = useBoard()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const wish = wishes.find((w) => w.id === params.get('give'))
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState<boolean | null>(null)
  const stopped = paused ?? !!reduced
  const page = params.get('page')
  useEffect(() => {
    void window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, page])
  return (
    <MotionConfig reducedMotion={stopped ? 'always' : 'never'}>
      <div id="top" className={stopped ? 'paused' : ''}>
        <a className="sr-only focus:not-sr-only" href="#content">
          Skip to content
        </a>
        <Header paused={stopped} toggle={() => setPaused(!stopped)} />
        <main id="content">
          <Routes>
            <Route
              path="/dashboard/notifications"
              element={
                <Protect>
                  <Inbox />
                </Protect>
              }
            />
            <Route
              path="/dashboard/addresses"
              element={
                <Protect>
                  <AddressBook />
                </Protect>
              }
            />
            <Route
              path="/postcard/:id"
              element={
                <Protect>
                  <Postcard />
                </Protect>
              }
            />
            <Route
              path="/delivery/:id"
              element={
                <Protect>
                  <Delivery />
                </Protect>
              }
            />
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Account key="login" mode="login" />} />
            <Route path="/register" element={<Account key="register" mode="register" />} />
            <Route
              path="/dashboard"
              element={
                <Protect>
                  <Dashboard />
                </Protect>
              }
            />
            <Route
              path="/profile"
              element={
                <Protect>
                  <Account key="profile" mode="profile" />
                </Protect>
              }
            />
            <Route
              path="/create"
              element={
                <Protect>
                  <Create />
                </Protect>
              }
            />
            <Route
              path="/edit/:id"
              element={
                <Protect>
                  <Create />
                </Protect>
              }
            />
            <Route path="/explore" element={<Explore />} />
            <Route path="/wish/:id" element={<Detail />} />
            <Route path="/pre-loved" element={<Explore used />} />
            <Route path="/wish-tree" element={<Tree />} />
            <Route path="/how-it-works" element={<How />} />
            <Route
              path="*"
              element={
                <div className="page shell">
                  Letter not found. <Link to="/">Go home</Link>
                </div>
              }
            />
          </Routes>
        </main>
        <footer className="shell">
          <Brand />
          <span>From the North Pole, with love</span>
          <Link to="/how-it-works">How it works</Link>
        </footer>
        {wish && <Give key={wish.id} wish={wish} />}
      </div>
    </MotionConfig>
  )
}
