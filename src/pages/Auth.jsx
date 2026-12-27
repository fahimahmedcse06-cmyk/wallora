import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Auth.css'

export default function Auth({ mode }) {
  const isSignup = mode === 'signup'
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  async function handleGoogleLogin() {
    setMessage('')
    setLoading(true)

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            prompt: 'select_account'
          }
        }
      })

      if (error) throw error
    } catch (error) {
      setMessage(error.message)
      setLoading(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')

    if (isSignup && password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin
          }
        })

        if (error) throw error

        if (data.session) {
          navigate('/')
        } else {
          setMessage('Account created. Check your email to confirm your account.')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (error) throw error
        navigate('/')
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="brand auth-brand">
        WALL<span>ORA</span><i>.</i>
      </Link>

      <section className="auth-card">
        <p className="auth-eyebrow">WELCOME TO WALLORA</p>

        <h1>{isSignup ? 'Create your account.' : 'Welcome back.'}</h1>

        <p className="auth-description">
          {isSignup
            ? 'Join Wallora and make your screen feel like you.'
            : 'Sign in to continue your wallpaper experience.'}
        </p>

        <button
          type="button"
          className="auth-google-button"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          <span className="google-mark">G</span>
          Continue with Google
        </button>

        <div className="auth-divider"><span>OR CONTINUE WITH EMAIL</span></div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="auth-email">EMAIL ADDRESS</label>
          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />

          <label htmlFor="auth-password">PASSWORD</label>
          <input
            id="auth-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={6}
            required
          />
          <button
            type="button"
            className="auth-password-toggle"
            onClick={() => setShowPassword(value => !value)}
          >
            {showPassword ? 'Hide password' : 'Show password'}
          </button>

          {!isSignup && (
            <p className="auth-switch" style={{ textAlign: 'right', marginTop: '12px' }}>
              <Link to="/forgot-password">Forgot password?</Link>
            </p>
          )}

          {isSignup && (
            <>
              <label htmlFor="auth-confirm">CONFIRM PASSWORD</label>
              <input
                id="auth-confirm"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                autoComplete="new-password"
                minLength={6}
                required
              />
            </>
          )}

          {message && <p className="auth-message" role="status">{message}</p>}

          <button type="submit" disabled={loading}>
            {loading
              ? 'PLEASE WAIT...'
              : isSignup
                ? 'CREATE ACCOUNT'
                : 'SIGN IN'}
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? 'Already have an account?' : "Don't have an account?"}
          {' '}
          <Link to={isSignup ? '/login' : '/signup'}>
            {isSignup ? 'Login' : 'Sign up'}
          </Link>
        </p>

        <Link to="/" className="auth-back">← BACK TO WALLORA</Link>
      </section>
    </main>
  )
}
