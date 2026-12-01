import * as React from "react"

const MAX_COLORS = 8

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision highp float;
#define MAX_COLORS ${MAX_COLORS}
uniform vec2 uCanvas;
uniform float uTime;
uniform float uSpeed;
uniform vec2 uRot;
uniform int uColorCount;
uniform vec3 uColors[MAX_COLORS];
uniform int uTransparent;
uniform float uScale;
uniform float uFrequency;
uniform float uWarpStrength;
uniform vec2 uPointer;
uniform float uMouseInfluence;
uniform float uParallax;
uniform float uNoise;
uniform int uIterations;
uniform float uIntensity;
uniform float uBandWidth;
varying vec2 vUv;

void main() {
  float t = uTime * uSpeed;
  vec2 p = vUv * 2.0 - 1.0;
  p += uPointer * uParallax * 0.1;
  vec2 rp = vec2(p.x * uRot.x - p.y * uRot.y, p.x * uRot.y + p.y * uRot.x);
  vec2 q = vec2(rp.x * (uCanvas.x / max(uCanvas.y, 1.0)), rp.y);
  q /= max(uScale, 0.0001);
  q /= 0.5 + 0.2 * dot(q, q);
  q += 0.2 * cos(t) - 7.56;
  vec2 shift = vec2(0.2 * cos(t) - 7.56);
  vec2 toward = (uPointer - rp);
  q += toward * uMouseInfluence * 0.2;

  for (int j = 0; j < 5; j++) {
    if (j >= uIterations - 1) break;
    vec2 rr = sin(1.5 * (q.yx * uFrequency) + 2.0 * cos(q * uFrequency));
    q += (rr - q) * 0.15;
    shift *= 0.85;
  }

  vec3 col = vec3(0.0);
  float a = 1.0;

  if (uColorCount > 0) {
    vec2 s = q;
    vec3 sumCol = vec3(0.0);
    float cover = 0.0;
    for (int i = 0; i < MAX_COLORS; ++i) {
      if (i >= uColorCount) break;
      s -= 0.01;
      vec2 r = sin(1.5 * (s.yx * uFrequency) + 2.0 * cos(s * uFrequency));
      float m0 = length(r + sin(5.0 * r.y * uFrequency - 3.0 * t + float(i)) / 4.0);
      float kBelow = clamp(uWarpStrength, 0.0, 1.0);
      float kMix = pow(kBelow, 0.3);
      float gain = 1.0 + max(uWarpStrength - 1.0, 0.0);
      vec2 disp = (r - s) * kBelow;
      vec2 warped = s + disp * gain;
      float spare = 1.0 - kBelow * gain;
      if (spare != 0.0) warped -= shift * spare;
      float m1 = length(warped + sin(5.0 * warped.y * uFrequency - 3.0 * t + float(i)) / 4.0);
      float m = mix(m0, m1, kMix);
      float w = 1.0 - exp(-uBandWidth / exp(uBandWidth * m));
      sumCol += uColors[i] * w;
      cover = max(cover, w);
    }
    col = clamp(sumCol, 0.0, 1.0);
    a = uTransparent > 0 ? cover : 1.0;
  } else {
    vec2 s = q;
    for (int k = 0; k < 3; ++k) {
      s -= 0.01;
      vec2 r = sin(1.5 * (s.yx * uFrequency) + 2.0 * cos(s * uFrequency));
      float m0 = length(r + sin(5.0 * r.y * uFrequency - 3.0 * t + float(k)) / 4.0);
      float kBelow = clamp(uWarpStrength, 0.0, 1.0);
      float kMix = pow(kBelow, 0.3);
      float gain = 1.0 + max(uWarpStrength - 1.0, 0.0);
      vec2 disp = (r - s) * kBelow;
      vec2 warped = s + disp * gain;
      float spare = 1.0 - kBelow * gain;
      if (spare != 0.0) warped -= shift * spare;
      float m1 = length(warped + sin(5.0 * warped.y * uFrequency - 3.0 * t + float(k)) / 4.0);
      float m = mix(m0, m1, kMix);
      float val = 1.0 - exp(-uBandWidth / exp(uBandWidth * m));
      if (k == 0) col.r = val;
      if (k == 1) col.g = val;
      if (k == 2) col.b = val;
    }
    a = uTransparent > 0 ? max(max(col.r, col.g), col.b) : 1.0;
  }

  col *= uIntensity;
  if (uNoise > 0.0001) {
    float n = fract(sin(dot(gl_FragCoord.xy + vec2(uTime), vec2(12.9898, 78.233))) * 43758.5453123);
    col += (n - 0.5) * uNoise;
    col = clamp(col, 0.0, 1.0);
  }

  vec3 rgb = (uTransparent > 0) ? col * a : col;
  gl_FragColor = vec4(rgb, a);
}
`

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim()
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) / 255,
      parseInt(clean[1] + clean[1], 16) / 255,
      parseInt(clean[2] + clean[2], 16) / 255,
    ]
  }
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ]
}

export type ColorBendsProps = {
  className?: string
  style?: React.CSSProperties
  rotation?: number
  speed?: number
  colors?: string[]
  transparent?: boolean
  autoRotate?: number
  scale?: number
  frequency?: number
  warpStrength?: number
  mouseInfluence?: number
  parallax?: number
  noise?: number
  iterations?: number
  intensity?: number
  bandWidth?: number
}

export function ColorBends({
  className = "",
  style,
  rotation = 19,
  speed = 0.67,
  colors = ["#ffffff"],
  transparent = true,
  autoRotate = 0,
  scale = 1.7,
  frequency = 1,
  warpStrength = 1,
  mouseInfluence = 1,
  parallax = 1.5,
  noise = 0.24,
  iterations = 1,
  intensity = 1.5,
  bandWidth = 6,
}: ColorBendsProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const targetPointer = React.useRef({ x: 0, y: 0 })
  const currentPointer = React.useRef({ x: 0, y: 0 })
  const propsRef = React.useRef({
    rotation,
    speed,
    colors,
    transparent,
    autoRotate,
    scale,
    frequency,
    warpStrength,
    mouseInfluence,
    parallax,
    noise,
    iterations,
    intensity,
    bandWidth,
  })
  propsRef.current = {
    rotation,
    speed,
    colors,
    transparent,
    autoRotate,
    scale,
    frequency,
    warpStrength,
    mouseInfluence,
    parallax,
    noise,
    iterations,
    intensity,
    bandWidth,
  }

  React.useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const canvas = document.createElement("canvas")
    canvas.style.width = "100%"
    canvas.style.height = "100%"
    canvas.style.display = "block"
    el.appendChild(canvas)

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    })
    if (!gl) {
      return () => {
        if (canvas.parentElement === el) el.removeChild(canvas)
      }
    }

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)
      if (!sh) return null
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh)
        return null
      }
      return sh
    }

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER)
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    if (!vs || !fs) {
      return () => {
        if (canvas.parentElement === el) el.removeChild(canvas)
      }
    }

    const program = gl.createProgram()
    if (!program) return
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )
    const posLoc = gl.getAttribLocation(program, "aPosition")
    gl.enableVertexAttribArray(posLoc)
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

    const u = {
      uCanvas: gl.getUniformLocation(program, "uCanvas"),
      uTime: gl.getUniformLocation(program, "uTime"),
      uSpeed: gl.getUniformLocation(program, "uSpeed"),
      uRot: gl.getUniformLocation(program, "uRot"),
      uColorCount: gl.getUniformLocation(program, "uColorCount"),
      uColors: gl.getUniformLocation(program, "uColors[0]"),
      uTransparent: gl.getUniformLocation(program, "uTransparent"),
      uScale: gl.getUniformLocation(program, "uScale"),
      uFrequency: gl.getUniformLocation(program, "uFrequency"),
      uWarpStrength: gl.getUniformLocation(program, "uWarpStrength"),
      uPointer: gl.getUniformLocation(program, "uPointer"),
      uMouseInfluence: gl.getUniformLocation(program, "uMouseInfluence"),
      uParallax: gl.getUniformLocation(program, "uParallax"),
      uNoise: gl.getUniformLocation(program, "uNoise"),
      uIterations: gl.getUniformLocation(program, "uIterations"),
      uIntensity: gl.getUniformLocation(program, "uIntensity"),
      uBandWidth: gl.getUniformLocation(program, "uBandWidth"),
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 0.75)
      const w = el.clientWidth || 1
      const h = el.clientHeight || 1
      canvas.width = Math.max(1, Math.floor(w * dpr))
      canvas.height = Math.max(1, Math.floor(h * dpr))
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(u.uCanvas, w, h)
    }
    resize()

    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(resize)
      ro.observe(el)
    } else {
      globalThis.addEventListener("resize", resize)
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1
      const ny = -(((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1)
      targetPointer.current = { x: nx, y: ny }
    }
    const parent = el.parentElement ?? el
    parent.addEventListener("pointermove", onPointerMove, { passive: true })

    let rafId: number | null = null
    let lastTs = performance.now()
    let elapsed = 0
    let visible = true

    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting)
      if (visible && rafId === null && !document.hidden) {
        lastTs = performance.now()
        rafId = requestAnimationFrame(render)
      }
    })
    io.observe(el)

    const onVis = () => {
      if (!document.hidden && visible && rafId === null) {
        lastTs = performance.now()
        rafId = requestAnimationFrame(render)
      }
    }
    document.addEventListener("visibilitychange", onVis)

    const flatColors = new Float32Array(MAX_COLORS * 3)
    let cachedColorKey = ""
    let cachedColorCount = 0
    let lastDraw = 0
    const FRAME_MS = 1000 / 28

    const render = (now: number) => {
      rafId = null
      if (!visible || document.hidden) return
      if (now - lastDraw < FRAME_MS) {
        rafId = requestAnimationFrame(render)
        return
      }
      lastDraw = now

      const dt = Math.min(0.1, (now - lastTs) / 1000)
      lastTs = now
      elapsed += dt

      const p = propsRef.current
      const rad = (((p.rotation % 360) + p.autoRotate * elapsed) * Math.PI) / 180
      const lerpAmt = Math.min(1, dt * 8)
      currentPointer.current.x += (targetPointer.current.x - currentPointer.current.x) * lerpAmt
      currentPointer.current.y += (targetPointer.current.y - currentPointer.current.y) * lerpAmt

      const colorKey = (p.colors || []).join(",")
      if (colorKey !== cachedColorKey) {
        cachedColorKey = colorKey
        flatColors.fill(0)
        const parsed = (p.colors || []).filter(Boolean).slice(0, MAX_COLORS).map(hexToRgb)
        cachedColorCount = parsed.length
        parsed.forEach((rgb, idx) => {
          flatColors[idx * 3] = rgb[0]
          flatColors[idx * 3 + 1] = rgb[1]
          flatColors[idx * 3 + 2] = rgb[2]
        })
      }

      gl.clearColor(0, 0, 0, p.transparent ? 0 : 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(u.uTime, elapsed)
      gl.uniform1f(u.uSpeed, p.speed)
      gl.uniform2f(u.uRot, Math.cos(rad), Math.sin(rad))
      gl.uniform1i(u.uColorCount, cachedColorCount)
      gl.uniform3fv(u.uColors, flatColors)
      gl.uniform1i(u.uTransparent, p.transparent ? 1 : 0)
      gl.uniform1f(u.uScale, p.scale)
      gl.uniform1f(u.uFrequency, p.frequency)
      gl.uniform1f(u.uWarpStrength, p.warpStrength)
      gl.uniform2f(u.uPointer, currentPointer.current.x, currentPointer.current.y)
      gl.uniform1f(u.uMouseInfluence, p.mouseInfluence)
      gl.uniform1f(u.uParallax, p.parallax)
      gl.uniform1f(u.uNoise, p.noise)
      gl.uniform1i(u.uIterations, p.iterations)
      gl.uniform1f(u.uIntensity, p.intensity)
      gl.uniform1f(u.uBandWidth, p.bandWidth)
      gl.drawArrays(gl.TRIANGLES, 0, 6)

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      io.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      parent.removeEventListener("pointermove", onPointerMove)
      if (ro) ro.disconnect()
      else window.removeEventListener("resize", resize)
      gl.deleteBuffer(buf)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      if (canvas.parentElement === el) el.removeChild(canvas)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className={`color-bends-container ${className}`}
      style={style}
    />
  )
}
