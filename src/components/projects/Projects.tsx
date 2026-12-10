import { supabase } from '@/lib/supabase'
import styles from './Projects.module.css'
import Link from 'next/link'
import Image from 'next/image'
import ProjectsCarousel from '../ProjectsCarousel/ProjectsCarousel'

async function getFeaturedProjects() {
  const { data } = await supabase
    .from('projects')
    .select('id, title, short_description, tech_stack, github_url, live_url, image_url, category, slug')
    .eq('featured', true)
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  return data ?? []
}

export default async function Projects() {
  const projects = await getFeaturedProjects()

  return (
    <section id="proyectos" className={styles.section}>
      <div className="container">
        <header className={styles.header}>
          <Image
            src="/images/destello_rosa.svg"
            alt=""
            width={28}
            height={28}
            className={styles.headerSparkle}
            aria-hidden="true"
          />
          <h2 className={`title-neon ${styles.sectionTitle}`}>[ PROYECTOS DESTACADOS ]</h2>
          <Image
            src="/images/destello_rosa.svg"
            alt=""
            width={28}
            height={28}
            className={styles.headerSparkle}
            aria-hidden="true"
          />
        </header>

        <ProjectsCarousel projects={projects} />

        <div className={styles.verMasGroup}>
          <Link href="/projects" className="pixel-btn">
            VER TODOS LOS PROYECTOS
          </Link>
        </div>
      </div>
    </section>
  )
}
