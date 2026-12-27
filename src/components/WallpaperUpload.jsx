import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

const MAX_FILES = 20
const MAX_SIZE = 10 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function WallpaperUpload({ onUploaded }) {
  const [category, setCategory] = useState('Cars')
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [message, setMessage] = useState('')
  const fileInput = useRef(null)

  async function handleUpload(e) {
    e.preventDefault()
    setMessage('')
    setProgress('')

    if (!files.length) {
      setMessage('Please select images first.')
      return
    }

    if (files.length > MAX_FILES) {
      setMessage(`Maximum ${MAX_FILES} images per batch.`)
      return
    }

    const invalid = files.find(file =>
      !ALLOWED_TYPES.includes(file.type) || file.size > MAX_SIZE
    )

    if (invalid) {
      setMessage(`${invalid.name}: Use JPG, PNG or WebP, maximum 10 MB each.`)
      return
    }

    setLoading(true)
    let successful = 0
    const errors = []

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      setProgress(`Uploading ${i + 1} of ${files.length}: ${file.name}`)

      const extension = file.type === 'image/jpeg'
        ? 'jpg'
        : file.type.split('/')[1]

      const filePath = `wallpapers/${Date.now()}-${crypto.randomUUID()}.${extension}`

      const { error: uploadError } = await supabase.storage
        .from('wallpapers')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        })

      if (uploadError) {
        errors.push(`${file.name}: ${uploadError.message}`)
        continue
      }

      const { data: publicData } = supabase.storage
        .from('wallpapers')
        .getPublicUrl(filePath)

      const title = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .trim() || `Wallpaper ${i + 1}`

      const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${crypto.randomUUID().slice(0, 8)}`

      const { error: insertError } = await supabase
        .from('wallpapers')
        .insert({
          title,
          slug,
          description: description.trim(),
          category,
          image_url: publicData.publicUrl,
          thumbnail_url: publicData.publicUrl,
          is_featured: false,
        })

      if (insertError) {
        await supabase.storage.from('wallpapers').remove([filePath])
        errors.push(`${file.name}: ${insertError.message}`)
        continue
      }

      successful++
    }

    setProgress(`Finished: ${successful} of ${files.length} uploaded.`)
    setMessage(
      errors.length
        ? `${successful} successful, ${errors.length} failed. ${errors.slice(0, 3).join(' | ')}`
        : `Success! ${successful} wallpapers uploaded to Cloud.`
    )

    if (successful > 0 && onUploaded) onUploaded()

    setFiles([])
    if (fileInput.current) fileInput.current.value = ''
    setLoading(false)
  }

  return (
    <section className="admin-content-card admin-upload-card">
      <div className="admin-content-heading">
        <div>
          <p className="admin-eyebrow">NEW CONTENT</p>
          <h2>Bulk Wallpaper Upload</h2>
        </div>
        <span>{files.length} selected</span>
      </div>

      <form onSubmit={handleUpload} className="admin-upload-form">
        <label>Choose category</label>
        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          disabled={loading}
        >
          <option>Cars</option>
          <option>Nature</option>
          <option>Space</option>
          <option>Windows</option>
          <option>Architecture</option>
          <option>Abstract</option>
          <option>Aesthetic</option>
          <option>Technology</option>
          <option>Minimal</option>
          <option>Travel</option>
        </select>

        <label>Description (optional)</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Describe this collection..."
          rows={3}
          disabled={loading}
        />

        <label>Select wallpapers (up to 20 images)</label>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={e => {
            setFiles(Array.from(e.target.files || []))
            setMessage('')
          }}
          disabled={loading}
        />

        {files.length > 0 && (
          <div className="admin-upload-file">
            {files.map((file, index) => (
              <p key={`${file.name}-${index}`}>
                {index + 1}. {file.name}
              </p>
            ))}
          </div>
        )}

        {progress && (
          <p className="admin-upload-message" role="status">{progress}</p>
        )}

        {message && (
          <p className="admin-upload-message" role="status">{message}</p>
        )}

        <button type="submit" disabled={loading || files.length === 0}>
          {loading ? 'Uploading...' : `Upload ${files.length || ''} Wallpapers`}
        </button>
      </form>
    </section>
  )
}
