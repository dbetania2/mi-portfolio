import Image from 'next/image'
import styles from './PageDecorations.module.css'

export default function PageDecorations() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      {/* Esquinas pixeladas suaves (visibles en modo día como en el diseño) */}
      <div className={styles.cornerTopLeft} />
      <div className={styles.cornerBottomRight} />

      {/* Destellos lado izquierdo (visibles desde el Hero y al scrollear) */}
      <Image
        src="/images/destello_rosa.svg"
        alt=""
        width={30}
        height={30}
        className={`${styles.sparkle} ${styles.sLeftTop}`}
      />
      <Image
        src="/images/destellos_suaves.svg"
        alt=""
        width={34}
        height={34}
        className={`${styles.sparkle} ${styles.sLeftUpperMid}`}
      />
      <Image
        src="/images/destello_rosa.svg"
        alt=""
        width={28}
        height={28}
        className={`${styles.sparkle} ${styles.sparkleWarm} ${styles.sLeftLowerMid}`}
      />
      <Image
        src="/images/destello_rosa.svg"
        alt=""
        width={24}
        height={24}
        className={`${styles.sparkle} ${styles.sLeftBottom}`}
      />

      {/* Destellos centrales suaves (acompañan especialmente al Hero) */}
      <Image
        src="/images/destellos_suaves.svg"
        alt=""
        width={32}
        height={32}
        className={`${styles.sparkle} ${styles.sHeroCenterTop}`}
      />
      <Image
        src="/images/destello_rosa.svg"
        alt=""
        width={22}
        height={22}
        className={`${styles.sparkle} ${styles.sparkleWarm} ${styles.sHeroCenterBot}`}
      />

      {/* Destellos lado derecho */}
      <Image
        src="/images/destello_rosa.svg"
        alt=""
        width={28}
        height={28}
        className={`${styles.sparkle} ${styles.sRightTop}`}
      />
      <Image
        src="/images/destello_rosa.svg"
        alt=""
        width={28}
        height={28}
        className={`${styles.sparkle} ${styles.sparkleWarm} ${styles.sRightUpperMid}`}
      />
      <Image
        src="/images/destellos_suaves.svg"
        alt=""
        width={36}
        height={36}
        className={`${styles.sparkle} ${styles.sRightLowerMid}`}
      />
      <Image
        src="/images/destello_rosa.svg"
        alt=""
        width={24}
        height={24}
        className={`${styles.sparkle} ${styles.sRightBottom}`}
      />
    </div>
  )
}

