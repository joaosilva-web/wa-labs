import { useEffect, useRef, type CSSProperties } from 'react'
import { portfolioProjects, portfolioSection as copy, sections } from '../data/content'
import { SectionMeta } from './SectionMeta'
import styles from './Portfolio.module.css'

const pad = (n: number) => String(n).padStart(2, '0')

const scoreLevel = (n: number) => (n >= 90 ? 'good' : n >= 50 ? 'ok' : 'bad')

const lighthouseKeys = [
  { key: 'performance',   label: 'Performance' },
  { key: 'accessibility', label: 'Acessib.' },
  { key: 'bestPractices', label: 'Práticas' },
  { key: 'seo',           label: 'SEO' },
] as const

const TOTAL_FRAMES = 60

/** Extrai N frames do vídeo e devolve como ImageBitmap[]. */
const frameCache = new Map<string, Promise<ImageBitmap[]>>()
function extractFrames(src: string, count: number): Promise<ImageBitmap[]> {
  let p = frameCache.get(src)
  if (p) return p
  p = new Promise<ImageBitmap[]>((resolve, reject) => {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.crossOrigin = 'anonymous'
    video.src = src

    video.addEventListener('error', () => reject(new Error(`video load failed: ${src}`)))
    video.addEventListener('loadedmetadata', async () => {
      const { duration, videoWidth: w, videoHeight: h } = video
      if (!duration || !w || !h) { reject(new Error('no duration/size')); return }

      const oc = document.createElement('canvas')
      oc.width = w
      oc.height = h
      const ctx = oc.getContext('2d')!
      const frames: ImageBitmap[] = []

      for (let i = 0; i < count; i++) {
        const time = (i / (count - 1)) * duration
        await new Promise<void>((res) => {
          const onSeeked = () => { video.removeEventListener('seeked', onSeeked); res() }
          video.addEventListener('seeked', onSeeked)
          video.currentTime = time
        })
        ctx.clearRect(0, 0, w, h)
        ctx.drawImage(video, 0, 0, w, h)
        frames.push(await createImageBitmap(oc))
      }
      resolve(frames)
    })
  })
  p.catch(() => frameCache.delete(src))
  frameCache.set(src, p)
  return p
}

function ScrollVideo({ src, className }: { src: string; alt: string; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const cover = coverRef.current
    if (!canvas || !cover) return

    let frames: ImageBitmap[] = []
    let alive = true
    let lastIdx = -1

    extractFrames(src, TOTAL_FRAMES).then((f) => {
      if (!alive) return
      frames = f
      // dimensiona o canvas com o tamanho do primeiro frame
      canvas.width = f[0].width
      canvas.height = f[0].height
      draw()
    })

    const draw = () => {
      if (!frames.length) return
      const rect = cover.getBoundingClientRect()
      const vh = window.innerHeight
      // t=0 quando o topo do cover toca o fundo da viewport
      // t=1 quando o fundo do cover toca o topo da viewport
      const t = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)))
      const idx = Math.min(frames.length - 1, Math.round(t * (frames.length - 1)))
      if (idx !== lastIdx) {
        lastIdx = idx
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(frames[idx], 0, 0)
        }
      }
    }

    window.addEventListener('scroll', draw, { passive: true })
    window.addEventListener('resize', draw, { passive: true })
    draw()

    return () => {
      alive = false
      window.removeEventListener('scroll', draw)
      window.removeEventListener('resize', draw)
    }
  }, [src])

  return (
    <div ref={coverRef} style={{ width: '100%', height: '100%' }}>
      <canvas ref={canvasRef} className={className} />
    </div>
  )
}

export function Portfolio() {
  const countLabel =
    portfolioProjects.length === 1
      ? `${pad(portfolioProjects.length)} ${copy.countLabel}`
      : `${pad(portfolioProjects.length)} ${copy.countLabel}s`

  return (
    <section id="portfolio" className={styles.portfolio} data-tone="dark">
      <div className={`container-wide ${styles.inner}`}>
        <SectionMeta
          index={sections.portfolio}
          label={copy.label}
          aside={countLabel}
          tone="dark"
        />

        <div className={styles.head}>
          {/* seção 05 (ímpar → espelhada): título da direita */}
          <h2 className={styles.title} data-reveal="right" data-reveal-title="">
            <span className={styles.light}>{copy.title[0]}</span>
            <span className={styles.heavy}>{copy.title[1]}</span>
          </h2>
          <p
            className={styles.lead}
            data-reveal="left"
            style={{ '--reveal-delay': '120ms' } as CSSProperties}
          >
            {copy.lead}
          </p>
        </div>

        <ol className={styles.list}>
          {portfolioProjects.map((project, i) => (
            <li key={project.title} className={styles.item}>
              <article
                className={styles.card}
                style={{ '--palette-accent': project.palette[0]?.hex } as CSSProperties}
              >
                {/* ── Capa — revela da esquerda ── */}
                <div
                  className={styles.cover}
                  data-reveal="left"
                  style={{ '--reveal-delay': `${i * 60}ms` } as CSSProperties}
                >
                  {project.video ? (
                    <ScrollVideo
                      src={project.video}
                      alt={`Prévia do projeto ${project.title}`}
                      className={styles.coverImg}
                    />
                  ) : project.image ? (
                    <img
                      src={project.image}
                      alt={`Prévia do projeto ${project.title}`}
                      className={styles.coverImg}
                      loading="lazy"
                    />
                  ) : null}
                  <span className={styles.coverKanji} aria-hidden="true">
                    {project.kanji}
                  </span>
                </div>

                {/* ── Conteúdo ── */}
                <div className={styles.cardInner}>
                  <div className={styles.cardHead}>
                    {/* 1 — Kanji */}
                    <div
                      className={styles.kanjiCol}
                      aria-hidden="true"
                      data-reveal="right"
                      style={{ '--reveal-delay': '60ms', '--reveal-dist': '32px' } as CSSProperties}
                    >
                      <span className={styles.kanji}>{project.kanji}</span>
                      <span className={styles.reading}>
                        {project.reading} · {project.meaning}
                      </span>
                    </div>

                    <div className={styles.titleGroup}>
                      {/* 2 — Título */}
                      {project.href ? (
                        <a
                          href={project.href}
                          className={styles.projectLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-cursor="hover"
                          data-reveal="right"
                          style={{ '--reveal-delay': '140ms', '--reveal-dist': '32px' } as CSSProperties}
                        >
                          <h3 className={styles.projectTitle}>{project.title}</h3>
                          <span className={styles.arrow} aria-hidden="true">↗</span>
                        </a>
                      ) : (
                        <h3
                          className={styles.projectTitle}
                          data-reveal="right"
                          style={{ '--reveal-delay': '140ms', '--reveal-dist': '32px' } as CSSProperties}
                        >
                          {project.title}
                        </h3>
                      )}

                      {/* 3 — Tags + ano */}
                      <div
                        className={styles.cardMeta}
                        data-reveal="up"
                        style={{ '--reveal-delay': '210ms', '--reveal-dist': '16px' } as CSSProperties}
                      >
                        <ul className={styles.tags}>
                          {project.tags.map((tag) => (
                            <li key={tag}>{tag}</li>
                          ))}
                        </ul>
                        <span className={styles.year}>{project.year}</span>
                      </div>
                    </div>
                  </div>

                  {/* 4 — Descrição */}
                  <p
                    className={styles.description}
                    data-reveal="up"
                    style={{ '--reveal-delay': '290ms', '--reveal-dist': '20px' } as CSSProperties}
                  >
                    {project.description}
                  </p>

                  {/* 5 · 6 · 7 · 8 — Paleta / Tipografia / Escopo / Lighthouse (grid unificado) */}
                  <div className={styles.details}>
                    <div
                      className={styles.detailBlock}
                      data-reveal="up"
                      style={{ '--reveal-delay': '370ms', '--reveal-dist': '20px' } as CSSProperties}
                    >
                      <span className={styles.detailLabel}>Paleta</span>
                      <div className={styles.palette}>
                        {project.palette.map((swatch) => (
                          <div key={swatch.hex} className={styles.swatchWrap}>
                            <span
                              className={styles.swatchColor}
                              style={{ background: swatch.hex }}
                              title={`${swatch.name} ${swatch.hex}`}
                            />
                            <span className={styles.swatchName}>{swatch.name}</span>
                            <span className={styles.swatchHex}>{swatch.hex}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div
                      className={styles.detailBlock}
                      data-reveal="up"
                      style={{ '--reveal-delay': '440ms', '--reveal-dist': '20px' } as CSSProperties}
                    >
                      <span className={styles.detailLabel}>Tipografia</span>
                      <ul className={styles.fonts}>
                        {project.typography.map((font) => (
                          <li key={font.name}>
                            <span className={styles.fontName}>{font.name}</span>
                            <span className={styles.fontRole}>{font.role}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div
                      className={styles.detailBlock}
                      data-reveal="up"
                      style={{ '--reveal-delay': '510ms', '--reveal-dist': '20px' } as CSSProperties}
                    >
                      <span className={styles.detailLabel}>Escopo</span>
                      <ul className={styles.scopeList}>
                        {project.scope.map((item) => (
                          <li key={item} className={styles.scopeItem}>
                            <span className={styles.scopeCheck} aria-hidden="true">✓</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Lighthouse — 4ª coluna do mesmo grid */}
                    {project.lighthouse && (
                      <div
                        className={styles.detailBlock}
                        data-reveal="up"
                        style={{ '--reveal-delay': '580ms', '--reveal-dist': '20px' } as CSSProperties}
                      >
                        <span className={styles.detailLabel}>Lighthouse</span>
                        <div className={styles.scores}>
                          {lighthouseKeys.map(({ key, label }, ri) => {
                            const value = project.lighthouse![key]
                            return (
                              <div
                                key={key}
                                className={styles.score}
                                data-level={scoreLevel(value)}
                                data-reveal="up"
                                style={{
                                  '--reveal-delay': `${640 + ri * 70}ms`,
                                  '--reveal-dist': '16px',
                                } as CSSProperties}
                              >
                                <div
                                  className={styles.ring}
                                  style={{ '--score-final': value } as CSSProperties}
                                >
                                  <span className={styles.scoreValue}>{value}</span>
                                </div>
                                <span className={styles.scoreKey}>{label}</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
