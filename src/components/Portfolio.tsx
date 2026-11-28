import { type CSSProperties } from 'react'
import { portfolioProjects, portfolioSection as copy, sections } from '../data/content'
import { usePointerEffects } from '../hooks/useMediaQuery'
import { RollText } from './RollText'
import { SectionMeta } from './SectionMeta'
import styles from './Portfolio.module.css'

const pad = (n: number) => String(n).padStart(2, '0')

// Portfólio: seção 5 (ímpar → espelhada): título da direita, texto da esquerda.
const ITEM_DIR = ['left', 'right'] as const

export function Portfolio() {
  const pointerFx = usePointerEffects()

  const countLabel = portfolioProjects.length === 1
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
          <h2 className={styles.title} data-reveal="right" data-reveal-title="">
            <span className={styles.light}>{copy.title[0]}</span>
            <span className={styles.heavy}>{copy.title[1]}</span>
          </h2>
          <p className={styles.lead} data-reveal="left" style={{ '--reveal-delay': '120ms' } as CSSProperties}>
            {copy.lead}
          </p>
        </div>

        <ol className={styles.list} data-fx={pointerFx || undefined}>
          {portfolioProjects.map((project, i) => (
            <li
              key={project.title}
              className={styles.item}
              style={{ '--i': i, '--reveal-delay': `${i * 90}ms` } as CSSProperties}
              data-reveal={ITEM_DIR[i % 2]}
            >
              <a
                href={project.href}
                className={styles.row}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="hover"
              >
                <span className={styles.num}>{pad(i + 1)}</span>

                <span className={styles.kanjiCol} aria-hidden="true">
                  <span className={styles.kanji}>{project.kanji}</span>
                  <span className={styles.reading}>
                    {project.reading} · {project.meaning}
                  </span>
                </span>

                <div className={styles.body}>
                  <h3 className={styles.projectTitle}>
                    {pointerFx ? <RollText>{project.title}</RollText> : project.title}
                  </h3>
                  <p className={styles.description}>{project.description}</p>
                </div>

                <div className={styles.meta}>
                  <span className={styles.year}>{project.year}</span>
                  <ul className={styles.tags}>
                    {project.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                </div>

                <span className={styles.arrow} aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
