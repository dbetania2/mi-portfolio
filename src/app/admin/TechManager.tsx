'use client'

import { useState, useMemo, useRef, ChangeEvent } from 'react'
import Image from 'next/image'
import styles from './AdminPanel.module.css'
import { TECH_CATEGORIES, TechCategory } from '@/lib/techIcons'
import {
  AdminTechnology,
  saveTechnology,
  deleteTechnology,
  uploadTechIcon,
} from './catalogActions'

interface TechManagerProps {
  technologies: AdminTechnology[]
  onRefresh: () => Promise<void>
}

const EMPTY_TECH: AdminTechnology = {
  name: '',
  short_name: null,
  category: 'Tools',
  icon_url: null,
}

export default function TechManager({
  technologies,
  onRefresh,
}: TechManagerProps) {
  const [form, setForm] = useState<AdminTechnology>(EMPTY_TECH)
  const [originalName, setOriginalName] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const [search, setSearch] = useState('')
  const [iconFilter, setIconFilter] = useState<'all' | 'with_icon' | 'no_icon'>('all')
  const [deleteTarget, setDeleteTarget] = useState<AdminTechnology | null>(null)

  const fileRef = useRef<HTMLInputElement>(null)
  const isEditing = Boolean(form.id)

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    setFeedback(null)

    const fd = new FormData()
    fd.append('file', file)
    const res = await uploadTechIcon(fd)
    setIsUploading(false)

    if (fileRef.current) fileRef.current.value = ''

    if (res.success && res.url) {
      setForm((prev) => ({ ...prev, icon_url: res.url! }))
    } else {
      setFeedback({
        type: 'error',
        text: res.error || 'No se pudo subir el ícono.',
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setFeedback(null)

    const res = await saveTechnology(form)
    setIsSaving(false)

    if (res.success) {
      const renamed =
        isEditing && originalName && originalName !== form.name.trim()
      setFeedback({
        type: 'success',
        text: renamed
          ? `✓ "${originalName}" se actualizó a "${form.name.trim()}" en el catálogo y en tus proyectos.`
          : isEditing
          ? '✓ Herramienta actualizada con éxito.'
          : '✓ Nueva herramienta agregada al Stack.',
      })
      setForm(EMPTY_TECH)
      setOriginalName(null)
      await onRefresh()
    } else {
      setFeedback({
        type: 'error',
        text: res.error || 'No se pudo guardar la herramienta.',
      })
    }
  }

  const startEdit = (t: AdminTechnology) => {
    setForm({
      id: t.id,
      name: t.name,
      short_name: t.short_name,
      category: t.category,
      icon_url: t.icon_url,
    })
    setOriginalName(t.name)
    setFeedback(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const cancelEdit = () => {
    setForm(EMPTY_TECH)
    setOriginalName(null)
    setFeedback(null)
  }

  const filtered = useMemo(() => {
    return technologies.filter((t) => {
      const q = search.trim().toLowerCase()
      const matchQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        (t.short_name || '').toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)

      const matchIcon =
        iconFilter === 'all' ||
        (iconFilter === 'with_icon' && Boolean(t.icon_url)) ||
        (iconFilter === 'no_icon' && !t.icon_url)

      return matchQuery && matchIcon
    })
  }, [technologies, search, iconFilter])

  return (
    <div>
      <div className={styles.pageHeader}>
        <div className={styles.pageTitleWrap}>
          <h1 className={styles.pageTitle}>&lt;/&gt; Stack Tecnológico</h1>
          <p className={styles.pageSubtitle}>
            Agregá herramientas, subí sus íconos PNG o corregí nombres sin romper proyectos
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={
            feedback.type === 'success' ? styles.alertSuccess : styles.alertError
          }
        >
          {feedback.text}
        </div>
      )}

      {/* Tarjeta simple para Crear o Editar */}
      <form onSubmit={handleSubmit} className={styles.cardSection}>
        <h2 className={styles.cardSectionTitle}>
          {isEditing
            ? `Editando herramienta: ${originalName}`
            : '+ Agregar nueva herramienta'}
        </h2>

        {isEditing && (
          <div className={styles.alertHint}>
            Si corregís el nombre (por ejemplo de <strong>node</strong> a{' '}
            <strong>Node</strong>), se actualizará automáticamente en todos los
            proyectos que la usen.
          </div>
        )}

        <div className={styles.grid3} style={{ marginBottom: '1rem' }}>
          <div className={styles.field}>
            <label className={styles.label}>Nombre *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="ej: Node.js, Docker, n8n"
              required
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Categoría *</label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as TechCategory })
              }
              className={styles.select}
            >
              {TECH_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Alias corto (opcional)</label>
            <input
              type="text"
              value={form.short_name || ''}
              onChange={(e) =>
                setForm({ ...form, short_name: e.target.value || null })
              }
              placeholder="ej: GAS para Google App Script"
              className={styles.input}
            />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          {/* Subida opcional de PNG */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <div className={styles.techThumbBox}>
              {form.icon_url ? (
                <Image
                  src={form.icon_url}
                  alt="Preview"
                  width={28}
                  height={28}
                  className={styles.pixelIconPreview}
                />
              ) : (
                <span style={{ fontSize: '0.85rem', color: '#8c4a6b' }}>TXT</span>
              )}
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/webp,image/gif,image/jpeg"
              onChange={handleUpload}
              style={{ display: 'none' }}
            />

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={styles.secondaryPillBtn}
              disabled={isUploading}
            >
              {isUploading
                ? 'Subiendo...'
                : form.icon_url
                ? 'Cambiar ícono PNG'
                : 'Subir ícono PNG (opcional)'}
            </button>

            {form.icon_url && (
              <button
                type="button"
                onClick={() => setForm({ ...form, icon_url: null })}
                className={styles.secondaryPillBtn}
              >
                Quitar ícono
              </button>
            )}

            <span style={{ fontSize: '0.95rem', color: '#8c4a6b' }}>
              {form.icon_url
                ? 'Con ícono asignado'
                : 'Sin ícono: se verá como badge de texto'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem' }}>
            {isEditing && (
              <button
                type="button"
                onClick={cancelEdit}
                className={styles.secondaryPillBtn}
                disabled={isSaving}
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              className={styles.primaryPillBtn}
              disabled={isSaving || isUploading}
            >
              {isSaving
                ? 'Guardando...'
                : isEditing
                ? 'Guardar cambios'
                : '+ Crear herramienta'}
            </button>
          </div>
        </div>
      </form>

      {/* Filtros del listado */}
      <div className={styles.toolbarRow}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre o categoría..."
          className={styles.searchInput}
        />

        <div className={styles.filterPills}>
          <button
            type="button"
            onClick={() => setIconFilter('all')}
            className={`${styles.filterPill} ${iconFilter === 'all' ? styles.filterPillActive : ''}`}
          >
            Todas ({technologies.length})
          </button>
          <button
            type="button"
            onClick={() => setIconFilter('with_icon')}
            className={`${styles.filterPill} ${iconFilter === 'with_icon' ? styles.filterPillActive : ''}`}
          >
            Con ícono ({technologies.filter((t) => Boolean(t.icon_url)).length})
          </button>
          <button
            type="button"
            onClick={() => setIconFilter('no_icon')}
            className={`${styles.filterPill} ${iconFilter === 'no_icon' ? styles.filterPillActive : ''}`}
          >
            Sin ícono ({technologies.filter((t) => !t.icon_url).length})
          </button>
        </div>
      </div>

      {/* Lista de tecnologías */}
      <div className={styles.listPanel}>
        {filtered.length === 0 ? (
          <div className={styles.emptyState}>No hay herramientas que coincidan.</div>
        ) : (
          filtered.map((t) => (
            <div key={t.id ?? t.name} className={styles.rowCard}>
              <div className={styles.techThumbBox}>
                {t.icon_url ? (
                  <Image
                    src={t.icon_url}
                    alt={t.name}
                    width={28}
                    height={28}
                    className={styles.pixelIconPreview}
                  />
                ) : (
                  <span style={{ fontSize: '0.85rem', color: '#8c4a6b' }}>TXT</span>
                )}
              </div>

              <div className={styles.rowMain}>
                <div className={styles.rowTitleLine}>
                  <h3 className={styles.rowTitle}>{t.name}</h3>
                  {t.short_name && (
                    <span className={styles.tagPill}>Alias: {t.short_name}</span>
                  )}
                </div>
                <div className={styles.pillsRow}>
                  <span className={styles.tagPill}>{t.category}</span>
                  <span
                    className={`${styles.tagPill} ${
                      t.icon_url ? '' : styles.tagPillMuted
                    }`}
                  >
                    {t.icon_url ? '● Con ícono PNG' : '○ Sin ícono (badge)'}
                  </span>
                  <span className={`${styles.tagPill} ${styles.tagPillMuted}`}>
                    Usada en {t.usage_count || 0} proyecto(s)
                  </span>
                </div>
              </div>

              <div className={styles.rowActions}>
                <button
                  type="button"
                  onClick={() => startEdit(t)}
                  className={styles.iconBtn}
                  title="Editar nombre, categoría o ícono"
                  aria-label={`Editar ${t.name}`}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(t)}
                  className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                  title="Eliminar herramienta"
                  aria-label={`Eliminar ${t.name}`}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6M14 11v6" />
                  </svg>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {deleteTarget && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <h3 className={styles.modalTitle}>¿Eliminar &quot;{deleteTarget.name}&quot;?</h3>
            <p className={styles.modalText}>
              {deleteTarget.usage_count && deleteTarget.usage_count > 0
                ? `Está asignada a ${deleteTarget.usage_count} proyecto(s). Si la eliminás, también se quitará de esos proyectos.`
                : 'No está asignada a ningún proyecto actualmente.'}
            </p>
            <div className={styles.modalActions}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className={styles.secondaryPillBtn}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = deleteTarget.id
                  setDeleteTarget(null)
                  if (!id) return
                  const res = await deleteTechnology(id)
                  if (res.success) {
                    setFeedback({ type: 'success', text: '✓ Herramienta eliminada.' })
                    await onRefresh()
                  } else {
                    setFeedback({ type: 'error', text: res.error || 'Error al eliminar.' })
                  }
                }}
                className={styles.dangerBtn}
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

