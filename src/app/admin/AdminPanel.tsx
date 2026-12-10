'use client'

import { useState } from 'react'
import Link from 'next/link'
import shellStyles from './AdminShell.module.css'
import styles from './AdminPanel.module.css'
import AdminDashboard from './AdminDashboard'
import ProjectForm from './ProjectForm'
import TechManager from './TechManager'
import CategoryManager from './CategoryManager'
import {
  EditableProject,
  getAdminProjects,
  loginAdmin,
  logoutAdmin,
  saveProject,
  deleteProject,
  duplicateProject,
  togglePublishProject,
} from './actions'
import {
  AdminCategory,
  AdminTechnology,
  getAdminCategories,
  getAdminTechnologies,
} from './catalogActions'

interface AdminPanelProps {
  initialAuth: boolean
  initialProjects: EditableProject[]
  initialTechnologies: AdminTechnology[]
  initialCategories: AdminCategory[]
}

type AdminSection = 'projects' | 'project_form' | 'stack' | 'categories'

export default function AdminPanel({
  initialAuth,
  initialProjects,
  initialTechnologies,
  initialCategories,
}: AdminPanelProps) {
  const [isAuth, setIsAuth] = useState(initialAuth)
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [isLoggingIn, setIsLoggingIn] = useState(false)

  const [projects, setProjects] = useState<EditableProject[]>(initialProjects)
  const [technologies, setTechnologies] =
    useState<AdminTechnology[]>(initialTechnologies)
  const [categories, setCategories] =
    useState<AdminCategory[]>(initialCategories)

  const [section, setSection] = useState<AdminSection>('projects')
  const [activeProject, setActiveProject] = useState<EditableProject | null>(
    null
  )
  const [isProcessing, setIsProcessing] = useState(false)
  const [saveStatus, setSaveStatus] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const refreshAllData = async () => {
    const [freshProjects, freshTechs, freshCats] = await Promise.all([
      getAdminProjects(),
      getAdminTechnologies(),
      getAdminCategories(),
    ])
    setProjects(freshProjects)
    setTechnologies(freshTechs)
    setCategories(freshCats)
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoggingIn(true)
    setLoginError('')

    const res = await loginAdmin(password)
    setIsLoggingIn(false)

    if (res.success) {
      setIsAuth(true)
      window.location.reload()
    } else {
      setLoginError(res.error || 'Contraseña incorrecta.')
    }
  }

  const handleLogout = async () => {
    setIsProcessing(true)
    await logoutAdmin()
    setIsAuth(false)
    setIsProcessing(false)
  }

  const handleCreateProject = () => {
    const defaultCategory = categories[0]?.slug || 'desarrollo'
    setActiveProject({
      title: '',
      slug: '',
      category: defaultCategory,
      role: '',
      completed_at: null,
      short_description: '',
      description: '',
      tech_stack: [],
      image_url: '',
      images: [],
      github_url: '',
      live_url: '',
      status: 'finalizado',
      is_published: true,
      featured: false,
      order_index: projects.length + 1,
    })
    setSaveStatus(null)
    setSection('project_form')
  }

  const handleEditProject = (project: EditableProject) => {
    setActiveProject(project)
    setSaveStatus(null)
    setSection('project_form')
  }

  const handleSaveProject = async (toSave: EditableProject) => {
    setIsProcessing(true)
    setSaveStatus(null)

    const res = await saveProject(toSave)
    if (res.success) {
      await refreshAllData()
      setIsProcessing(false)
      setSaveStatus({
        type: 'success',
        text: '✓ Proyecto guardado y sincronizado con el portfolio.',
      })
      setTimeout(() => {
        setSection('projects')
        setSaveStatus(null)
      }, 700)
    } else {
      setIsProcessing(false)
      setSaveStatus({
        type: 'error',
        text: res.error || 'No se pudo guardar el proyecto.',
      })
    }
  }

  const handleDeleteProject = async (id: number) => {
    setIsProcessing(true)
    const res = await deleteProject(id)
    if (res.success) {
      await refreshAllData()
    } else {
      alert(res.error || 'Error al eliminar')
    }
    setIsProcessing(false)
  }

  const handleDuplicateProject = async (id: number) => {
    setIsProcessing(true)
    const res = await duplicateProject(id)
    if (res.success && res.project) {
      await refreshAllData()
      setActiveProject(res.project)
      setSection('project_form')
    } else {
      alert(res.error || 'Error al duplicar')
    }
    setIsProcessing(false)
  }

  const handleTogglePublish = async (id: number, currentStatus: boolean) => {
    const nextStatus = !currentStatus
    setIsProcessing(true)
    const res = await togglePublishProject(id, nextStatus)
    if (res.success) {
      setProjects((prev) =>
        prev.map((p) => (p.id === id ? { ...p, is_published: nextStatus } : p))
      )
    }
    setIsProcessing(false)
  }

  if (!isAuth) {
    return (
      <main className={shellStyles.loginScreen} data-admin-root="true">
        <div className={shellStyles.loginCard}>
          <span className={shellStyles.loginLogo}>DG</span>
          <h1 className={shellStyles.loginTitle}>Panel Admin</h1>
          <p className={shellStyles.loginSubtitle}>
            Ingresá tu contraseña para gestionar el portfolio
          </p>

          <form onSubmit={handleLogin} className={shellStyles.loginForm}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña..."
              className={styles.input}
              autoFocus
              required
            />
            <button
              type="submit"
              className={styles.primaryPillBtn}
              disabled={isLoggingIn}
            >
              {isLoggingIn ? 'Verificando...' : 'Ingresar'}
            </button>
          </form>

          {loginError && (
            <div className={styles.alertError} style={{ marginTop: '1rem', marginBottom: 0 }}>
              {loginError}
            </div>
          )}

          <div style={{ marginTop: '1.25rem' }}>
            <Link href="/" className={shellStyles.topLink}>
              &lt; Volver al portfolio
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const latestDate = (() => {
    const dates = projects
      .map((p) => p.created_at)
      .filter(Boolean)
      .map((d) => new Date(d!).getTime())
      .filter((n) => !Number.isNaN(n))
    if (dates.length === 0) return 'Sin registros'
    return new Date(Math.max(...dates)).toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  })()

  return (
    <div className={shellStyles.shell} data-admin-root="true">
      <div className={shellStyles.brandCorner}>
        <span className={shellStyles.brandText}>DG</span>
        <span className={shellStyles.brandTag}>Admin</span>
      </div>

      <header className={shellStyles.topBar}>
        <div className={shellStyles.topInfoPill}>
          <span>Última actualización: {latestDate}</span>
          <span className={shellStyles.topDivider} />
          <Link href="/" target="_blank" className={shellStyles.topLink}>
            Ver sitio ↗
          </Link>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className={shellStyles.logoutBtn}
          disabled={isProcessing}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Cerrar sesión
        </button>
      </header>

      <aside className={shellStyles.sidebar}>
        <nav className={shellStyles.navMenu} aria-label="Secciones del panel">
          <button
            type="button"
            onClick={() => setSection('projects')}
            className={`${shellStyles.navItem} ${
              section === 'projects' || section === 'project_form'
                ? shellStyles.navItemActive
                : ''
            }`}
          >
            <span className={shellStyles.navIcon}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6a2 2 0 0 1 2-2h4.5l2 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z" />
              </svg>
            </span>
            Proyectos
          </button>

          <button
            type="button"
            onClick={() => setSection('stack')}
            className={`${shellStyles.navItem} ${
              section === 'stack' ? shellStyles.navItemActive : ''
            }`}
          >
            <span className={shellStyles.navIcon} style={{ fontWeight: 'bold' }}>
              &lt;/&gt;
            </span>
            Stack Tecnológico
          </button>

          <button
            type="button"
            onClick={() => setSection('categories')}
            className={`${shellStyles.navItem} ${
              section === 'categories' ? shellStyles.navItemActive : ''
            }`}
          >
            <span className={shellStyles.navIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                <circle cx="7" cy="7" r="1.5" />
              </svg>
            </span>
            Categorías
          </button>
        </nav>
      </aside>

      <main className={shellStyles.workspace}>
        {section === 'projects' && (
          <AdminDashboard
            projects={projects}
            categories={categories}
            onCreateProject={handleCreateProject}
            onEditProject={handleEditProject}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onTogglePublish={handleTogglePublish}
            isProcessing={isProcessing}
          />
        )}

        {section === 'project_form' && activeProject && (
          <ProjectForm
            initialProject={activeProject}
            categories={categories}
            technologies={technologies}
            onCancel={() => setSection('projects')}
            onSave={handleSaveProject}
            isSaving={isProcessing}
            saveStatus={saveStatus}
          />
        )}

        {section === 'stack' && (
          <TechManager technologies={technologies} onRefresh={refreshAllData} />
        )}

        {section === 'categories' && (
          <CategoryManager categories={categories} onRefresh={refreshAllData} />
        )}
      </main>
    </div>
  )
}
