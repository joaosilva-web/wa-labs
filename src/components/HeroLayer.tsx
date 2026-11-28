import { WaMark } from './WaMark'
import pillStyles from './HeroPill.module.css'
import styles from './HeroLayer.module.css'

/**
 * Camada que nasce exatamente em cima da pílula e expande até a tela cheia.
 * Toda a geometria vem de CSS variables escritas no sticky da hero
 * (--p e o retângulo medido da pílula); nada aqui re-renderiza por frame.
 * O kanji 和 cresce de pill-size até 55svh via --kanji-size definido em .media.
 */
export function HeroLayer() {
  return (
    <div className={styles.layer} aria-hidden="true">
      <div className={styles.media}>
        <WaMark className={pillStyles.kanji} />
      </div>
      <div className={styles.overlay} />
    </div>
  )
}
