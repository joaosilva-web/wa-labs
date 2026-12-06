import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import styles from './RevealBlob.module.css'

interface Props {
  src: string
  active: boolean
}

const DURATION = 2.5
const RADIUS = 0.31
const RIM = 3
const MASK_SCALE = 0.5
const IDLE_AFTER = DURATION + 0.5
const SPIN = 0.6

const pics = new Map<string, Promise<HTMLCanvasElement>>()
function preloadReveal(src: string) {
  let p = pics.get(src)
  if (!p) {
    p = (async () => {
      // fetch + blob URL evita problemas de CORS/tainted canvas
      const res = await fetch(src)
      if (!res.ok) throw new Error(`fetch ${src}: ${res.status}`)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      try {
        const pic = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image()
          img.onload = () => resolve(img)
          img.onerror = reject
          img.src = url
        })
        // rasteriza num canvas — SVG precisa disso para texImage2D
        const W = 2048
        const H = Math.round(W * (pic.naturalHeight || 1080) / (pic.naturalWidth || 1920))
        const oc = document.createElement('canvas')
        oc.width = W
        oc.height = H
        const ctx = oc.getContext('2d')!
        ctx.drawImage(pic, 0, 0, W, H)
        return oc
      } finally {
        URL.revokeObjectURL(url)
      }
    })()
    p.catch(() => pics.delete(src))
    pics.set(src, p)
  }
  return p
}

const VERT = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`

const MASK = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D prev; uniform float decay, aspect, radius, on, spin; uniform vec2 pointer;
void main(){
  float r = clamp(texture(prev, vUv).r - decay, 0., 1.);
  vec2 uv = (vUv - .5) * 2. * vec2(aspect, 1.);
  vec2 v = uv - pointer * vec2(aspect, 1.);
  float a = atan(v.y, v.x);
  float wobble = .15 * sin(a * 2. + spin * 3.)
               + .10 * sin(a * 3. - spin * 2.)
               + .08 * sin(a * 5. + spin * 4.);
  float reach = radius * (.85 + wobble);
  float f = on * (1. - smoothstep(.0, 1., length(v) / reach));
  o = vec4(clamp(r + f * .1, 0., 1.), 0., 0., 1.);
}`

const COMPOSITE = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D mask, img; uniform float aspect, rim, hasImg; uniform vec2 px;
const vec3 ACCENT = vec3(.667, .812, .325);
const vec3 FALLBACK = vec3(.667, .812, .325);
void main(){
  float m = texture(mask, vUv).r;
  float k = smoothstep(.01, .02, m);
  if (k <= 0.0) { o = vec4(0.0); return; }
  float gx = texture(mask, vUv + vec2(px.x * 2., 0.)).r - texture(mask, vUv - vec2(px.x * 2., 0.)).r;
  float gy = texture(mask, vUv + vec2(0., px.y * 2.)).r - texture(mask, vUv - vec2(0., px.y * 2.)).r;
  float d = (m - .015) / max(length(vec2(gx, gy)) * .25, 1e-5);
  float edge = (1. - smoothstep(rim - 1., rim + .5, d))
             * (1. - smoothstep(.035, .06, m));
  vec2 iuv = vec2(vUv.x, 1. - vUv.y);
  vec3 imgColor = hasImg > .5 ? texture(img, iuv).rgb : FALLBACK;
  vec3 c = mix(imgColor, ACCENT, edge);
  o = vec4(c * k, k);
}`

function compileShader(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('[RevealBlob] shader compile error:', gl.getShaderInfoLog(s))
    gl.deleteShader(s)
    return null
  }
  return s
}

function createProgram(gl: WebGL2RenderingContext, frag: string) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, frag)
  if (!vs || !fs) return null
  const p = gl.createProgram()!
  gl.attachShader(p, vs)
  gl.attachShader(p, fs)
  gl.bindAttribLocation(p, 0, 'p')
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.warn('[RevealBlob] program link error:', gl.getProgramInfoLog(p))
    return null
  }
  const u = (name: string) => gl.getUniformLocation(p, name)
  return { p, u }
}

function createTexture(gl: WebGL2RenderingContext, w: number, h: number, float: boolean) {
  const t = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, t)
  if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return t
}

export function RevealBlob({ src, active }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => { preloadReveal(src).catch(() => {}) }, [src])

  useEffect(() => {
    const cv = canvas.current
    if (!active || !cv) return
    const gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true })
    if (!gl) { console.warn('[RevealBlob] no WebGL2'); return }

    const maskProg = createProgram(gl, MASK)
    const compProg = createProgram(gl, COMPOSITE)
    if (!maskProg || !compProg) return

    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    const float = !!gl.getExtension('EXT_color_buffer_float')
    const quad = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    let mw = 1, mh = 1
    let tex: WebGLTexture[] = []
    let fbo: WebGLFramebuffer[] = []
    let cur = 0
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5)
      const { width, height } = cv.getBoundingClientRect()
      cv.width = Math.max(1, Math.round(width * dpr))
      cv.height = Math.max(1, Math.round(height * dpr))
      mw = Math.max(1, Math.round(cv.width * MASK_SCALE))
      mh = Math.max(1, Math.round(cv.height * MASK_SCALE))
      tex.forEach((t) => gl.deleteTexture(t))
      fbo.forEach((f) => gl.deleteFramebuffer(f))
      tex = [createTexture(gl, mw, mh, float), createTexture(gl, mw, mh, float)]
      fbo = tex.map((t) => {
        const f = gl.createFramebuffer()!
        gl.bindFramebuffer(gl.FRAMEBUFFER, f)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
        gl.clearColor(0, 0, 0, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
        return f
      })
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      wake()
    }

    const img = gl.createTexture()!
    let imgReady = false
    let alive = true
    preloadReveal(src).then((pic) => {
      if (!alive) return
      gl.bindTexture(gl.TEXTURE_2D, img)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      imgReady = true
    }, () => {})

    const pointer = { x: 10, y: 10 }
    let onHero = false
    let lastSeen = 0
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const r = cv.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width) * 2 - 1
      const y = -(((e.clientY - r.top) / r.height) * 2 - 1)
      onHero = Math.abs(x) <= 1 && Math.abs(y) <= 1
      pointer.x = onHero ? x : 10
      pointer.y = onHero ? y : 10
      if (onHero) { lastSeen = performance.now(); wake() }
    }
    const leave = () => { onHero = false; pointer.x = pointer.y = 10 }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)

    let running = false
    let spin = 0
    let visible = true
    const frame = (_t: number, dtMs: number) => {
      const dt = Math.min(dtMs / 1000, 0.1)
      // mask pass
      const next = 1 - cur
      gl.disable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[next])
      gl.viewport(0, 0, mw, mh)
      gl.useProgram(maskProg.p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex[cur])
      gl.uniform1i(maskProg.u('prev'), 0)
      gl.uniform1f(maskProg.u('decay'), Math.min(Math.max(dt / DURATION, float ? 0 : 1.5 / 255), 0.1))
      gl.uniform1f(maskProg.u('aspect'), cv.width / cv.height)
      gl.uniform1f(maskProg.u('radius'), RADIUS)
      gl.uniform1f(maskProg.u('on'), onHero ? 1 : 0)
      spin += dt * SPIN
      gl.uniform1f(maskProg.u('spin'), spin % 6.2831853)
      gl.uniform2f(maskProg.u('pointer'), pointer.x, pointer.y)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      cur = next

      // composite pass
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, cv.width, cv.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(compProg.p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex[cur])
      gl.uniform1i(compProg.u('mask'), 0)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, img)
      gl.uniform1i(compProg.u('img'), 1)
      gl.uniform1f(compProg.u('aspect'), cv.width / cv.height)
      gl.uniform2f(compProg.u('px'), 1 / cv.width, 1 / cv.height)
      gl.uniform1f(compProg.u('rim'), RIM * (cv.width / Math.max(1, cv.clientWidth)))
      gl.uniform1f(compProg.u('hasImg'), imgReady ? 1 : 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      if (!onHero && performance.now() - lastSeen > IDLE_AFTER * 1000) sleep()
    }
    function wake() {
      if (running || !visible) return
      running = true
      gsap.ticker.add(frame)
    }
    function sleep() {
      if (!running) return
      running = false
      gsap.ticker.remove(frame)
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) wake()
      else sleep()
    })
    io.observe(cv)
    const ro = new ResizeObserver(resize)
    ro.observe(cv)
    resize()

    return () => {
      sleep()
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      alive = false
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [src, active])

  return <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
}
