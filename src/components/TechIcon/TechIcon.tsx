'use client'

import Image from 'next/image'
import styles from './TechIcon.module.css'
import { techIcons } from '@/lib/techIcons'
import { useTechCatalog } from './TechCatalogContext'

interface TechIconProps {
  name: string
  size?: 'small' | 'medium' | 'large'
}

export default function TechIcon({ name, size = 'medium' }: TechIconProps) {
  const catalog = useTechCatalog()
  const entry = catalog[name]
  const iconSrc = entry !== undefined ? entry.icon_url : techIcons[name]
  const badgeLabel = entry?.short_name || name

  return (
    <div className={`${styles.wrapper} ${styles[size]}`}>
      {iconSrc ? (
        <Image
          src={iconSrc}
          alt={name}
          width={23}
          height={18}
          className={styles.icon}
        />
      ) : (
        <span className="pixel-badge">{badgeLabel}</span>
      )}
      <span className={styles.tooltip}>{name}</span>
    </div>
  )
}
