import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { contact, nav, sections, type SectionId } from '../data/content'
import { scrollToTop as lenisScrollToTop } from '../lenis'
import FoldText from './FoldText'
import { Logo } from './Logo'
import { RollText } from './RollText'
import { WaMark } from './WaMark'
import styles from './Footer.module.css'

const pad = (n: number) => String(n).padStart(2, '0')

export function Footer() {
  const brandRef = useRef<HTMLDivElement>(null)
  const [brandFontSize, setBrandFontSize] = useState('inherit')
  const year = new Date().getFullYear()

  // Ajusta o font-size da marca pra preencher exatamente a largura disponível.
  // Mede o .fold-text a 100px e faz a proporção — sem precisar de chars individuais.
  useEffect(() => {
    const brand = brandRef.current
    if (!brand) return

    let lastWidth = 0

    const fit = (force = false) => {
      const foldText = brand.querySelector<HTMLElement>('.fold-text')
      if (!foldText) return
      const footerWidth = brand.clientWidth
      if (!force && footerWidth === lastWidth) return
      lastWidth = footerWidth

      const cs = getComputedStyle(brand)
      const pl = parseFloat(cs.paddingLeft)
      const pr = parseFloat(cs.paddingRight)
      const available = footerWidth - pl - pr

      const saved = foldText.style.getPropertyValue('--fold-text-font-size')
      foldText.style.setProperty('--fold-text-font-size', '100px')
      const textWidth = foldText.getBoundingClientRect().width
      foldText.style.setProperty('--fold-text-font-size', saved)

      // WaMark segue inline após o FoldText: viewBox 98×95 → ~1.032em de largura por 1em de altura
      const waMarkWidth = 100 * (98 / 95)
      setBrandFontSize(`${(available / (textWidth + waMarkWidth)) * 100}px`)
    }

    fit()
    document.fonts.ready.then(() => fit(true))
    const ro = new ResizeObserver(() => fit())
    ro.observe(brand)
    return () => ro.disconnect()
  }, [])

  // Canais sem href são decorativos e não renderizam link
  const channels = contact.channels.filter((ch) => ch.href)

  return (
    <footer id="rodape" className={styles.footer} data-tone="primary">
      <div className={`container-wide ${styles.inner}`}>
        {/* Grid de 4 colunas */}
        <div className={styles.grid}>
          {/* Footer: seção 6 (normal). Colunas sobem com stagger. */}
          {/* 1. Logo + tagline */}
          <div className={styles.col} data-reveal="up" style={{ '--reveal-delay': '0ms' } as CSSProperties}>
            <Logo />
            <p className={styles.tagline}>
              Estúdio de desenvolvimento em Maringá, PR.
            </p>
          </div>

          {/* 2. Navegação */}
          <div className={styles.col} data-reveal="up" style={{ '--reveal-delay': '90ms' } as CSSProperties}>
            <p className={styles.colLabel}>Navegação</p>
            <ul className={styles.colLinks}>
              {nav.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className={styles.colLink}>
                    <RollText>
                      <span className={styles.num}>
                        {pad(sections[item.section as SectionId])}
                      </span>
                      {item.label}
                    </RollText>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Contato */}
          <div className={styles.col} data-reveal="up" style={{ '--reveal-delay': '180ms' } as CSSProperties}>
            <p className={styles.colLabel}>Contato</p>
            <ul className={styles.colLinks}>
              {channels.map((ch) => (
                <li key={ch.label}>
                  <a
                    href={ch.href}
                    target={ch.href.startsWith('http') ? '_blank' : undefined}
                    rel={ch.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className={styles.colLink}
                  >
                    <RollText>{ch.value}</RollText>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* 4. Voltar ao topo */}
          <div className={styles.col} data-reveal="up" style={{ '--reveal-delay': '270ms' } as CSSProperties}>
            <p className={styles.colLabel}>Mais</p>
            <button onClick={lenisScrollToTop} className={styles.topBtn}>
              <RollText>Voltar ao topo ↑</RollText>
            </button>
          </div>
        </div>

        {/* Linha de copyright */}
        <div className={styles.bar} data-reveal="up" style={{ '--reveal-delay': '360ms' } as CSSProperties}>
          <span>© {year} Wa Labs</span>
          <span>Feito em harmonia — <WaMark size="1em" /></span>
        </div>
      </div>

      {/* Marca gigante — sobe 120px pra dar mais impacto */}
      <div
        ref={brandRef}
        className={styles.brand}
        aria-hidden="true"
        data-reveal="up"
        data-reveal-once=""
        style={{ '--reveal-dist': '120px' } as CSSProperties}
      >
        <FoldText
          text="WA LABS "
          foldStyle="paper"
          splitBy="char"
          hinge="top"
          trigger="mount"
          foldAngle={92}
          duration={0.65}
          stagger={0.045}
          staggerFrom="start"
          ease="power3.out"
          hoverRefold
          refoldRadius={300}
          refoldAngle={45}
          perspective={700}
          creaseShading={0.55}
          fontSize={brandFontSize}
          fontWeight={900}
        />
        {brandFontSize !== 'inherit' && (
          <WaMark
            size={brandFontSize}
            drawIn
            drawDelay={270}
            className={styles.brandMark}
          />
        )}
      </div>
    </footer>
  )
}
