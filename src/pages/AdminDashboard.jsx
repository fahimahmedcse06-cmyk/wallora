import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Admin.css'
import WallpaperUpload from '../components/WallpaperUpload'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [wallpapers, setWallpapers] = useState([])
  const [email, setEmail] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    async function loadDashboard() {
      const { data: sessionData } = await supabase.auth.getSession()
      const session = sessionData?.session

      if (!session) {
        navigate('/admin/login', { replace: true })
        return
      }

      setEmail(session.user.email || '')

      const { data: isAdmin, error: adminError } = await supabase.rpc(
        'is_wallora_admin'
      )

      if (adminError || !isAdmin) {
        await supabase.auth.signOut()
        navigate('/admin/login', { replace: true })
        return
      }

      const { data, error } = await supabase
        .from('wallpapers')
        .select('id, title, category, image_url, downloads, created_at')
        .order('created_at', { ascending: false })

      if (!error) setWallpapers(data || [])
      setLoading(false)
    }

    loadDashboard()
  }, [navigate, refreshKey])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/admin/login', { replace: true })
  }

  if (loading) {
    return <main className="admin-auth">Checking administrator access...</main>
  }

  return (
    <main className="admin-dashboard">
      <aside className="admin-sidebar">
        <div className="admin-brand">W<span>•</span> WALLORA</div>
        <p className="admin-sidebar-label">WORKSPACE</p>
        <div className="admin-nav-active">▦ &nbsp; Overview</div>
        <div className="admin-sidebar-bottom">
          <p>{email}</p>
          <button onClick={handleLogout}>Sign out ↗</button>
          <a href="/">← View website</a>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="admin-eyebrow">WALLORA / ADMIN</p>
            <h1>Overview</h1>
          </div>
          <span className="admin-online">● ADMIN ACCESS</span>
        </header>

        <div className="admin-stats">
          <article>
            <p>TOTAL WALLPAPERS</p>
            <strong>{wallpapers.length}</strong>
          </article>
          <article>
            <p>TOTAL DOWNLOADS</p>
            <strong>
              {wallpapers.reduce((sum, item) => sum + (item.downloads || 0), 0)}
            </strong>
          </article>
          <article>
            <p>CATEGORIES</p>
            <strong>{new Set(wallpapers.map(item => item.category)).size}</strong>
          </article>
        </div>

        <WallpaperUpload onUploaded={() => setRefreshKey(value => value + 1)} />

        <section className="admin-content-card">
          <div className="admin-content-heading">
            <div>
              <p className="admin-eyebrow">COLLECTION</p>
              <h2>Wallpaper Library</h2>
            </div>
            <span>{wallpapers.length} items</span>
          </div>

          {wallpapers.length === 0 ? (
            <p className="admin-empty">No wallpapers found in your database yet.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>WALLPAPER</th>
                    <th>CATEGORY</th>
                    <th>DOWNLOADS</th>
                  </tr>
                </thead>
                <tbody>
                  {wallpapers.map(item => (
                    <tr key={item.id}>
                      <td>
                        <div className="admin-wallpaper-cell">
                          <img src={item.image_url} alt="" />
                          <span>{item.title}</span>
                        </div>
                      </td>
                      <td>{item.category}</td>
                      <td>{item.downloads || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </main>
  )
}
