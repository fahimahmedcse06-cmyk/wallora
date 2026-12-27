import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Auth.css'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      })

      if (error) throw error
      setMessage('If an account exists for this email, a password reset link has been sent.')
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
        <p className="auth-eyebrow">ACCOUNT RECOVERY</p>
        <h1>Forgot password?</h1>
        <p className="auth-description">
          Enter your registered email address. We will send you a secure password reset link.
        </p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="recovery-email">EMAIL ADDRESS</label>
          <input
            id="recovery-email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
          {message && <p className="auth-message" role="status">{message}</p>}
          <button type="submit" disabled={loading}>
            {loading ? 'PLEASE WAIT...' : 'SEND RESET LINK'}
          </button>
        </form>
        <p className="auth-switch"><Link to="/login">Back to Login</Link></p>
        <Link to="/" className="auth-back">← BACK TO WALLORA</Link>
      </section>
    </main>
  )
}
