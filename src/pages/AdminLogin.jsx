import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Admin.css'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (loginError) {
      setError(loginError.message)
      setLoading(false)
      return
    }

    const { data: isAdmin, error: adminError } = await supabase.rpc(
      'is_wallora_admin'
    )

    if (adminError || !isAdmin) {
      await supabase.auth.signOut()
      setError('This account does not have administrator access.')
      setLoading(false)
      return
    }

    navigate('/admin')
  }

  return (
    <main className="admin-auth">
      <form className="admin-login-card" onSubmit={handleLogin}>
        <div className="admin-brand">W<span>•</span> WALLORA</div>
        <p className="admin-eyebrow">CONTROL CENTER</p>
        <h1>Welcome back.</h1>
        <p className="admin-subtitle">Sign in to manage your wallpaper collection.</p>

        <label htmlFor="admin-email">Email address</label>
        <input
          id="admin-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="username"
          required
        />

        <label htmlFor="admin-password">Password</label>
        <input
          id="admin-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
          required
        />

        {error && <p className="admin-error">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign in to Dashboard'}
        </button>

        <a href="/" className="admin-back">← Back to Wallora</a>
      </form>
    </main>
  )
}
