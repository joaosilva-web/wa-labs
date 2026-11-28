import type { ReelItem } from '../data/content'
import { WaMark } from './WaMark'
import styles from './HeroPill.module.css'

const isVideo = (src: string) => /\.mp4($|\?)/i.test(src)

export function Slide({ item, index }: { item: ReelItem; index: number }) {
  if (item.src) {
    return isVideo(item.src) ? (
      <video src={item.src} muted autoPlay loop playsInline />
    ) : (
      <img src={item.src} alt="" decoding="async" />
    )
  }

  if (!item.label) {
    return <WaMark className={styles.kanji} />
  }

  // Placeholder de projeto: gradiente da paleta + rótulo mono
  return (
    <span className={`${styles.placeholder} ${styles[`tone${index % 3}`]}`}>
      <span className={styles.label}>{item.label}</span>
    </span>
  )
}

/**
 * Pílula inline do título — elipse da altura da linha com o logotipo 和.
 * Decorativa: o <h1> já tem aria-label com a frase completa.
 */
export function HeroPill({ className = '' }: { className?: string }) {
  return (
    <span className={`${styles.pill} ${className}`} aria-hidden="true">
      <span className={styles.body} data-pill-body="">
        <WaMark className={styles.kanji} />
      </span>
    </span>
  )
}
