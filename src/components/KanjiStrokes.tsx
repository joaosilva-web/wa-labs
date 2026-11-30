import { forwardRef, useImperativeHandle, useRef } from 'react'
import { KANJI_STROKES, LOGO_VIEWBOX } from '../assets/logoStrokes'

const { width: VW, height: VH } = LOGO_VIEWBOX
const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

let _id = 0

export interface KanjiStrokesHandle {
  /** Define o estado visual inicial. Chame uma vez após o mount. */
  init(mode: 'full' | 'quick'): void
  /** Revela os paths de forma progressiva (0 → 1); cada path tem uma fatia igual. */
  drawTo(progress: number): void
}

/**
 * Os 8 paths preenchidos do 和, controláveis via ref imperativo.
 * Cada path é revelado com um clipPath que cresce da esquerda para a direita.
 * Reutilizado no Preloader e no bloco "Por que Wa?" da seção Sobre.
 */
export const KanjiStrokes = forwardRef<KanjiStrokesHandle, { className?: string }>(
  function KanjiStrokes({ className }, ref) {
    const idRef = useRef<string | null>(null)
    if (!idRef.current) idRef.current = `kc${++_id}`
    const uid = idRef.current

    const pathRefs = useRef<(SVGPathElement | null)[]>([])
    const clipRects = useRef<(SVGRectElement | null)[]>([])

    useImperativeHandle(ref, () => ({
      init(mode) {
        const full = mode === 'full'
        clipRects.current.forEach((rect) => {
          if (!rect) return
          rect.setAttribute('width', full ? '0' : String(VW))
        })
        pathRefs.current.forEach((p) => {
          if (!p) return
          p.style.opacity = full ? '0' : '1'
        })
      },
      drawTo(progress) {
        const n = KANJI_STROKES.length
        if (n === 0) return
        const slice = 1 / n
        clipRects.current.forEach((rect, i) => {
          if (!rect) return
          const f = clamp01((progress - i * slice) / slice)
          rect.setAttribute('width', String(VW * f))
          if (pathRefs.current[i]) {
            pathRefs.current[i]!.style.opacity = f > 0 ? '1' : '0'
          }
        })
      },
    }))

    return (
      <g className={className}>
        <defs>
          {KANJI_STROKES.map((_, i) => (
            <clipPath key={i} id={`${uid}p${i}`}>
              <rect
                x="0"
                y="0"
                width="0"
                height={VH}
                ref={(el) => {
                  clipRects.current[i] = el
                }}
              />
            </clipPath>
          ))}
        </defs>
        {KANJI_STROKES.map((d, i) => (
          <path
            key={i}
            d={d}
            clipPath={`url(#${uid}p${i})`}
            ref={(el) => {
              pathRefs.current[i] = el
            }}
          />
        ))}
      </g>
    )
  },
)
