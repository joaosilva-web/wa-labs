import styles from './HeroLayer.module.css'

/**
 * Camada que nasce exatamente em cima da pílula e expande até a tela cheia.
 * Toda a geometria vem de CSS variables escritas no sticky da hero
 * (--p e o retângulo medido da pílula); nada aqui re-renderiza por frame.
 */
export function HeroLayer() {
  return (
    <div className={styles.layer} aria-hidden="true">
      <div className={styles.media} />
      <div className={styles.overlay} />
    </div>
  )
}
