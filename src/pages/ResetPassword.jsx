import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Auth.css'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error || !data.session) {
        setMessage('This reset link is invalid or expired. Please request a new one.')
      } else {
        setReady(true)
      }
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY' && session) {
        setReady(true)
        setMessage('')
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error

      setMessage('Password updated successfully. Redirecting to login...')
      await supabase.auth.signOut()
      setTimeout(() => navigate('/login'), 1500)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="brand auth-brand">WALL<span>ORA</span><i>.</i></Link>
      <section className="auth-card">
        <p className="auth-eyebrow">SECURE YOUR ACCOUNT</p>
        <h1>New password.</h1>
        <p className="auth-description">
          Create a new password for your Wallora account.
        </p>
        {ready ? (
          <form onSubmit={handleSubmit}>
            <label htmlFor="new-password">NEW PASSWORD</label>
            <input
              id="new-password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={6}
              required
            />
            <label htmlFor="confirm-new-password">CONFIRM NEW PASSWORD</label>
            <input
              id="confirm-new-password"
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              minLength={6}
              required
            />
            {message && <p className="auth-message" role="status">{message}</p>}
            <button type="submit" disabled={loading}>
              {loading ? 'SAVING...' : 'SAVE NEW PASSWORD'}
            </button>
          </form>
        ) : (
          <p className="auth-message" role="status">
            {message || 'Verifying your reset link...'}
          </p>
        )}
        <p className="auth-switch"><Link to="/login">Back to Login</Link></p>
        <Link to="/" className="auth-back">← BACK TO WALLORA</Link>
      </section>
    </main>
  )
}
