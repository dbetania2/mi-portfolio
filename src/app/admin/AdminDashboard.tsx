'use client'

import { useState, useMemo } from 'react'
import Image from 'next/image'
import styles from './AdminPanel.module.css'
import type { EditableProject } from './actions'
import type { AdminCategory } from './catalogActions'

interface AdminDashboardProps {
  projects: EditableProject[]
  categories: AdminCategory[]
  onCreateProject: () => void
  onEditProject: (project: EditableProject) => void
  onDuplicateProject: (id: number) => Promise<void>
  onDeleteProject: (id: number) => Promise<void>
  onTogglePublish: (id: number, currentStatus: boolean) => Promise<void>
  isProcessing: boolean
}

const ITEMS_PER_PAGE = 5

export default function AdminDashboard({
  projects,
  categories,
  onCreateProject,
  onEditProject,
  onDuplicateProject,
  onDeleteProject,
  onTogglePublish,
  isProcessing,
}: AdminDashboardProps) {
  const [search, setSearch] = useState('')
  const [visibility, setVisibility] = useState<'all' | 'published' | 'draft'>('all')
  const [page, setPage] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState<EditableProject | null>(null)

  const categoryNameMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const c of categories) {
      map[c.slug.toLowerCase()] = c.name
    }
    return map
  }, [categories])

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const q = search.trim().toLowerCase()
      const matchQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)

      const matchVis =
        visibility === 'all' ||
        (visibility === 'published' && p.is_published) ||
        (visibility === 'draft' && !p.is_published)

      return matchQuery && matchVis
    })
  }, [projects, search, visibility])

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  )

  return (
    <div>
      {/* Encabezado de sección */}
      <div className={styles.pageHeader}>
        <div className={styles.pageTitleWrap}>
          <h1 className={styles.pageTitle}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 6a2 2 0 0 1 2-2h4.5l2 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z"
                fill="#FFD58A"
                stroke="#35152D"
                strokeWidth="1.8"
              />
            </svg>
            Proyectos
          </h1>
          <p className={styles.pageSubtitle}>
            Gestioná tus proyectos y mantené tu portfolio actualizado
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateProject}
          className={styles.primaryPillBtn}
          disabled={isProcessing}
        >
          <span>+</span> Agregar proyecto
        </button>
      </div>

      {/* Barra minimalista de búsqueda y filtro */}
      <div className={styles.toolbarRow}>
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          placeholder="Buscar proyecto..."
          className={styles.searchInput}
        />

        <div className={styles.filterPills}>
          <button
            type="button"
            onClick={() => { setVisibility('all'); setPage(1) }}
            className={`${styles.filterPill} ${visibility === 'all' ? styles.filterPillActive : ''}`}
          >
            Todos ({projects.length})
          </button>
          <button
            type="button"
            onClick={() => { setVisibility('published'); setPage(1) }}
            className={`${styles.filterPill} ${visibility === 'published' ? styles.filterPillActive : ''}`}
          >
            Publicados ({projects.filter((p) => p.is_published).length})
          </button>
          <button
            type="button"
            onClick={() => { setVisibility('draft'); setPage(1) }}
            className={`${styles.filterPill} ${visibility === 'draft' ? styles.filterPillActive : ''}`}
          >
            Borradores ({projects.filter((p) => !p.is_published).length})
          </button>
        </div>
      </div>

      {/* Listado de tarjetas horizontales */}
      <div className={styles.listPanel}>
        {paginated.length === 0 ? (
          <div className={styles.emptyState}>
            No se encontraron proyectos con ese filtro.
          </div>
        ) : (
          paginated.map((p) => {
            const catLabel =
              categoryNameMap[(p.category || '').toLowerCase()] || p.category
            return (
              <article key={p.id ?? p.slug} className={styles.rowCard}>
                {/* Miniatura */}
                <div className={styles.thumbBox}>
                  {p.image_url ? (
                    <Image
                      src={p.image_url}
                      alt={p.title}
                      fill
                      sizes="96px"
                      className={styles.thumbImg}
                    />
                  ) : (
                    <span className={styles.thumbFallback}>&lt;/&gt;</span>
                  )}
                </div>

                {/* Información central */}
                <div className={styles.rowMain}>
                  <div className={styles.rowTitleLine}>
                    <h2 className={styles.rowTitle}>{p.title}</h2>
                    {p.featured && (
                      <span className={`${styles.tagPill} ${styles.tagPillAccent}`}>
                        ★ Home
                      </span>
                    )}
                  </div>

                  <p className={styles.rowDesc}>
                    {p.short_description || `/${p.slug}`}
                  </p>

                  <div className={styles.pillsRow}>
                    {catLabel && <span className={styles.tagPill}>{catLabel}</span>}
                    {p.tech_stack.slice(0, 4).map((t) => (
                      <span key={t} className={styles.tagPill}>
                        {t}
                      </span>
                    ))}
                    {p.tech_stack.length > 4 && (
                      <span className={`${styles.tagPill} ${styles.tagPillMuted}`}>
                        +{p.tech_stack.length - 4}
                      </span>
                    )}
                  </div>
                </div>

                {/* Estado Publicado / Borrador (toggle en 1 clic) */}
                <button
                  type="button"
                  onClick={() => p.id && onTogglePublish(p.id, p.is_published)}
                  disabled={isProcessing}
                  className={`${styles.statusPill} ${
                    p.is_published ? styles.statusPublished : styles.statusDraft
                  }`}
                  title="Clic para cambiar entre Publicado y Borrador"
                >
                  <span
                    className={
                      p.is_published ? styles.statusDotPub : styles.statusDotDraft
                    }
                  />
                  {p.is_published ? 'Publicado' : 'Borrador'}
                </button>

                {/* Acciones */}
                <div className={styles.rowActions}>
                  <button
                    type="button"
                    onClick={() => onEditProject(p)}
                    className={styles.iconBtn}
                    title="Editar proyecto"
                    aria-label={`Editar ${p.title}`}
                    disabled={isProcessing}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={() => p.id && onDuplicateProject(p.id)}
                    className={styles.iconBtn}
                    title="Duplicar como borrador"
                    aria-label={`Duplicar ${p.title}`}
                    disabled={isProcessing}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                    title="Eliminar proyecto"
                    aria-label={`Eliminar ${p.title}`}
                    disabled={isProcessing}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6M14 11v6" />
                    </svg>
                  </button>
                </div>
              </article>
            )
          })
        )}
      </div>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className={styles.pagination}>
          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => setPage((curr) => Math.max(1, curr - 1))}
            disabled={safePage === 1}
            aria-label="Página anterior"
          >
            &lt;
          </button>
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setPage(num)}
              className={`${styles.pageBtn} ${
                num === safePage ? styles.pageBtnActive : ''
              }`}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => setPage((curr) => Math.min(totalPages, curr + 1))}
            disabled={safePage === totalPages}
            aria-label="Página siguiente"
          >
            &gt;
          </button>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {deleteTarget && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <h3 className={styles.modalTitle}>¿Eliminar proyecto?</h3>
            <p className={styles.modalText}>
              Vas a eliminar permanentemente{' '}
              <strong>&quot;{deleteTarget.title}&quot;</strong>. Esta acción no se puede
              deshacer.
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
                  if (id) await onDeleteProject(id)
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
