import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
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
  const [wallpapers, setWallpapers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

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
          <a className="nav-auth" href="/login">LOGIN</a>
          <a className="nav-signup" href="/signup">SIGN UP</a>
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
                <a
                  className="wallpaper-image"
                  href={wallpaper.image_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img src={wallpaper.image_url} alt={wallpaper.title} />
                  <span className="image-open">VIEW IMAGE ↗</span>
                </a>

                <div className="wallpaper-info">
                  <div>
                    <h3>{wallpaper.title}</h3>
                    <p>{wallpaper.category}</p>
                  </div>
                  <a
                    className="download-link"
                    href={wallpaper.image_url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${wallpaper.title}`}
                  >
                    ↗
                  </a>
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
