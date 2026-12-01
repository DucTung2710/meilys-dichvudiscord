import * as React from "react"
import { Renderer, Program, Mesh, Triangle } from "ogl"

const VERTEX_SHADER = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision highp float;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 uv = gl_FragCoord.xy / res;
  vec2 p = (gl_FragCoord.xy - 0.5 * res) / min(res.x, res.y);

  // Subtle pointer influence
  p += (uMouse - 0.5) * 0.14;

  float t = uTime * 0.42;

  // Domain-warped flowing liquid silk waves
  vec2 q = vec2(
    fbm(p * 1.45 + vec2(t * 0.45, -t * 0.25)),
    fbm(p * 1.45 + vec2(-t * 0.35, t * 0.30) + vec2(5.2, 1.3))
  );

  vec2 r = vec2(
    fbm(p * 1.85 + 2.1 * q + vec2(t * 0.55, 1.7)),
    fbm(p * 1.85 + 2.1 * q + vec2(-t * 0.48, 8.3))
  );

  // Layered traveling ocean/silk wave crests
  float wave1 = sin(p.x * 2.4 + p.y * 1.2 + r.x * 3.8 + t * 1.35) * 0.5 + 0.5;
  float wave2 = sin(p.x * 1.7 - p.y * 2.1 + r.y * 3.4 - t * 1.05) * 0.5 + 0.5;
  float wave3 = fbm(p * 2.2 + r * 1.8 - vec2(t * 0.65, t * 0.25));

  // Crisp silk folds & glowing specular ridge lines
  float silkBody = smoothstep(0.18, 0.92, wave1 * 0.55 + wave2 * 0.45);
  float ridge1 = pow(1.0 - abs(wave1 - 0.52) * 2.0, 5.0);
  float ridge2 = pow(1.0 - abs(wave2 - 0.48) * 2.0, 6.0);
  float silkHighlight = clamp(ridge1 * 0.65 + ridge2 * 0.55, 0.0, 1.0);

  // Meilys Obsidian Aurora Silk palette: deep obsidian -> warm graphite -> muted champagne -> luminous silver-gold ridges
  vec3 colObsidian   = vec3(0.020, 0.020, 0.026);
  vec3 colGraphite   = vec3(0.115, 0.108, 0.128);
  vec3 colChampagne  = vec3(0.390, 0.340, 0.270);
  vec3 colSilverGold = vec3(0.894, 0.831, 0.718);

  vec3 col = mix(colObsidian, colGraphite, silkBody * 0.76);
  col = mix(col, colChampagne, smoothstep(0.38, 0.88, wave3) * 0.34);
  col += colSilverGold * silkHighlight * (0.24 + 0.20 * wave3);

  // Soft cinematic vignette so edges stay deep obsidian
  float dist = length(uv - vec2(0.5, 0.46));
  float vignette = smoothstep(0.95, 0.18, dist);
  col = mix(colObsidian, col, 0.42 + 0.58 * vignette);

  // Ultra-fine film grain to eliminate any 8-bit banding
  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.022;
  col += grain;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`

/**
 * 1B — Obsidian Aurora Silk (Real-Time 60fps WebGL Fluid Wave Shader)
 * Renders continuous, organic liquid-silk aurora waves directly on GPU via OGL.
 */
export function ObsidianAuroraBackdrop({
  contained = false,
  intensity = "normal",
}: {
  contained?: boolean
  intensity?: "normal" | "subtle"
}) {
  const containerRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: Renderer | null = null
    let rafId = 0
    let disposed = false

    try {
      renderer = new Renderer({
        dpr: 1,
        alpha: false,
        antialias: false,
        powerPreference: "low-power",
      })
    } catch {
      return
    }

    const gl = renderer.gl
    const canvas = gl.canvas as HTMLCanvasElement
    canvas.style.width = "100%"
    canvas.style.height = "100%"
    canvas.style.display = "block"
    container.appendChild(canvas)

    const geometry = new Triangle(gl)
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }

    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: [1, 1] },
        uMouse: { value: [0.5, 0.5] },
      },
    })

    const mesh = new Mesh(gl, { geometry, program })

    const SCALE = 0.32
    const resize = () => {
      if (!renderer || !container) return
      const w = Math.max(160, Math.floor((container.clientWidth || window.innerWidth) * SCALE))
      const h = Math.max(120, Math.floor((container.clientHeight || window.innerHeight) * SCALE))
      renderer.setSize(w, h)
      canvas.style.width = "100%"
      canvas.style.height = "100%"
      program.uniforms.uResolution.value = [gl.drawingBufferWidth, gl.drawingBufferHeight]
    }

    const onMouseMove = (e: MouseEvent) => {
      mouse.tx = e.clientX / Math.max(1, window.innerWidth)
      mouse.ty = 1.0 - e.clientY / Math.max(1, window.innerHeight)
    }

    resize()
    window.addEventListener("resize", resize, { passive: true })
    window.addEventListener("mousemove", onMouseMove, { passive: true })

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let lastTs = performance.now()
    let lastDraw = 0
    let elapsed = 12.0

    const loop = (now: number) => {
      if (disposed) return
      rafId = window.requestAnimationFrame(loop)
      if (document.hidden) {
        lastTs = now
        return
      }
      // Cap shader updates to ~30fps so scrolling & UI stay silky smooth with minimal GPU load
      if (now - lastDraw < 33) return
      lastDraw = now
      const dt = Math.min(0.06, (now - lastTs) / 1000)
      lastTs = now
      if (!reducedMotion) {
        elapsed += dt
      }
      mouse.x += (mouse.tx - mouse.x) * 0.08
      mouse.y += (mouse.ty - mouse.y) * 0.08
      program.uniforms.uTime.value = elapsed
      program.uniforms.uMouse.value = [mouse.x, mouse.y]
      renderer?.render({ scene: mesh })
    }

    rafId = window.requestAnimationFrame(loop)

    return () => {
      disposed = true
      window.cancelAnimationFrame(rafId)
      window.removeEventListener("resize", resize)
      window.removeEventListener("mousemove", onMouseMove)
      if (canvas.parentNode === container) {
        container.removeChild(canvas)
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    }
  }, [])

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`${contained ? "absolute" : "fixed"} pointer-events-none inset-0 z-0 overflow-hidden bg-[#06070b] ${
        intensity === "subtle" ? "opacity-75" : "opacity-100"
      }`}
    />
  )
}

export default ObsidianAuroraBackdrop
