'use client'

import { useState } from 'react'
import styles from './AdminPanel.module.css'
import {
  AdminCategory,
  saveCategory,
  deleteCategory,
} from './catalogActions'

interface CategoryManagerProps {
  categories: AdminCategory[]
  onRefresh: () => Promise<void>
}

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export default function CategoryManager({
  categories,
  onRefresh,
}: CategoryManagerProps) {
  const [form, setForm] = useState<AdminCategory>({
    name: '',
    slug: '',
    order_index: categories.length + 1,
  })
  const [isSaving, setIsSaving] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null)

  const isEditing = Boolean(form.id)

  const resetForm = () => {
    setForm({
      name: '',
      slug: '',
      order_index: categories.length + 1,
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setFeedback(null)

    const res = await saveCategory(form)
    setIsSaving(false)

    if (res.success) {
      setFeedback({
        type: 'success',
        text: isEditing
          ? '✓ Categoría actualizada.'
          : '✓ Categoría creada con éxito.',
      })
      resetForm()
      await onRefresh()
    } else {
      setFeedback({
        type: 'error',
        text: res.error || 'No se pudo guardar la categoría.',
      })
    }
  }

  return (
    <div>
      <div className={styles.pageHeader}>
        <div className={styles.pageTitleWrap}>
          <h1 className={styles.pageTitle}>Categorías</h1>
          <p className={styles.pageSubtitle}>
            Organizá las categorías con las que se filtran tus proyectos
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

      <form onSubmit={handleSubmit} className={styles.cardSection}>
        <h2 className={styles.cardSectionTitle}>
          {isEditing ? `Editando categoría: ${form.name}` : '+ Nueva categoría'}
        </h2>

        <div className={styles.grid3} style={{ marginBottom: '1rem' }}>
          <div className={styles.field}>
            <label className={styles.label}>Nombre visible *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => {
                const val = e.target.value
                setForm((prev) => ({
                  ...prev,
                  name: val,
                  slug: prev.id ? prev.slug : toSlug(val),
                }))
              }}
              placeholder="ej: Diseño UI/UX"
              required
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Slug interno *</label>
            <input
              type="text"
              value={form.slug}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, slug: toSlug(e.target.value) }))
              }
              placeholder="ej: diseno"
              required
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Orden</label>
            <input
              type="number"
              value={form.order_index}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  order_index: Number(e.target.value),
                }))
              }
              className={styles.input}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
          {isEditing && (
            <button
              type="button"
              onClick={resetForm}
              className={styles.secondaryPillBtn}
              disabled={isSaving}
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            className={styles.primaryPillBtn}
            disabled={isSaving}
          >
            {isSaving
              ? 'Guardando...'
              : isEditing
              ? 'Guardar cambios'
              : '+ Crear categoría'}
          </button>
        </div>
      </form>

      <div className={styles.listPanel}>
        {categories.map((c) => (
          <div key={c.id ?? c.slug} className={styles.rowCard}>
            <div className={styles.techThumbBox}>
              <span className={styles.thumbFallback}>#{c.order_index}</span>
            </div>

            <div className={styles.rowMain}>
              <h3 className={styles.rowTitle}>{c.name}</h3>
              <div className={styles.pillsRow}>
                <span className={styles.tagPill}>slug: {c.slug}</span>
                <span className={`${styles.tagPill} ${styles.tagPillMuted}`}>
                  {c.usage_count || 0} proyecto(s)
                </span>
              </div>
            </div>

            <div className={styles.rowActions}>
              <button
                type="button"
                onClick={() => {
                  setForm(c)
                  setFeedback(null)
                }}
                className={styles.iconBtn}
                title="Editar categoría"
                aria-label={`Editar ${c.name}`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => setDeleteTarget(c)}
                className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                title="Eliminar categoría"
                aria-label={`Eliminar ${c.name}`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6M14 11v6" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>

      {deleteTarget && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <h3 className={styles.modalTitle}>¿Eliminar &quot;{deleteTarget.name}&quot;?</h3>
            <p className={styles.modalText}>
              Se eliminará esta categoría del listado de filtros.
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
                  const res = await deleteCategory(id)
                  if (res.success) {
                    setFeedback({ type: 'success', text: '✓ Categoría eliminada.' })
                    await onRefresh()
                  } else {
                    setFeedback({ type: 'error', text: res.error || 'No se pudo eliminar.' })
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

