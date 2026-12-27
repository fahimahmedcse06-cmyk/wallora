import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import './Profile.css'

const activityLabels = {
  download: 'Downloaded a wallpaper',
  favorite_added: 'Added to favorites',
  favorite_removed: 'Removed from favorites',
  profile_updated: 'Updated profile',
}

const activityIcons = {
  download: '↓',
  favorite_added: '♥',
  favorite_removed: '♡',
  profile_updated: '✎',
}

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function Profile() {
  const { user, loading: authLoading, logout } = useAuth()

  const [activeTab, setActiveTab] = useState('overview')
  const [profile, setProfile] = useState({ full_name: '', username: '' })
  const [favorites, setFavorites] = useState([])
  const [downloads, setDownloads] = useState([])
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user?.id) return

    let active = true

    async function loadAccount() {
      setLoading(true)
      setError('')

      const [
        profileResult,
        favoritesResult,
        downloadsResult,
        activityResult,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, username')
          .eq('id', user.id)
          .maybeSingle(),

        supabase
          .from('favorites')
          .select('id, wallpaper_id, created_at, wallpapers(id, title, category, image_url, downloads)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),

        supabase
          .from('download_history')
          .select('id, wallpaper_id, created_at, wallpapers(id, title, category, image_url, downloads)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),

        supabase
          .from('activity_logs')
          .select('id, action, wallpaper_id, created_at, wallpapers(title, image_url)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(30),
      ])

      if (!active) return

      console.log('[Wallora profile query]', profileResult.error ? profileResult.error : 'OK')
      console.log('[Wallora favorites query]', favoritesResult.error ? favoritesResult.error : 'OK')
      console.log('[Wallora downloads query]', downloadsResult.error ? downloadsResult.error : 'OK')
      console.log('[Wallora activity query]', activityResult.error ? activityResult.error : 'OK')

      if (profileResult.error) {
        setError(`Profile: ${profileResult.error.message}`)
      } else if (profileResult.data) {
        setProfile({
          full_name: profileResult.data.full_name || '',
          username: profileResult.data.username || '',
        })
      }

      if (favoritesResult.error) {
        setError((current) => current || favoritesResult.error.message)
      } else {
        setFavorites((favoritesResult.data || []).filter((item) => item.wallpapers))
      }

      if (downloadsResult.error) {
        setError((current) => current || downloadsResult.error.message)
      } else {
        setDownloads((downloadsResult.data || []).filter((item) => item.wallpapers))
      }

      if (activityResult.error) {
        setError((current) => current || activityResult.error.message)
      } else {
        setActivities(activityResult.data || [])
      }

      setLoading(false)
    }

    loadAccount()

    return () => {
      active = false
    }
  }, [user?.id])

  async function saveProfile(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    const cleanName = profile.full_name.trim()
    const cleanUsername = profile.username.trim()

    if (cleanUsername && !/^[a-zA-Z0-9_]{3,20}$/.test(cleanUsername)) {
      setError('Username must be 3–20 characters: letters, numbers or underscore.')
      return
    }

    setSaving(true)

    const { error: saveError } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        full_name: cleanName || null,
        username: cleanUsername || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' })

    setSaving(false)

    if (saveError) {
      setError(saveError.message)
      return
    }

    const { error: activityError } = await supabase.rpc(
      'log_wallora_activity',
      { p_action: 'profile_updated', p_wallpaper_id: null }
    )

    if (activityError) console.warn('Activity log:', activityError.message)

    setMessage('Your profile has been saved.')

    const { data } = await supabase
      .from('activity_logs')
      .select('id, action, wallpaper_id, created_at, wallpapers(title, image_url)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30)

    if (data) setActivities(data)
  }

  async function removeFavorite(wallpaperId) {
    const { error: removeError } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', user.id)
      .eq('wallpaper_id', wallpaperId)

    if (removeError) {
      setError(removeError.message)
      return
    }

    const { error: activityError } = await supabase.rpc(
      'log_wallora_activity',
      { p_action: 'favorite_removed', p_wallpaper_id: wallpaperId }
    )

    if (activityError) console.warn('Activity log:', activityError.message)

    setFavorites((current) =>
      current.filter((item) => item.wallpaper_id !== wallpaperId)
    )

    const { data } = await supabase
      .from('activity_logs')
      .select('id, action, wallpaper_id, created_at, wallpapers(title, image_url)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30)

    if (data) setActivities(data)
  }

  if (authLoading) {
    return <main className="account-page"><div className="account-loading">Loading account...</div></main>
  }

  if (!user) return <Navigate to="/login" replace />

  const displayName = profile.full_name || user.email?.split('@')[0] || 'Member'

  return (
    <main className="account-page">
      <div className="account-shell">
        <Link to="/" className="account-back">← Back to Wallora</Link>

        <header className="account-heading">
          <div className="account-avatar">
            {(displayName[0] || 'W').toUpperCase()}
          </div>
          <div>
            <p className="account-eyebrow">PERSONAL SPACE</p>
            <h1>My Account</h1>
            <p className="account-email">{user.email}</p>
          </div>
        </header>

        <nav className="account-tabs" aria-label="Account sections">
          <button className={activeTab === 'overview' ? 'active' : ''} onClick={() => setActiveTab('overview')}>Overview</button>
          <button className={activeTab === 'favorites' ? 'active' : ''} onClick={() => setActiveTab('favorites')}>♥ Favorites <span>{favorites.length}</span></button>
          <button className={activeTab === 'downloads' ? 'active' : ''} onClick={() => setActiveTab('downloads')}>↓ Downloads <span>{downloads.length}</span></button>
          <button className={activeTab === 'settings' ? 'active' : ''} onClick={() => setActiveTab('settings')}>⚙ Settings</button>
        </nav>

        {message && <div className="account-message">{message}</div>}
        {error && <div className="account-error">{error}</div>}

        {loading ? (
          <div className="account-loading">Loading your account data...</div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <section className="account-section">
                <p className="account-eyebrow">YOUR WALLORA SPACE</p>
                <h2 className="account-overview-title">Welcome back, {displayName}</h2>
                <p className="account-overview-subtitle">Here is a snapshot of your activity.</p>

                <div className="account-stats">
                  <button onClick={() => setActiveTab('favorites')}>
                    <span className="account-stat-icon">♥</span>
                    <strong>{favorites.length}</strong>
                    <span>Favorites</span>
                  </button>
                  <button onClick={() => setActiveTab('downloads')}>
                    <span className="account-stat-icon">↓</span>
                    <strong>{downloads.length}</strong>
                    <span>Downloads</span>
                  </button>
                  <div>
                    <span className="account-stat-icon">◷</span>
                    <strong>{activities.length}</strong>
                    <span>Recent activities</span>
                  </div>
                </div>

                <div className="account-section-heading account-activity-heading">
                  <div><p className="account-eyebrow">YOUR LATEST ACTIONS</p><h2>Recent Activity</h2></div>
                  <span>Latest {activities.length}</span>
                </div>

                {activities.length === 0 ? (
                  <div className="account-empty">
                    <span>◷</span>
                    <h3>No recent activity</h3>
                    <p>Your downloads, favorites and profile updates will appear here.</p>
                    <Link to="/">Explore wallpapers</Link>
                  </div>
                ) : (
                  <div className="account-activity-list">
                    {activities.map((item) => (
                      <article className="account-activity-item" key={item.id}>
                        <div className="account-activity-icon">{activityIcons[item.action] || '•'}</div>
                        {item.wallpapers?.image_url && (
                          <img src={item.wallpapers.image_url} alt="" loading="lazy" />
                        )}
                        <div className="account-activity-content">
                          <h3>{activityLabels[item.action] || item.action}</h3>
                          <p>{item.wallpapers?.title || (item.action === 'profile_updated' ? 'Account details' : 'Wallpaper')}</p>
                          <time>{formatDate(item.created_at)}</time>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'favorites' && (
              <section className="account-section">
                <div className="account-section-heading">
                  <div><p className="account-eyebrow">YOUR COLLECTION</p><h2>Favorite Wallpapers</h2></div>
                  <span>{favorites.length} saved</span>
                </div>
                {favorites.length === 0 ? (
                  <div className="account-empty"><span>♡</span><h3>No favorites yet</h3><p>Explore wallpapers and save the ones you like.</p><Link to="/">Explore wallpapers</Link></div>
                ) : (
                  <div className="account-wallpaper-grid">
                    {favorites.map((item) => {
                      const wallpaper = item.wallpapers
                      return (
                        <article className="account-wallpaper" key={item.id}>
                          <a href={wallpaper.image_url} target="_blank" rel="noreferrer"><img src={wallpaper.image_url} alt={wallpaper.title} loading="lazy" /></a>
                          <div className="account-wallpaper-info">
                            <div><h3>{wallpaper.title}</h3><p>{wallpaper.category}</p></div>
                            <button onClick={() => removeFavorite(item.wallpaper_id)} aria-label="Remove favorite">♥</button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'downloads' && (
              <section className="account-section">
                <div className="account-section-heading">
                  <div><p className="account-eyebrow">YOUR ACTIVITY</p><h2>Download History</h2></div>
                  <span>{downloads.length} records</span>
                </div>
                {downloads.length === 0 ? (
                  <div className="account-empty"><span>↓</span><h3>No downloads yet</h3><p>Wallpapers you download while signed in will appear here.</p><Link to="/">Explore wallpapers</Link></div>
                ) : (
                  <div className="account-history-list">
                    {downloads.map((item) => {
                      const wallpaper = item.wallpapers
                      return (
                        <article className="account-history-item" key={item.id}>
                          <img src={wallpaper.image_url} alt={wallpaper.title} loading="lazy" />
                          <div><h3>{wallpaper.title}</h3><p>{wallpaper.category}</p><time>{formatDate(item.created_at)}</time></div>
                          <a href={wallpaper.image_url} target="_blank" rel="noreferrer">Open ↗</a>
                        </article>
                      )
                    })}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'settings' && (
              <section className="account-section account-settings">
                <p className="account-eyebrow">PROFILE PREFERENCES</p>
                <h2>Account Settings</h2>
                <form onSubmit={saveProfile}>
                  <label>Full name<input value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} placeholder="Your full name" maxLength={80} /></label>
                  <label>Username<input value={profile.username} onChange={(e) => setProfile({ ...profile, username: e.target.value })} placeholder="your_username" maxLength={20} /></label>
                  <label>Email address<input value={user.email || ''} readOnly /></label>
                  <button className="account-save" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button>
                </form>
                <div className="account-security">
                  <h3>Account session</h3>
                  <p>You are signed in with {user.email}.</p>
                  <button className="account-logout" onClick={async () => { try { await logout() } catch (e) { setError(e.message) } }}>Sign out</button>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  )
}
