import { type CSSProperties } from 'react'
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
                  {project.image ? (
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
                  {/* Cabeçalho: revela da direita */}
                  <div
                    className={styles.cardHead}
                    data-reveal="right"
                    style={{ '--reveal-delay': `${i * 60 + 80}ms`, '--reveal-dist': '32px' } as CSSProperties}
                  >
                    <div className={styles.kanjiCol} aria-hidden="true">
                      <span className={styles.kanji}>{project.kanji}</span>
                      <span className={styles.reading}>
                        {project.reading} · {project.meaning}
                      </span>
                    </div>

                    <div className={styles.titleGroup}>
                      {project.href ? (
                        <a
                          href={project.href}
                          className={styles.projectLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-cursor="hover"
                        >
                          <h3 className={styles.projectTitle}>{project.title}</h3>
                          <span className={styles.arrow} aria-hidden="true">↗</span>
                        </a>
                      ) : (
                        <h3 className={styles.projectTitle}>{project.title}</h3>
                      )}

                      <div className={styles.cardMeta}>
                        <ul className={styles.tags}>
                          {project.tags.map((tag) => (
                            <li key={tag}>{tag}</li>
                          ))}
                        </ul>
                        <span className={styles.year}>{project.year}</span>
                      </div>
                    </div>
                  </div>

                  {/* Descrição */}
                  <p
                    className={styles.description}
                    data-reveal="up"
                    style={{ '--reveal-delay': `${i * 60 + 160}ms`, '--reveal-dist': '20px' } as CSSProperties}
                  >
                    {project.description}
                  </p>

                  {/* Paleta · Tipografia · Escopo */}
                  <div
                    className={styles.details}
                    data-reveal="up"
                    style={{ '--reveal-delay': `${i * 60 + 240}ms`, '--reveal-dist': '20px' } as CSSProperties}
                  >
                    {/* Paleta */}
                    <div className={styles.detailBlock}>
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

                    {/* Tipografia */}
                    <div className={styles.detailBlock}>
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

                    {/* Escopo */}
                    <div className={styles.detailBlock}>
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
                  </div>

                  {/* Lighthouse */}
                  {project.lighthouse && (
                    <div
                      className={styles.lighthouseWrap}
                      data-reveal="up"
                      style={{ '--reveal-delay': `${i * 60 + 320}ms`, '--reveal-dist': '20px' } as CSSProperties}
                    >
                      <span className={styles.lighthouseLabel}>Lighthouse</span>
                      <div className={styles.scores}>
                        {lighthouseKeys.map(({ key, label }, ri) => {
                          const value = project.lighthouse![key]
                          return (
                            <div
                              key={key}
                              className={styles.score}
                              data-level={scoreLevel(value)}
                            >
                              <div
                                className={styles.ring}
                                style={{
                                  '--score-final': value,
                                  '--ring-delay': `${ri * 150}ms`,
                                } as CSSProperties}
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
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
