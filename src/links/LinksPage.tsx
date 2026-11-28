import { useRef, type CSSProperties } from 'react'
import { links } from '../data/content'
import { Button } from '../components/Button'
import { SpiralBackground } from '../components/SpiralBackground'
import { WaMark } from '../components/WaMark'
import styles from './LinksPage.module.css'

export function LinksPage() {
  const pageRef = useRef<HTMLElement>(null)
  const year = new Date().getFullYear()

  return (
    <main ref={pageRef} className={styles.page}>
      <SpiralBackground trackRef={pageRef} />

      {/* marca d'água — usa font-size do .watermark como referência de tamanho */}
      <span className={styles.watermark} aria-hidden="true">
        <WaMark size="1em" />
      </span>

      <div className={styles.card}>
        {/* ── Cabeçalho ── */}
        <header className={styles.header}>
          <div className={styles.logoWrap} style={{ '--delay': '0' } as CSSProperties}>
            <span className={styles.mark} aria-hidden="true" data-links-logo="">
              <WaMark size="1em" />
            </span>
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
            <div
              key={item.href}
              className={styles.linkWrap}
              style={{ '--delay': String(i + 4) } as CSSProperties}
            >
              <Button
                href={item.href}
                variant={item.variant === 'primary' ? 'primary' : 'ghost'}
                className={styles.fullWidth}
                {...(item.external
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {})}
              >
                {item.label}{item.external ? ' ↗' : ''}
              </Button>
            </div>
          ))}
        </nav>

        {/* ── Rodapé ── */}
        <footer
          className={styles.footer}
          style={{ '--delay': String(links.cta.length + 4) } as CSSProperties}
        >
          <span>© {year} Wa Labs Studio</span>
          <span className={styles.footerSep} aria-hidden="true">·</span>
          <span>{links.footer.tagline}</span>
        </footer>
      </div>
    </main>
  )
}
