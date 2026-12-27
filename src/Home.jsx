import { useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import { useAuth } from './context/AuthContext'
import './App.css'

const categories = [
  {
    name: 'Abstract',
    image: 'https://images.unsplash.com/photo-1550859492-d5da9d8e45f3?w=900',
    shape: 'wide'
  },
  {
    name: 'Nature',
    image: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=900'
  },
  {
    name: 'Architecture',
    image: 'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?w=900'
  },
  {
    name: 'Aesthetic',
    image: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=900'
  },
  {
    name: 'Space',
    image: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=900'
  },
  {
    name: 'Cars',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900'
  },
  {
    name: 'Minimal',
    image: 'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=900'
  },
  {
    name: 'Travel',
    image: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=900'
  }
]

function App() {
  const { user, loading: authLoading, logout } = useAuth()

  const [favoriteIds, setFavoriteIds] = useState([])
  const [favoriteBusy, setFavoriteBusy] = useState(null)

  useEffect(() => {
    let active = true

    async function loadFavoriteIds() {
      if (!user?.id) {
        setFavoriteIds([])
        return
      }

      const { data, error } = await supabase
        .from('favorites')
        .select('wallpaper_id')
        .eq('user_id', user.id)

      if (!active) return

      if (error) {
        console.error('Could not load favorites:', error.message)
        return
      }

      setFavoriteIds((data || []).map((item) => item.wallpaper_id))
    }

    loadFavoriteIds()

    return () => {
      active = false
    }
  }, [user?.id])

  async function toggleFavorite(wallpaperId) {
    if (!user?.id) {
      window.location.href = '/login'
      return
    }

    if (favoriteBusy === wallpaperId) return
    setFavoriteBusy(wallpaperId)

    const isFavorite = favoriteIds.includes(wallpaperId)

    try {
      if (isFavorite) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('wallpaper_id', wallpaperId)

        if (error) throw error

        const { error: activityError } = await supabase.rpc(
          'log_wallora_activity',
          { p_action: 'favorite_removed', p_wallpaper_id: wallpaperId }
        )
        if (activityError) console.warn('Activity log:', activityError.message)

        setFavoriteIds((current) =>
          current.filter((id) => id !== wallpaperId)
        )
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert({
            user_id: user.id,
            wallpaper_id: wallpaperId,
          })

        if (error) throw error

        const { error: activityError } = await supabase.rpc(
          'log_wallora_activity',
          { p_action: 'favorite_added', p_wallpaper_id: wallpaperId }
        )
        if (activityError) console.warn('Activity log:', activityError.message)

        setFavoriteIds((current) => [...current, wallpaperId])
      }
    } catch (error) {
      console.error('Favorite update failed:', error.message)
      window.alert('Could not update favorite. Please try again.')
    } finally {
      setFavoriteBusy(null)
    }
  }

  async function handleWallpaperDownload(wallpaper) {
    try {
      const response = await fetch(wallpaper.image_url)

      if (!response.ok) {
        throw new Error(`Image download failed: ${response.status}`)
      }

      const blob = await response.blob()
      const objectUrl = URL.createObjectURL(blob)

      const extensionByType = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/avif': 'avif',
      }

      const extension =
        extensionByType[blob.type] ||
        new URL(wallpaper.image_url).pathname.match(/\\.(jpg|jpeg|png|webp|avif)$/i)?.[1] ||
        'jpg'

      const safeTitle =
        (wallpaper.title || 'wallpaper')
          .normalize('NFKD')
          .replace(/[^a-zA-Z0-9_-]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 80) || 'wallpaper'

      const link = document.createElement('a')
      link.href = objectUrl
      link.download = `${safeTitle}.${extension}`
      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500)

      const { error } = await supabase.rpc('record_wallpaper_download', {
        p_wallpaper_id: wallpaper.id,
      })

      if (error) {
        console.error('Download tracking failed:', error.message)
      }
    } catch (error) {
      console.error('Wallpaper download failed:', error)
      window.alert('Download failed. Please check your connection and try again.')
    }
  }

  const [profileOpen, setProfileOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [wallpapers, setWallpapers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [viewerIndex, setViewerIndex] = useState(null)
  const [viewerZoom, setViewerZoom] = useState(1)
  const touchStartX = useRef(null)

  function openViewer(wallpaper) {
    const index = filtered.findIndex(item => item.id === wallpaper.id)
    if (index < 0) return
    setViewerIndex(index)
    setViewerZoom(1)
  }

  function closeViewer() {
    setViewerIndex(null)
    setViewerZoom(1)
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {})
    }
  }

  function navigateViewer(direction) {
    if (!filtered.length) return
    setViewerIndex(current => {
      if (current === null) return null
      return (current + direction + filtered.length) % filtered.length
    })
    setViewerZoom(1)
  }

  async function toggleViewerFullscreen() {
    try {
      const viewer = document.querySelector('.wallora-viewer')
      if (!document.fullscreenElement) {
        await viewer?.requestFullscreen?.()
      } else {
        await document.exitFullscreen?.()
      }
    } catch (error) {
      console.warn('Fullscreen unavailable:', error)
    }
  }

  async function shareWallpaper(wallpaper) {
    const shareData = {
      title: wallpaper.title,
      text: `Check out ${wallpaper.title} on Wallora`,
      url: wallpaper.image_url,
    }

    try {
      if (navigator.share) {
        await navigator.share(shareData)
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(wallpaper.image_url)
        window.alert('Wallpaper link copied!')
      } else {
        window.prompt('Copy wallpaper link:', wallpaper.image_url)
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        window.alert('Could not share this wallpaper.')
      }
    }
  }

  useEffect(() => {
    if (viewerIndex === null) return

    function handleViewerKeys(event) {
      if (event.key === 'Escape') closeViewer()
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        navigateViewer(1)
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        navigateViewer(-1)
      }
    }

    document.addEventListener('keydown', handleViewerKeys)
    document.body.classList.add('wallora-viewer-open')

    return () => {
      document.removeEventListener('keydown', handleViewerKeys)
      document.body.classList.remove('wallora-viewer-open')
    }
  }, [viewerIndex])

  useEffect(() => {
    async function loadWallpapers() {
      const { data, error } = await supabase
        .from('wallpapers')
        .select('id, title, category, description, image_url, downloads, created_at')
        .order('created_at', { ascending: false })

      if (error) {
        setLoadError(error.message)
      } else {
        setWallpapers(data || [])
      }

      setLoading(false)
    }

    loadWallpapers()
  }, [])

  const filtered = wallpapers.filter((wallpaper) => {
    const matchesSearch =
      `${wallpaper.title} ${wallpaper.category} ${wallpaper.description || ''}`
        .toLowerCase().includes(search.toLowerCase())

    const matchesCategory =
      category === 'All' || wallpaper.category === category

    return matchesSearch && matchesCategory
  })

  const activeWallpaper =
    viewerIndex !== null ? filtered[viewerIndex] : null

  return (
    <main className="wallora">
      <header className="navbar">
        <a className="brand" href="/">
          WALL<span>ORA</span><i>.</i>
        </a>

        <span className="nav-center">THE ART OF YOUR SCREEN</span>

        <nav className="nav-actions">
          <a className="nav-link" href="#gallery">
            EXPLORE <span>↗</span>
          </a>
          {!authLoading && user ? (
            <div className="nav-profile">
              <button
                className="nav-profile-trigger"
                type="button"
                onClick={() => setProfileOpen(value => !value)}
                aria-expanded={profileOpen}
              >
                <span className="nav-avatar">
                  {(user.email?.[0] || 'U').toUpperCase()}
                </span>
                <span className="nav-profile-label">MY ACCOUNT</span>
                <span className="nav-profile-arrow">⌄</span>
              </button>

              {profileOpen && (
                <div className="nav-profile-menu">
                  <p className="nav-profile-caption">SIGNED IN AS</p>
                  <p className="nav-profile-email">{user.email}</p>
                  <a href="/profile" className="nav-profile-item">
                    My Profile
                  </a>
                  <button
                    type="button"
                    className="nav-logout"
                    onClick={async () => {
                      setLogoutError('')
                      try {
                        await logout()
                        setProfileOpen(false)
                      } catch (error) {
                        setLogoutError(error.message || 'Logout failed.')
                      }
                    }}
                  >
                    Sign out ↗
                  </button>
                  {logoutError && (
                    <p className="nav-profile-error">{logoutError}</p>
                  )}
                </div>
              )}
            </div>
          ) : !authLoading ? (
            <>
              <a className="nav-auth" href="/login">LOGIN</a>
              <a className="nav-signup" href="/signup">SIGN UP</a>
            </>
          ) : null}
        </nav>
      </header>

      <section className="discovery">
        <div className="hero-panel">
          <div className="hero-content">
            <p className="eyebrow">A WORLD OF WALLPAPERS</p>

            <h1>
              Your screen.
              <br />
              Your <span>universe.</span>
            </h1>

            <p className="hero-description">
              Discover beautiful visuals, explore new moods,
              and give your screen a personality of its own.
            </p>

            <div className="search-box">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search wallpapers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <span className="search-arrow">↗</span>
            </div>

            <p className="search-hint">FIND YOUR NEXT FAVORITE WALLPAPER</p>
          </div>

          <div className="hero-bottom">
            <span>CURATED VISUAL COLLECTION</span>
            <span>01 — 08</span>
          </div>
        </div>

        <div className="category-panel">
          <div className="category-heading">
            <span>EXPLORE BY CATEGORY</span>
            <span>SELECT YOUR MOOD ↘</span>
          </div>

          <div className="category-grid">
            {categories.map((item, index) => (
              <button
                className={`category-card ${item.shape || ''}`}
                key={item.name}
                onClick={() => {
                  setCategory(item.name)
                  document.getElementById('gallery')?.scrollIntoView({
                    behavior: 'smooth'
                  })
                }}
                style={{ backgroundImage: `url("${item.image}")` }}
              >
                <span className="category-number">
                  0{index + 1}
                </span>
                <span className="category-name">{item.name}</span>
                <span className="category-arrow">↗</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="gallery-section" id="gallery">
        <div className="gallery-heading">
          <div>
            <p className="eyebrow">HANDPICKED FOR YOU</p>
            <h2>Featured <span>wallpapers.</span></h2>
          </div>

          <p className="gallery-description">
            A little inspiration for your everyday screen.
          </p>
        </div>

        <div className="filter-row">
          {['All', 'Aesthetic', 'Nature', 'Anime', 'Cars', 'Space'].map(
            (item) => (
              <button
                key={item}
                className={category === item ? 'filter active' : 'filter'}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            )
          )}
        </div>

        <div className="wallpaper-grid">
          {loading ? (
            <p className="empty-message">Loading wallpapers from the cloud...</p>
          ) : loadError ? (
            <p className="empty-message">Could not load wallpapers: {loadError}</p>
          ) : filtered.length > 0 ? (
            filtered.map((wallpaper) => (
              <article className="wallpaper-card" key={wallpaper.id}>
                <button
                  className="wallpaper-image"
                  type="button"
                  onClick={() => openViewer(wallpaper)}
                  aria-label={`View ${wallpaper.title} fullscreen`}
                >
                  <img src={wallpaper.image_url} alt={wallpaper.title} />
                  <span className="image-open">VIEW IMAGE ↗</span>
                </button>

                <div className="wallpaper-info">
                  <div>
                    <h3>{wallpaper.title}</h3>
                    <p>{wallpaper.category}</p>
                  </div>
                  <button
                    type="button"
                    className="download-link"
                    onClick={() => handleWallpaperDownload(wallpaper)}
                    aria-label={`Download ${wallpaper.title}`}
                  >
                    ↓
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p className="empty-message">
              No wallpapers in this category yet. More coming soon.
            </p>
          )}
        </div>
      </section>


      {activeWallpaper && (
        <div
          className="wallora-viewer"
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen wallpaper viewer"
          onTouchStart={event => {
            touchStartX.current = event.touches[0].clientX
          }}
          onTouchEnd={event => {
            if (touchStartX.current === null) return
            const difference = event.changedTouches[0].clientX - touchStartX.current
            if (Math.abs(difference) > 55) {
              navigateViewer(difference < 0 ? 1 : -1)
            }
            touchStartX.current = null
          }}
        >
          <div className="viewer-topbar">
            <a className="viewer-brand" href="/">WALL<span>ORA</span>.</a>
            <div className="viewer-counter">
              {String(viewerIndex + 1).padStart(2, '0')} / {String(filtered.length).padStart(2, '0')}
            </div>
            <button className="viewer-icon-button" onClick={closeViewer} aria-label="Close viewer">✕</button>
          </div>

          <button
            className="viewer-arrow viewer-prev"
            onClick={() => navigateViewer(-1)}
            aria-label="Previous wallpaper"
          >‹</button>

          <div className="viewer-stage">
            <img
              className="viewer-main-image"
              src={activeWallpaper.image_url}
              alt={activeWallpaper.title}
              style={{ transform: `scale(${viewerZoom})` }}
            />
          </div>

          <button
            className="viewer-arrow viewer-next"
            onClick={() => navigateViewer(1)}
            aria-label="Next wallpaper"
          >›</button>

          <div className="viewer-bottom">
            <div className="viewer-details">
              <h2>{activeWallpaper.title}</h2>
              <p>{activeWallpaper.category}</p>
            </div>

            <div className="viewer-tools">
              <button onClick={() => setViewerZoom(value => Math.max(1, +(value - 0.25).toFixed(2)))} aria-label="Zoom out">−</button>
              <span>{Math.round(viewerZoom * 100)}%</span>
              <button onClick={() => setViewerZoom(value => Math.min(2.5, +(value + 0.25).toFixed(2)))} aria-label="Zoom in">+</button>
              <button onClick={() => setViewerZoom(1)} aria-label="Reset zoom">↺</button>
              <button onClick={toggleViewerFullscreen} aria-label="Toggle fullscreen">⛶</button>
              <button
                className={favoriteIds.includes(activeWallpaper.id) ? 'viewer-favorite is-favorite' : 'viewer-favorite'}
                onClick={() => toggleFavorite(activeWallpaper.id)}
                disabled={favoriteBusy === activeWallpaper.id}
                aria-label="Toggle favorite"
              >{favoriteIds.includes(activeWallpaper.id) ? '♥' : '♡'}</button>
              <button onClick={() => handleWallpaperDownload(activeWallpaper)} aria-label="Download wallpaper">↓</button>
              <button onClick={() => shareWallpaper(activeWallpaper)} aria-label="Share wallpaper">↗</button>
            </div>
          </div>

          <div className="viewer-thumbnails" aria-label="Wallpaper thumbnails">
            {filtered.map((wallpaper, index) => (
              <button
                key={wallpaper.id}
                className={index === viewerIndex ? 'viewer-thumb active' : 'viewer-thumb'}
                onClick={() => {
                  setViewerIndex(index)
                  setViewerZoom(1)
                }}
                aria-label={`Go to wallpaper ${index + 1}`}
              >
                <img src={wallpaper.image_url} alt="" />
              </button>
            ))}
          </div>
        </div>
      )}

      <footer className="footer">
        <a className="brand" href="/">
          WALL<span>ORA</span><i>.</i>
        </a>
        <p>MAKE YOUR SCREEN FEEL LIKE YOU.</p>
        <span>© 2026 WALLORA</span>
      </footer>
    </main>
  )
}

export default App
