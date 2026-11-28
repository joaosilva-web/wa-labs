import { WaMark } from './WaMark'
import styles from './Logo.module.css'

export function Logo() {
  return (
    <a href="#top" className={styles.logo} aria-label="Wa Labs — início">
      <span className={styles.mark} aria-hidden="true">
        <WaMark size="1em" />
      </span>
      <span className={styles.word}>Wa Labs</span>
    </a>
  )
}
