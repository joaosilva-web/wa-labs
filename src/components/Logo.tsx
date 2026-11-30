import { WaMark } from './WaMark'
import styles from './Logo.module.css'

export function Logo() {
  return (
    <a href="#top" className={styles.logo} aria-label="Wa Labs — início">
      <WaMark size="1.75rem" />
      <span className={styles.word}>Wa Labs</span>
    </a>
  )
}
