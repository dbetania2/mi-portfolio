'use client'

import { useState } from 'react'
import styles from './ProjectsClient.module.css'
import ProjectCard from '@/components/ProjectCard/ProjectCard'
import type { Project } from './page'
import { CategoryItem, DEFAULT_CATEGORIES } from '@/lib/catalog'

export default function ProjectsClient({
  projects,
  categories = DEFAULT_CATEGORIES,
}: {
  projects: Project[]
  categories?: CategoryItem[]
}) {
  const [active, setActive] = useState('todos')

  const filters = [
    { label: 'Todos', value: 'todos' },
    ...categories.map((c) => ({ label: c.name, value: c.slug })),
  ]

  const filtered =
    active === 'todos'
      ? projects
      : projects.filter((p) => {
          const cat = (p.category || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
          const target = active
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
          return cat === target || cat.includes(target)
        })

  return (
    <>
      <div className={styles.filters}>
        {filters.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setActive(f.value)}
            className={`pixel-btn ${
              active === f.value ? styles.filterActive : ''
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className={styles.grid}>
        {filtered.map((p) => (
          <ProjectCard key={p.id} project={p} isFeatured={false} />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className={styles.empty}>
          No hay proyectos en esta categoría todavía.
        </p>
      )}
    </>
  )
}
