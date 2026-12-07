import { useRef, type CSSProperties } from 'react'
import { links } from '../data/content'
import { Button } from '../components/Button'
import { LineSpiral } from '../components/LineSpiral'
import { RevealBlob } from '../components/RevealBlob'
import { WaMark } from '../components/WaMark'
import styles from './LinksPage.module.css'

export function LinksPage() {
  const pageRef = useRef<HTMLElement>(null)
  const year = new Date().getFullYear()

  return (
    <main ref={pageRef} className={styles.page}>
      <LineSpiral
        colors={['#333333']}
        lines={6}
        layers={2}
        twist={1}
        speed={1}
        spin={0.2}
        streaks={0.85}
        glow={0}
        mouseInteraction
        clickBurst
        colorSpread={1}
        colorSpeed={0.15}
        direction="clockwise"
        thickness={1.4}
        warp={0.5}
        depth={1}
        blur={0}
        brightness={1}
        grain={0}
        fade={0}
        variation={16}
        opacity={1}
        intro
        mouseStrength={1.6}
        lightMode
        className={styles.spiral}
      />

      <div className={styles.reveal}>
        <RevealBlob
          src="/wa-labs-background-paisagem.svg"
          active
        />
      </div>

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
