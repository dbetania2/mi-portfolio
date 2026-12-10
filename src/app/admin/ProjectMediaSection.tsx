'use client'

import { useState, useRef, ChangeEvent } from 'react'
import Image from 'next/image'
import styles from './AdminPanel.module.css'
import { EditableProject, uploadProjectImage } from './actions'

interface ProjectMediaSectionProps {
  form: EditableProject
  setForm: React.Dispatch<React.SetStateAction<EditableProject>>
  onError: (msg: string | null) => void
}

export default function ProjectMediaSection({
  form,
  setForm,
  onError,
}: ProjectMediaSectionProps) {
  const [galleryUrlInput, setGalleryUrlInput] = useState('')
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const [isUploadingGallery, setIsUploadingGallery] = useState(false)

  const coverFileRef = useRef<HTMLInputElement>(null)
  const galleryFileRef = useRef<HTMLInputElement>(null)

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploadingCover(true)
    onError(null)

    const fd = new FormData()
    fd.append('file', file)
    const res = await uploadProjectImage(fd)
    setIsUploadingCover(false)

    if (res.success && res.url) {
      setForm((prev) => ({ ...prev, image_url: res.url! }))
    } else {
      onError(res.error || 'No se pudo subir la portada.')
    }
  }

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploadingGallery(true)
    onError(null)

    const fd = new FormData()
    fd.append('file', file)
    const res = await uploadProjectImage(fd)
    setIsUploadingGallery(false)

    if (res.success && res.url) {
      setForm((prev) => ({
        ...prev,
        images: [...(prev.images || []), res.url!],
      }))
    } else {
      onError(res.error || 'No se pudo subir la captura.')
    }
  }

  const handleAddGalleryUrl = () => {
    const trimmed = galleryUrlInput.trim()
    if (!trimmed) return
    setForm((prev) => ({
      ...prev,
      images: [...(prev.images || []), trimmed],
    }))
    setGalleryUrlInput('')
  }

  const handleRemoveGalleryImage = (idxToRemove: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== idxToRemove),
    }))
  }

  return (
    <section className={styles.cardSection}>
      <h2 className={styles.cardSectionTitle}>2. Imágenes y enlaces</h2>

      <div className={styles.field} style={{ marginBottom: '1.25rem' }}>
        <label className={styles.label}>Imagen de portada</label>
        <div className={styles.uploadRow}>
          <div className={styles.coverPreview}>
            {form.image_url ? (
              <Image
                src={form.image_url}
                alt="Portada"
                width={150}
                height={96}
                className={styles.thumbImg}
              />
            ) : (
              <span>Sin portada</span>
            )}
          </div>

          <div
            style={{
              flex: 1,
              minWidth: '240px',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.55rem',
            }}
          >
            <input
              ref={coverFileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleCoverUpload}
              style={{ display: 'none' }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => coverFileRef.current?.click()}
                className={styles.secondaryPillBtn}
                disabled={isUploadingCover}
              >
                {isUploadingCover
                  ? 'Subiendo portada...'
                  : 'Subir imagen desde tu PC'}
              </button>
              {form.image_url && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, image_url: '' })}
                  className={styles.secondaryPillBtn}
                >
                  Quitar portada
                </button>
              )}
            </div>
            <input
              type="text"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              placeholder="O pegar URL directa (https://...)"
              className={styles.input}
            />
          </div>
        </div>
      </div>

      <div className={styles.field} style={{ marginBottom: '1.25rem' }}>
        <label className={styles.label}>
          Galería adicional ({form.images?.length || 0} capturas)
        </label>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <input
            ref={galleryFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            onChange={handleGalleryUpload}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            onClick={() => galleryFileRef.current?.click()}
            className={styles.secondaryPillBtn}
            disabled={isUploadingGallery}
          >
            {isUploadingGallery ? 'Subiendo...' : '+ Subir captura'}
          </button>

          <div
            style={{
              display: 'flex',
              gap: '0.5rem',
              flex: 1,
              minWidth: '220px',
            }}
          >
            <input
              type="text"
              value={galleryUrlInput}
              onChange={(e) => setGalleryUrlInput(e.target.value)}
              placeholder="O pegar URL de captura..."
              className={styles.input}
            />
            <button
              type="button"
              onClick={handleAddGalleryUrl}
              className={styles.secondaryPillBtn}
            >
              Añadir
            </button>
          </div>
        </div>

        {form.images && form.images.length > 0 && (
          <div className={styles.galleryGrid}>
            {form.images.map((imgUrl, idx) => (
              <div key={`${imgUrl}-${idx}`} className={styles.galleryThumb}>
                <Image
                  src={imgUrl}
                  alt={`Captura ${idx + 1}`}
                  fill
                  sizes="130px"
                  className={styles.thumbImg}
                />
                <button
                  type="button"
                  onClick={() => handleRemoveGalleryImage(idx)}
                  className={styles.galleryRemove}
                  aria-label="Eliminar captura"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={styles.grid2}>
        <div className={styles.field}>
          <label className={styles.label}>URL Repositorio GitHub</label>
          <input
            type="url"
            value={form.github_url}
            onChange={(e) => setForm({ ...form, github_url: e.target.value })}
            placeholder="https://github.com/..."
            className={styles.input}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>URL Demo / Sitio en vivo</label>
          <input
            type="url"
            value={form.live_url}
            onChange={(e) => setForm({ ...form, live_url: e.target.value })}
            placeholder="https://..."
            className={styles.input}
          />
        </div>
      </div>
    </section>
  )
}

