import { supabase } from '@/lib/supabase'
import styles from './Skills.module.css'
import { TECH_CATEGORIES } from '@/lib/techIcons'
import { getPublicTechCatalogMap } from '@/lib/catalog'
import TechIcon from '@/components/TechIcon/TechIcon'

export default async function Skills() {
  const [{ data: projects }, techMap] = await Promise.all([
    supabase
      .from('projects')
      .select('tech_stack')
      .eq('is_published', true),
    getPublicTechCatalogMap(),
  ])

  const counts: Record<string, number> = {}
  projects?.forEach((p) => {
    if (Array.isArray(p.tech_stack)) {
      p.tech_stack.forEach((t: string) => {
        counts[t] = (counts[t] || 0) + 1
      })
    }
  })

  const skills = Object.entries(counts).sort((a, b) => b[1] - a[1])

  const grouped = TECH_CATEGORIES.reduce((acc, cat) => {
    acc[cat] = skills.filter(
      ([name]) => (techMap[name]?.category || 'Tools') === cat
    )
    return acc
  }, {} as Record<string, [string, number][]>)

  return (
    <section id="skills" className={styles.section}>
      <div className="container">
        <h2 className="title-neon">[ STACK ]</h2>
        <p style={{ color: 'var(--accent)', marginBottom: '2rem' }}>
          Puntuación basada en proyectos realizados.
        </p>
        <div className={styles.grid}>
          {TECH_CATEGORIES.map(
            (cat) =>
              grouped[cat].length > 0 && (
                <div key={cat} className={`pixel-border ${styles.card}`}>
                  <h3 className={styles.cardTitle}>{cat}</h3>
                  {grouped[cat].map(([name, count]) => {
                    const displayLabel = techMap[name]?.short_name || name
                    return (
                      <div key={name} className={styles.row}>
                        <TechIcon name={name} size="large" />
                        <span className={styles.name} title={name}>
                          {displayLabel}
                        </span>
                        <span className={styles.dots} />
                        <span className={styles.count}>x{count}</span>
                      </div>
                    )
                  })}
                </div>
              )
          )}
        </div>
      </div>
    </section>
  )
}
