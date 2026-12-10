import { supabase } from '@/lib/supabase'
import { getPublicCategories } from '@/lib/catalog'
import ProjectsClient from './ProjectsClient'
import Link from 'next/link'
import Image from 'next/image'
import styles from './ProjectsClient.module.css'

export type Project = {
  id: number
  title: string
  short_description: string
  tech_stack: string[]
  github_url: string | null
  live_url: string | null
  image_url: string | null
  category: string
  slug: string
}

async function getAllProjects(): Promise<Project[]> {
  const { data } = await supabase
    .from('projects')
    .select('id, title, short_description, tech_stack, github_url, live_url, image_url, category, slug')
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  return data ?? []
}

export default async function ProjectsPage() {
  const [projects, categories] = await Promise.all([
    getAllProjects(),
    getPublicCategories(),
  ])

  return (
    <main className={styles.main}>
      <div className="container">
        <div>
          <Link href="/" className={styles.back}>
            &lt; Volver al inicio
          </Link>
        </div>

        <header className={styles.headerRow}>
          <Image
            src="/images/destello_rosa.svg"
            alt=""
            width={26}
            height={26}
            className={styles.headerSparkle}
            aria-hidden="true"
          />
          <h2 className={`title-neon ${styles.pageTitle}`}>[ TODOS LOS PROYECTOS ]</h2>
          <Image
            src="/images/destello_rosa.svg"
            alt=""
            width={26}
            height={26}
            className={styles.headerSparkle}
            aria-hidden="true"
          />
        </header>

        <ProjectsClient projects={projects} categories={categories} />
      </div>
    </main>
  )
}
