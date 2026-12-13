import {useState, type FormEvent} from 'react'
import type {LoginCredentials, RegistrationDetails} from '../api'

interface AuthScreenProps {
  error: string | null
  isSubmitting: boolean
  onClearError: () => void
  onSignIn: (credentials: LoginCredentials) => Promise<void>
  onSignUp: (details: RegistrationDetails) => Promise<void>
}

const AuthScreen = ({error, isSubmitting, onClearError, onSignIn, onSignUp}: AuthScreenProps) => {
  const [isRegistering, setIsRegistering] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [confirmPasswordError, setConfirmPasswordError] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isRegistering && password !== confirmPassword) {
      setConfirmPasswordError('Passwords do not match.')
      return
    }
    setConfirmPasswordError('')
    try {
      if (isRegistering) await onSignUp({name, email, password})
      else await onSignIn({email, password})
    } catch {
      return
    }
  }

  const changeMode = () => {
    setIsRegistering((registering) => !registering)
    setConfirmPassword('')
    setConfirmPasswordError('')
    onClearError()
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-heading">
        <a className="auth-brand" href="/" aria-label="Margins home">margins<span>.</span></a>
        <p className="eyebrow">YOUR PERSONAL READING ROOM</p>
        <h1 id="auth-heading">{isRegistering ? 'Make room for your books.' : 'Welcome back.'}</h1>
        <p className="auth-copy">
          {isRegistering
            ? 'Create an account to keep your reading life in one place.'
            : 'Sign in to pick up where you left off.'}
        </p>
        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegistering && (
            <label>
              <span>Your name</span>
              <input
                autoComplete="name"
                maxLength={40}
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
          )}
          <label>
            <span>Email</span>
            <input
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            <span>Password</span>
            <input
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              type="password"
              minLength={isRegistering ? 8 : undefined}
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {isRegistering && <small>Use at least 8 characters.</small>}
          </label>
          {isRegistering && (
            <label>
              <span>Confirm password</span>
              <input
                autoComplete="new-password"
                type="password"
                maxLength={128}
                required
                aria-invalid={Boolean(confirmPasswordError)}
                aria-describedby={confirmPasswordError ? 'confirm-password-error' : undefined}
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value)
                  setConfirmPasswordError('')
                }}
              />
              {confirmPasswordError && <small id="confirm-password-error" role="alert">{confirmPasswordError}</small>}
            </label>
          )}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Please wait…' : isRegistering ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          {isRegistering ? 'Already have an account?' : 'New to Margins?'}{' '}
          <button type="button" onClick={changeMode} disabled={isSubmitting}>
            {isRegistering ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </section>
    </main>
  )
}

export default AuthScreen
