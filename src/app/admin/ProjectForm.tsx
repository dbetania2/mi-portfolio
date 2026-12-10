'use client'

import { useState } from 'react'
import styles from './AdminPanel.module.css'
import ProjectMediaSection from './ProjectMediaSection'
import RichDescriptionEditor from './RichDescriptionEditor'
import type { EditableProject } from './actions'
import type { AdminCategory, AdminTechnology } from './catalogActions'

interface ProjectFormProps {
  initialProject: EditableProject
  categories: AdminCategory[]
  technologies: AdminTechnology[]
  onCancel: () => void
  onSave: (project: EditableProject) => Promise<void>
  isSaving: boolean
  saveStatus: { type: 'success' | 'error'; text: string } | null
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export default function ProjectForm({
  initialProject,
  categories,
  technologies,
  onCancel,
  onSave,
  isSaving,
  saveStatus,
}: ProjectFormProps) {
  const [form, setForm] = useState<EditableProject>(initialProject)
  const [newTagInput, setNewTagInput] = useState('')
  const [uploadError, setUploadError] = useState<string | null>(null)

  const isNew = !initialProject.id

  const handleTitleChange = (val: string) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: isNew ? slugify(val) : prev.slug,
    }))
  }

  const handleAddTag = (techName?: string) => {
    const raw = techName !== undefined ? techName : newTagInput
    const trimmed = raw.trim()
    if (!trimmed) return

    const existing = technologies.find(
      (t) => t.name.toLowerCase() === trimmed.toLowerCase()
    )
    const canonical = existing ? existing.name : trimmed

    if (form.tech_stack.includes(canonical)) {
      if (techName === undefined) setNewTagInput('')
      return
    }
    setForm((prev) => ({
      ...prev,
      tech_stack: [...prev.tech_stack, canonical],
    }))
    if (techName === undefined) setNewTagInput('')
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setForm((prev) => ({
      ...prev,
      tech_stack: prev.tech_stack.filter((t) => t !== tagToRemove),
    }))
  }

  const handleSubmit = async (publishStatus: boolean) => {
    await onSave({
      ...form,
      is_published: publishStatus,
    })
  }

  const techIconByName = new Map(
    technologies.map((t) => [t.name, Boolean(t.icon_url)])
  )

  return (
    <div>
      <div className={styles.pageHeader}>
        <div className={styles.pageTitleWrap}>
          <h1 className={styles.pageTitle}>
            {isNew ? 'Nuevo proyecto' : `Editando: ${form.title || 'Proyecto'}`}
          </h1>
          <p className={styles.pageSubtitle}>
            Completá los datos y elegí si querés guardarlo como borrador o publicarlo
          </p>
        </div>

        <button type="button" onClick={onCancel} className={styles.secondaryPillBtn}>
          &lt; Volver a Proyectos
        </button>
      </div>

      {uploadError && <div className={styles.alertError}>{uploadError}</div>}
      {saveStatus && (
        <div className={saveStatus.type === 'success' ? styles.alertSuccess : styles.alertError}>
          {saveStatus.text}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleSubmit(form.is_published)
        }}
      >
        {/* 1. INFORMACIÓN GENERAL */}
        <section className={styles.cardSection}>
          <h2 className={styles.cardSectionTitle}>1. Información general</h2>

          <div className={styles.grid2} style={{ marginBottom: '1rem' }}>
            <div className={styles.field}>
              <label className={styles.label}>Nombre del proyecto *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                required
                placeholder="ej: TicketReader"
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Slug (URL única) *</label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                required
                placeholder="ej: ticket-reader"
                className={styles.input}
              />
            </div>
          </div>

          <div className={styles.grid3} style={{ marginBottom: '1rem' }}>
            <div className={styles.field}>
              <label className={styles.label}>Categoría *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={styles.select}
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
                {!categories.some((c) => c.slug.toLowerCase() === form.category.toLowerCase()) &&
                  form.category && <option value={form.category}>{form.category}</option>}
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Rol desempeñado</label>
              <input
                type="text"
                value={form.role || ''}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="ej: Full Stack Developer"
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Fecha de realización</label>
              <input
                type="date"
                value={form.completed_at || ''}
                onChange={(e) => setForm({ ...form, completed_at: e.target.value || null })}
                className={styles.input}
              />
            </div>
          </div>

          <div className={styles.field} style={{ marginBottom: '1rem' }}>
            <label className={styles.label}>
              Descripción breve (se ve junto a la imagen del proyecto y en tarjetas)
            </label>
            <textarea
              value={form.short_description}
              onChange={(e) => setForm({ ...form, short_description: e.target.value })}
              rows={3}
              placeholder="Resumen claro y conciso del proyecto..."
              className={styles.textarea}
            />
          </div>

          <RichDescriptionEditor
            value={form.description}
            onChange={(nextVal) => setForm({ ...form, description: nextVal })}
          />

          {/* Stack tecnológico del proyecto */}
          <div className={styles.field}>
            <label className={styles.label}>Herramientas / Stack del proyecto</label>

            <div className={styles.pillsRow} style={{ marginBottom: '0.65rem' }}>
              {form.tech_stack.length === 0 && (
                <span style={{ color: '#8c4a6b', fontSize: '0.98rem' }}>
                  Todavía no seleccionaste herramientas.
                </span>
              )}
              {form.tech_stack.map((t) => {
                const hasIcon = techIconByName.get(t)
                return (
                  <span key={t} className={styles.tagPill}>
                    <span style={{ color: hasIcon ? '#16a34a' : '#8c4a6b' }}>
                      {hasIcon ? '●' : '○'}
                    </span>
                    {t}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#c72d70',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        marginLeft: '2px',
                      }}
                      aria-label={`Quitar ${t}`}
                    >
                      ×
                    </button>
                  </span>
                )
              })}
            </div>

            <div className={styles.grid2}>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) handleAddTag(e.target.value)
                }}
                className={styles.select}
              >
                <option value="">+ Seleccionar del Stack...</option>
                {technologies.map((t) => (
                  <option
                    key={t.id ?? t.name}
                    value={t.name}
                    disabled={form.tech_stack.includes(t.name)}
                  >
                    {t.name} ({t.category}) {form.tech_stack.includes(t.name) ? '✓' : ''}
                  </option>
                ))}
              </select>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddTag()
                    }
                  }}
                  placeholder="O escribir nueva herramienta..."
                  className={styles.input}
                />
                <button
                  type="button"
                  onClick={() => handleAddTag()}
                  className={styles.secondaryPillBtn}
                >
                  + Añadir
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. IMÁGENES Y ENLACES */}
        <ProjectMediaSection form={form} setForm={setForm} onError={setUploadError} />

        {/* 3. PUBLICACIÓN Y ORDEN */}
        <section className={styles.cardSection}>
          <h2 className={styles.cardSectionTitle}>3. Publicación y prioridad</h2>

          <div className={styles.grid3}>
            <div className={styles.field}>
              <label className={styles.label}>Estado</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as EditableProject['status'] })
                }
                className={styles.select}
              >
                <option value="finalizado">Finalizado</option>
                <option value="en_desarrollo">En desarrollo</option>
                <option value="archivado">Archivado</option>
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Orden de aparición</label>
              <input
                type="number"
                value={form.order_index}
                onChange={(e) => setForm({ ...form, order_index: Number(e.target.value) })}
                className={styles.input}
              />
            </div>

            <div className={styles.field} style={{ justifyContent: 'flex-end' }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  cursor: 'pointer',
                  paddingBottom: '0.55rem',
                }}
              >
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  style={{ width: '18px', height: '18px', accentColor: '#ec5a9b' }}
                />
                <span style={{ fontSize: '1.05rem', color: '#35152d' }}>
                  ★ Destacar en Home
                </span>
              </label>
            </div>
          </div>
        </section>

        {/* Acciones finales */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginTop: '1rem',
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            className={styles.secondaryPillBtn}
            disabled={isSaving}
          >
            Cancelar
          </button>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              className={styles.secondaryPillBtn}
              disabled={isSaving}
            >
              {isSaving ? 'Guardando...' : 'Guardar borrador'}
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className={styles.primaryPillBtn}
              disabled={isSaving}
            >
              {isSaving ? 'Guardando...' : 'Guardar y publicar'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
