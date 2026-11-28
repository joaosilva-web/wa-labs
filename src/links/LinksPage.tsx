import { type CSSProperties } from 'react'
import { links } from '../data/content'
import styles from './LinksPage.module.css'

export function LinksPage() {
  const year = new Date().getFullYear()

  return (
    <main className={styles.page}>
      {/* marca d'água 和 */}
      <span className={styles.watermark} aria-hidden="true">和</span>

      <div className={styles.card}>
        {/* ── Cabeçalho ── */}
        <header className={styles.header}>
          <div className={styles.logoWrap} style={{ '--delay': '0' } as CSSProperties}>
            <span className={styles.mark} aria-hidden="true">和</span>
          </div>

          <p className={styles.studio} style={{ '--delay': '1' } as CSSProperties}>
            {links.studio}
          </p>

          <p className={styles.eyebrow} style={{ '--delay': '2' } as CSSProperties}>
            {links.eyebrow}
          </p>

          <p className={styles.tagline} style={{ '--delay': '3' } as CSSProperties}>
            {links.tagline}
          </p>
        </header>

        {/* ── Botões ── */}
        <nav className={styles.nav} aria-label="Links principais">
          {links.cta.map((item, i) => (
            <a
              key={item.href}
              href={item.href}
              className={`${styles.btn} ${item.variant === 'primary' ? styles.btnPrimary : styles.btnSecondary}`}
              style={{ '--delay': String(i + 4) } as CSSProperties}
              {...(item.external
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
            >
              <span className={styles.btnLabel}>{item.label}</span>
              {item.external && (
                <svg className={styles.btnIcon} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 10L10 2M4.5 2H10v5.5" />
                </svg>
              )}
            </a>
          ))}
        </nav>

        {/* ── Rodapé ── */}
        <footer className={styles.footer} style={{ '--delay': String(links.cta.length + 4) } as CSSProperties}>
          <span>© {year} Wa Labs Studio</span>
          <span className={styles.footerSep} aria-hidden="true">·</span>
          <span>{links.footer.tagline}</span>
        </footer>
      </div>
    </main>
  )
}
