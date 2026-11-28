import type { CSSProperties } from 'react'
import { KANJI_STROKES } from '../assets/logoStrokes'
import styles from './WaMark.module.css'

interface WaMarkProps {
  className?: string
  /** Largura e altura do SVG. Padrão '1em' — herda o font-size do contexto. */
  size?: string | number
  /** stroke-width em unidades do viewBox (0–98). Padrão 10. */
  weight?: number
  /** Se fornecido, renderiza <title> e remove aria-hidden. */
  title?: string
  /** Desenha os traços via stroke-dashoffset ao montar. */
  drawIn?: boolean
  /** Atraso (ms) antes de iniciar a animação de desenho. */
  drawDelay?: number
}

/**
 * Ícone 和 construído com KANJI_STROKES — a única fonte de verdade dos paths.
 * Usa fill="none" + stroke="currentColor" para herdar cor do contexto.
 * size="1em" faz com que se comporte como um caractere de texto inline.
 */
export function WaMark({
  className = '',
  size = '1em',
  weight = 10,
  title,
  drawIn = false,
  drawDelay = 0,
}: WaMarkProps) {
  return (
    <svg
      viewBox="0 4 98 95"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={weight}
      aria-hidden={title ? undefined : true}
      className={`${styles.svg}${drawIn ? ` ${styles.drawIn}` : ''}${className ? ` ${className}` : ''}`}
      style={drawIn ? ({ '--wm-delay': `${drawDelay}ms` } as CSSProperties) : undefined}
    >
      {title && <title>{title}</title>}
      {KANJI_STROKES.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={drawIn ? 1 : undefined}
          style={drawIn ? ({ '--stroke-i': i } as CSSProperties) : undefined}
        />
      ))}
    </svg>
  )
}
