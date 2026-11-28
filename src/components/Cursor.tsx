import { useRef } from 'react'
import { useLoader } from '../context/LoaderContext'
import { usePointerEffects } from '../hooks/useMediaQuery'
import { useInkCursor } from '../hooks/useCursor'
import styles from './Cursor.module.css'

export function Cursor() {
  const { isDone } = useLoader()
  const enabled = usePointerEffects() && isDone
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dropRef = useRef<HTMLDivElement>(null)
  useInkCursor(canvasRef, dropRef, enabled)
  if (!enabled) return null
  return (
    <>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <div ref={dropRef} className={styles.drop} aria-hidden="true" />
    </>
  )
}
