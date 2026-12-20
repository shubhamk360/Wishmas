import { useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useBoard } from '../../services/Board'
import { profileSchema, credentials } from '../../services/contracts'
import { Lights, Snow, Village, Mail } from '../../components/Winter'
import santa from '../../assets/santa.webp'

export function Protect({ children }: { children: ReactNode }) {
  const { profile } = useBoard()
  const { pathname, search } = useLocation()
  return profile ? children : <Navigate replace to="/login" state={{ back: pathname + search }} />
}
export function Account({ mode }: { mode: 'register' | 'login' | 'profile' }) {
  const register = mode === 'register',
    edit = mode === 'profile'
  const { api, profile } = useBoard(),
    navigate = useNavigate()
  const { state, search } = useLocation()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const [step, go] = useState<'verify' | 'forgot' | 'reset' | ''>('')
  const [email, rememberEmail] = useState('')
  if (step)
    return (
      <section className="page shell">
        <form
          className="sheet fields max-w-xl mx-auto"
          onSubmit={async (e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            const code = String(data.get('code') ?? '')
            try {
              if (step === 'verify') await api.verify?.(email, code)
              else await api.recover?.(email, code, String(data.get('password') ?? ''))
              if (step === 'forgot') {
                setError('')
                go('reset')
                return
              }
              go('')
              setError('')
              navigate('/login', { state, replace: true })
            } catch {
              setError('Check your email, verification code and password requirements.')
            }
          }}
        >
          <Mail className="w-20 mx-auto" />
          <h2>{step === 'verify' ? 'Verify email' : 'Reset password'}</h2>
          <label>
            Email
            <input type="email" required value={email} onChange={(e) => rememberEmail(e.target.value)} />
          </label>
          {step !== 'forgot' && (
            <label>
              Email code
              <input name="code" required autoComplete="one-time-code" />
            </label>
          )}
          {step === 'reset' && (
            <label>
              New password
              <input name="password" type="password" minLength={10} required />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="btn red">{step === 'forgot' ? 'Send code' : 'Confirm'}</button>
          <button type="button" className="text-link" onClick={() => go('')}>
            Back
          </button>
        </form>
      </section>
    )
  if (!edit && profile && !busy) return <Navigate to="/dashboard" replace />
  return (
    <section className="winter-page">
      <Lights />
      <Snow />
      <Village id="signin" />
      <div className="shell auth-layout">
        <div>
          <h1>{edit ? 'My profile' : register ? 'Join the fun.' : 'Welcome back!'}</h1>
          <img src={santa} alt="Santa and his reindeer" />
        </div>
        <form
          className="sheet fields"
          onSubmit={async (e) => {
            e.preventDefault()
            if (busy) return
            const input = Object.fromEntries(new FormData(e.currentTarget))
            const personal = profileSchema.safeParse(input),
              account = credentials.safeParse(input)
            if ((edit || register) && !personal.success)
              return setError(personal.error.issues[0]!.message)
            if (!edit && !account.success) return setError(account.error.issues[0]!.message)
            setBusy(true)
            try {
              if (edit) await api.execute({ kind: 'profile', profile: personal.data! })
              else {
                await api.authenticate(
                  account.data!,
                  register ? personal.data : undefined,
                  !!input.remember,
                )
                if (state?.save) await api.execute({ kind: 'save', id: state.save, saved: true })
              }
              navigate(state?.back || '/dashboard', { replace: true })
            } catch (err) {
              if ((err as Error).message === 'VERIFY') {
                rememberEmail(String(input.email))
                go('verify')
                setError('')
              } else setError((err as Error).message)
              setBusy(false)
            }
          }}
        >
          <Mail className="w-16 mx-auto" />
          {import.meta.env.DEV &&
            new URLSearchParams(search).get('tools') === '1' &&
            !register &&
            !edit &&
            api.demo && (
              <div className="row-actions">
                {(['rahul', 'priya'] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    className="text-link"
                    onClick={async () => {
                      await api.demo?.(role)
                      location.assign('/dashboard')
                    }}
                  >
                    Sign in as {role === 'rahul' ? 'Rahul' : 'Priya'}
                  </button>
                ))}
              </div>
            )}
          <h2>{edit ? 'Your public details' : register ? 'Create account' : 'Sign in'}</h2>
          <small>
            {edit
              ? 'Your first name and city appear on your letters.'
              : !register
                ? 'Sign in to find your letters and saved wishes.'
                : api.verify
                  ? 'Use a nickname for your public profile. Passwords need upper and lower case, numbers and a symbol.'
                  : 'Use an email like maya@example.com and a unique password. Your account stays in this browser.'}
          </small>
          {(register || edit) && (
            <div className="pair">
              <label>
                First name
                <input name="name" required maxLength={30} defaultValue={profile?.name} />
              </label>
              <label>
                City
                <input name="city" required maxLength={40} defaultValue={profile?.city} />
              </label>
            </div>
          )}
          {!edit && (
            <>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                  placeholder="maya@example.com"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  minLength={10}
                  maxLength={128}
                  placeholder="At least 10 characters"
                  autoComplete={register ? 'new-password' : 'current-password'}
                  required
                />
              </label>
              {api.recover ? (
                !register && (
                  <button type="button" className="text-link" onClick={() => go('forgot')}>
                    Forgot password?
                  </button>
                )
              ) : (
                <label className="check">
                  <input type="checkbox" name="remember" /> Remember on this browser for 8 hours
                </label>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="btn red">
            {busy ? 'Just a moment…' : edit ? 'Save profile' : register ? 'Create account' : 'Sign in'}
          </button>
          {!edit && (
            <Link className="text-link mx-auto" to={register ? '/login' : '/register'} state={state}>
              {register ? 'Already registered? Sign in' : 'New here? Create an account'}
            </Link>
          )}
        </form>
      </div>
    </section>
  )
}
