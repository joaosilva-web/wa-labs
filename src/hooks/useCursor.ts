import { useEffect, type RefObject } from 'react'

// ─── Types ───────────────────────────────────────────────────────────────────

type TrailPoint = {
  x: number
  y: number
  thickness: number
  createdAt: number
  failFlags: [boolean, boolean, boolean]
  color: string
}

type StrokeStrand = {
  yOffset: number
  endFraction: number
  failStart: number // -1 = no fail, else 0.5..0.8
}

type StrokeLine = {
  strands: StrokeStrand[]
  delay: number
}

type ActiveStroke = {
  targetEl: Element
  lines: StrokeLine[]
  color: string
  startTime: number
  fadingOut: boolean
  fadeStartTime: number
}

// ─── Constants ───────────────────────────────────────────────────────────────

const LERP_DROP = 0.35
const SCALE_INTERACTIVE = 0.7
const SCALE_DEFAULT = 1.0
const TRAIL_MAX = 60
const TRAIL_LIFE_MS = 600
const MIN_DIST = 1.5
const HOVER_SELECTOR = 'a, button, [data-cursor]'
const UNDERLINE_SELECTOR = 'a, button, [data-cursor="hover"]'
const INPUT_SELECTOR = 'input, textarea, select, [contenteditable]'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return 1 - Math.pow(1 - c, 3)
}

function readInkColors(): { light: string; dark: string } {
  const style = getComputedStyle(document.documentElement)
  const light = style.getPropertyValue('--color-text').trim() || '#1a1a1a'
  const dark = style.getPropertyValue('--color-inverse-text').trim() || '#f5efdf'
  return { light, dark }
}

function getInkColor(mx: number, my: number, colors: { light: string; dark: string }): string {
  const tone =
    document.elementFromPoint(mx, my)?.closest<HTMLElement>('[data-tone]')?.dataset.tone ?? 'light'
  return tone === 'dark' ? colors.dark : colors.light
}

// ─── Stroke geometry ─────────────────────────────────────────────────────────

function buildStrokeLines(el: Element): StrokeLine[] {
  const rects = Array.from(el.getClientRects())
  return rects.map((_, lineIndex) => {
    const strands: StrokeStrand[] = []
    for (let i = 0; i < 7; i++) {
      const yOffset = (i / 6 - 0.5) * 7
      const inner = 1 - Math.abs((i / 6) * 2 - 1)
      const endFraction = 0.78 + inner * 0.22
      const failChance = inner < 0.5 ? 0.1 + (1 - inner) * 0.3 : 0.1
      const failStart = Math.random() < failChance ? 0.5 + Math.random() * 0.3 : -1
      strands.push({ yOffset, endFraction, failStart })
    }
    return { strands, delay: lineIndex * 80 }
  })
}

function drawStrand(
  ctx: CanvasRenderingContext2D,
  startX: number,
  baseY: number,
  drawLength: number,
  maxLW: number,
  strand: StrokeStrand,
  alpha: number,
  color: string,
): void {
  if (drawLength <= 0) return
  const STEPS = Math.max(2, Math.ceil(drawLength / 4))
  let prevX = startX
  let prevY = baseY + strand.yOffset + Math.sin(startX * 0.3) * 0.8

  ctx.strokeStyle = color
  ctx.globalAlpha = alpha

  for (let s = 1; s <= STEPS; s++) {
    const t = s / STEPS
    const x = startX + t * drawLength
    const undo = Math.sin(x * 0.3) * 0.8
    const lift = Math.max(0, (t - 0.85) / 0.15) * 3
    const y = baseY + strand.yOffset + undo - lift

    const inGap =
      strand.failStart > 0 && t >= strand.failStart && t < strand.failStart + 0.07

    const lw = Math.max(0.3, maxLW * (1 - t * 0.75))
    ctx.lineWidth = lw

    if (inGap) {
      prevX = x
      prevY = y
    } else {
      ctx.beginPath()
      ctx.moveTo(prevX, prevY)
      ctx.lineTo(x, y)
      ctx.stroke()
      prevX = x
      prevY = y
    }
  }
}

// ─── Main hook ───────────────────────────────────────────────────────────────

export function useInkCursor(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  dropRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
): void {
  useEffect(() => {
    const canvas = canvasRef.current
    const drop = dropRef.current
    if (!enabled || !canvas || !drop) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Add class to html
    document.documentElement.classList.add('ink-cursor')

    // DPR + resize
    const DPR = Math.min(window.devicePixelRatio || 1, 2)

    function setupCanvas() {
      if (!canvas) return
      canvas.width = window.innerWidth * DPR
      canvas.height = window.innerHeight * DPR
      ctx!.setTransform(DPR, 0, 0, DPR, 0, 0)
    }
    setupCanvas()

    const resizeObserver = new ResizeObserver(setupCanvas)
    resizeObserver.observe(document.documentElement)

    // State
    const mouse = { x: 0, y: 0 }
    const pos = { x: 0, y: 0 } // drop position (lerped)
    let dropScale = SCALE_DEFAULT
    let targetScale = SCALE_DEFAULT
    let seen = false
    let onInput = false
    let speed = 0
    let prevMouseX = 0
    let prevMouseY = 0
    let lastTrailX = 0
    let lastTrailY = 0

    const colors = readInkColors()
    let inkColor = colors.light

    const trail: TrailPoint[] = []
    let activeStroke: ActiveStroke | null = null
    let prevStroke: ActiveStroke | null = null
    let currentHoverTarget: Element | null = null

    // rAF
    let frame = 0

    function schedule() {
      if (!frame) frame = requestAnimationFrame(tick)
    }

    function needsMoreWork(): boolean {
      const moving =
        Math.abs(pos.x - mouse.x) > 0.1 || Math.abs(pos.y - mouse.y) > 0.1
      const scaling = Math.abs(dropScale - targetScale) > 0.005
      return (
        trail.length > 0 ||
        activeStroke !== null ||
        prevStroke !== null ||
        moving ||
        scaling
      )
    }

    function tick(now: number) {
      frame = 0

      // Lerp drop position
      pos.x = lerp(pos.x, mouse.x, LERP_DROP)
      pos.y = lerp(pos.y, mouse.y, LERP_DROP)
      dropScale = lerp(dropScale, targetScale, LERP_DROP)

      // Update drop element
      if (drop) {
        if (!seen || onInput) {
          drop.style.opacity = '0'
        } else {
          drop.style.opacity = '1'
          drop.style.transform = `translate3d(${pos.x - 5}px, ${pos.y - 5}px, 0) scale(${dropScale})`
          drop.style.background = inkColor
        }
      }

      // Add trail point if moved enough
      if (seen && !onInput) {
        const dx = pos.x - lastTrailX
        const dy = pos.y - lastTrailY
        if (Math.hypot(dx, dy) >= MIN_DIST) {
          if (trail.length >= TRAIL_MAX) trail.shift()
          const failChance = speed > 8 ? ((speed - 8) / 20) * 0.6 : 0
          trail.push({
            x: pos.x,
            y: pos.y,
            thickness: Math.max(1.2, 9 - speed * 0.4),
            createdAt: now,
            failFlags: [
              Math.random() < failChance,
              Math.random() < failChance * 0.5,
              Math.random() < failChance,
            ],
            color: inkColor,
          })
          lastTrailX = pos.x
          lastTrailY = pos.y
        }
      }

      // Clear canvas
      ctx!.clearRect(0, 0, window.innerWidth, window.innerHeight)

      // Expire trail points
      for (let i = trail.length - 1; i >= 0; i--) {
        const life = Math.max(0, 1 - (now - trail[i].createdAt) / TRAIL_LIFE_MS)
        if (life <= 0) trail.splice(i, 1)
      }

      // Draw trail
      if (trail.length >= 2) {
        ctx!.save()
        ctx!.lineCap = 'round'
        for (let i = 0; i < trail.length - 1; i++) {
          const p0 = trail[i]
          const p1 = trail[i + 1]
          const life = Math.max(0, 1 - (now - p0.createdAt) / TRAIL_LIFE_MS)
          if (life <= 0) continue

          const dx = p1.x - p0.x
          const dy = p1.y - p0.y
          const len = Math.hypot(dx, dy)
          if (len < 0.001) continue

          const nx = -dy / len
          const ny = dx / len

          for (let s = 0; s < 3; s++) {
            if (p0.failFlags[s]) continue
            const offset = (s - 1) * 0.28 * p0.thickness
            ctx!.beginPath()
            ctx!.lineWidth = p0.thickness * 0.5
            ctx!.globalAlpha = life * 0.85
            ctx!.strokeStyle = p0.color
            ctx!.moveTo(p0.x + nx * offset, p0.y + ny * offset)
            ctx!.lineTo(p1.x + nx * offset, p1.y + ny * offset)
            ctx!.stroke()
          }
        }
        ctx!.restore()
      }

      // Draw strokes
      ctx!.save()
      ctx!.lineCap = 'round'

      function drawActiveStroke(stroke: ActiveStroke, now: number) {
        const rects = Array.from(stroke.targetEl.getClientRects())
        const baseAlpha = stroke.fadingOut
          ? 1 - easeOutCubic((now - stroke.fadeStartTime) / 250)
          : 1

        for (let li = 0; li < stroke.lines.length && li < rects.length; li++) {
          const line = stroke.lines[li]
          const rect = rects[li]
          if (!rect || rect.width < 1) continue

          const rawProgress = (now - stroke.startTime - line.delay) / 350
          const progress = Math.max(0, Math.min(1, rawProgress))
          const easedProgress = easeOutCubic(progress)

          const baseX = rect.left
          const baseY = rect.bottom + 5

          for (const strand of line.strands) {
            const maxStrandLength = rect.width * strand.endFraction
            const drawLength = Math.min(maxStrandLength, rect.width * easedProgress)
            if (drawLength <= 0) continue
            drawStrand(ctx!, baseX, baseY, drawLength, 1.5, strand, baseAlpha, stroke.color)
          }
        }
      }

      if (prevStroke) {
        drawActiveStroke(prevStroke, now)
        const alpha = 1 - easeOutCubic((now - prevStroke.fadeStartTime) / 250)
        if (alpha <= 0) prevStroke = null
      }
      if (activeStroke) {
        drawActiveStroke(activeStroke, now)
        if (activeStroke.fadingOut) {
          const alpha = 1 - easeOutCubic((now - activeStroke.fadeStartTime) / 250)
          if (alpha <= 0) activeStroke = null
        }
      }

      ctx!.restore()

      // Schedule next frame if needed
      if (needsMoreWork()) {
        frame = requestAnimationFrame(tick)
      }
    }

    // ── Event handlers ──────────────────────────────────────────────────────

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return

      speed = Math.hypot(e.clientX - prevMouseX, e.clientY - prevMouseY)
      prevMouseX = e.clientX
      prevMouseY = e.clientY

      mouse.x = e.clientX
      mouse.y = e.clientY

      if (!seen) {
        seen = true
        pos.x = mouse.x
        pos.y = mouse.y
        lastTrailX = pos.x
        lastTrailY = pos.y
        if (drop) drop.style.opacity = '1'
      }

      // Update ink color
      inkColor = getInkColor(mouse.x, mouse.y, colors)

      // Input detection
      const target = e.target as Element | null
      onInput = !!target?.closest(INPUT_SELECTOR)

      // Interactive target detection
      const isInteractive = !!target?.closest(HOVER_SELECTOR)
      targetScale = isInteractive ? SCALE_INTERACTIVE : SCALE_DEFAULT

      // Underline hover tracking
      if (!onInput) {
        const underlineTarget = target?.closest<Element>(UNDERLINE_SELECTOR) ?? null
        // Check if it's a block target or inside one
        const isBlock =
          underlineTarget?.closest('[data-cursor="block"]') !== null ||
          underlineTarget?.getAttribute('data-cursor') === 'block'

        // Check height
        let validUnderlineTarget: Element | null = null
        if (underlineTarget && !isBlock) {
          const rect = underlineTarget.getBoundingClientRect()
          if (rect.height <= 80) {
            validUnderlineTarget = underlineTarget
          }
        }

        if (validUnderlineTarget !== currentHoverTarget) {
          // Transition: old → fading, new → active
          if (activeStroke && !activeStroke.fadingOut) {
            if (prevStroke) {
              // discard old prevStroke
            }
            prevStroke = { ...activeStroke, fadingOut: true, fadeStartTime: performance.now() }
            activeStroke = null
          }
          currentHoverTarget = validUnderlineTarget
          if (validUnderlineTarget) {
            const lines = buildStrokeLines(validUnderlineTarget)
            activeStroke = {
              targetEl: validUnderlineTarget,
              lines,
              color: inkColor,
              startTime: performance.now(),
              fadingOut: false,
              fadeStartTime: 0,
            }
          }
        }
      }

      schedule()
    }

    function onPointerLeave(e: PointerEvent) {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      if (drop) drop.style.opacity = '0'
      seen = false
      // Fade out active stroke
      if (activeStroke && !activeStroke.fadingOut) {
        activeStroke.fadingOut = true
        activeStroke.fadeStartTime = performance.now()
      }
      currentHoverTarget = null
      schedule()
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onPointerLeave as EventListener)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener('pointerleave', onPointerLeave as EventListener)
      resizeObserver.disconnect()
      document.documentElement.classList.remove('ink-cursor')
    }
  }, [canvasRef, dropRef, enabled])
}
