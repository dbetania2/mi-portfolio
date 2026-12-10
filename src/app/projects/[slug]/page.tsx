import { supabase } from '@/lib/supabase'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { checkAdminAuth } from '@/app/admin/actions'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import ProjectGallery from '@/components/ProjectGallery/ProjectGallery'
import TechIcon from '@/components/TechIcon/TechIcon'
import RichContent from '@/components/RichContent/RichContent'
import styles from './ProjectDetail.module.css'

async function getProject(slug: string, isAdmin: boolean) {
  const client = isAdmin ? supabaseAdmin : supabase
  const { data } = await client
    .from('projects')
    .select('*')
    .eq('slug', slug)
    .single()
  return data
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const isAdmin = await checkAdminAuth()
  const project = await getProject(slug, isAdmin)

  if (!project) notFound()

  if (project.is_published === false && !isAdmin) {
    notFound()
  }

  const briefText = (project.short_description || '').trim()
  const extendedContent = (project.description || '').trim()

  const galleryImages: string[] =
    Array.isArray(project.images) && project.images.length > 0
      ? project.images
      : Array.isArray(project.gallery) && project.gallery.length > 0
      ? project.gallery
      : project.image_url
      ? [project.image_url]
      : []

  const hasBothActions = Boolean(project.live_url && project.github_url)

  return (
    <main className={styles.main}>
      <div className="container">
        <Link href="/projects" className={styles.back}>
          &lt; Volver a proyectos
        </Link>

        {/* ── ENCABEZADO MÓVIL: Título y categoría al inicio en pantallas chicas ── */}
        <div className={styles.mobileHeaderBlock}>
          <h1 className={styles.title}>{project.title}</h1>
          <div className={styles.metaRow}>
            <span className={styles.categoryBadge}>
              [ {project.category?.toUpperCase() || 'PROYECTO'} ]
            </span>
            {project.role && (
              <span className={styles.metaBadge}>{project.role}</span>
            )}
          </div>
        </div>

        {/* ── BLOQUE SUPERIOR (2 COLUMNAS EN DESKTOP: 7 IMAGEN + 5 RESUMEN BREVE) ── */}
        <div className={styles.gridContainer}>
          {/* 1. COLUMNA IZQUIERDA (GALERÍA VISUAL) */}
          <div className={styles.leftColumn}>
            <ProjectGallery images={galleryImages} title={project.title} />
          </div>

          {/* 2. COLUMNA DERECHA (RESUMEN BREVE, STACK Y ACCIONES) */}
          <div className={styles.rightColumn}>
            <div className={styles.desktopHeaderBlock}>
              <h1 className={styles.title}>{project.title}</h1>
              <div className={styles.metaRow}>
                <span className={styles.categoryBadge}>
                  [ {project.category?.toUpperCase() || 'PROYECTO'} ]
                </span>
                {project.role && (
                  <span className={styles.metaBadge}>{project.role}</span>
                )}
              </div>
            </div>

            {briefText && (
              <article className={styles.descriptionBox}>
                <h2 className={styles.sectionHeading}>&gt; Resumen</h2>
                <p className={styles.paragraph}>{briefText}</p>
              </article>
            )}

            <section className={styles.techAndActionsBox}>
              <h3 className={styles.sectionHeading}>&gt; Tecnologías</h3>
              <div className={styles.techGrid}>
                {project.tech_stack?.map((t: string) => (
                  <TechIcon key={t} name={t} size="medium" />
                ))}
              </div>

              {(project.live_url || project.github_url) && (
                <div
                  className={`${styles.actionsRow} ${
                    !hasBothActions ? styles.singleAction : ''
                  }`}
                >
                  {project.live_url && (
                    <a
                      href={project.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.btnPrimary}
                    >
                      VISITAR SITIO
                    </a>
                  )}
                  {project.github_url && (
                    <a
                      href={project.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.btnSecondary}
                    >
                      GITHUB
                    </a>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* ── BLOQUE INFERIOR A ANCHO COMPLETO: DESCRIPCIÓN EXTENDIDA (TABLAS, SECCIONES, SCROLL) ── */}
        {extendedContent && (
          <article className={styles.extendedBox}>
            <h2 className={styles.sectionHeading}>&gt; Descripción extendida</h2>
            <RichContent content={extendedContent} />
          </article>
        )}
      </div>
    </main>
  )
}
