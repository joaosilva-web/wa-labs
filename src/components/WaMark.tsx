import type { CSSProperties } from 'react'
import { KANJI_STROKES } from '../assets/logoStrokes'
import styles from './WaMark.module.css'

interface WaMarkProps {
  className?: string
  /** Altura do ícone. Largura é calculada automaticamente (proporção 594:416). Padrão: '1em'. */
  size?: string | number
  /** Se fornecido, renderiza <title> e remove aria-hidden. */
  title?: string
  /** Anima cada forma entrando da esquerda com stagger. */
  drawIn?: boolean
  drawDelay?: number
}

export function WaMark({
  className = '',
  size = '1em',
  title,
  drawIn = false,
  drawDelay = 0,
}: WaMarkProps) {
  const h = typeof size === 'number' ? `${size}px` : size

  return (
    <svg
      viewBox="0 0 594 416"
      fill="currentColor"
      aria-hidden={title ? undefined : true}
      className={`${styles.svg}${drawIn ? ` ${styles.drawIn}` : ''}${className ? ` ${className}` : ''}`}
      style={
        {
          height: h,
          width: 'auto',
          ...(drawIn ? { '--wm-delay': `${drawDelay}ms` } : {}),
        } as CSSProperties
      }
    >
      {title && <title>{title}</title>}
      {KANJI_STROKES.map((d, i) => (
        <path
          key={i}
          d={d}
          style={drawIn ? ({ '--stroke-i': i } as CSSProperties) : undefined}
        />
      ))}
    </svg>
  )
}
