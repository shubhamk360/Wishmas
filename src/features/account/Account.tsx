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
  const { state } = useLocation()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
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
              setError((err as Error).message)
              setBusy(false)
            }
          }}
        >
          <Mail className="w-16 mx-auto" />
          {!register && !edit && api.demo && (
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
                  Demo · {role}
                </button>
              ))}
            </div>
          )}
          <h2>{edit ? 'Your public details' : register ? 'Create account' : 'Sign in'}</h2>
          <small>
            Local demo only. Use fictional details{!edit ? ' and a unique demo password' : ''}.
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
                Demo email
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
              <label className="check">
                <input type="checkbox" name="remember" /> Remember on this browser for 8 hours
              </label>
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
