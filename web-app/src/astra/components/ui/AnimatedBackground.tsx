
import { useEffect, useRef } from "react";

interface AnimatedBackgroundProps {
  /** Optional local or remote MP4/WebM background video (e.g., "/bg.mp4"). */
  videoSrc?: string;
}

interface BgStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  depth: number;
  phase: number;
  twinkleSpeed: number;
}

interface ConstellationNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  major: boolean;
  phase: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

export function AnimatedBackground({ videoSrc }: AnimatedBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (videoSrc) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let animationId = 0;
    let time = 0;
    let nextMeteorTimer = 0.8;

    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    const bgStars: BgStar[] = Array.from({ length: 84 }, (_, idx) => {
      const depth = 0.2 + (idx % 6) * 0.16;
      return {
        x: Math.random(),
        y: Math.random(),
        vx: (0.004 + depth * 0.009) * (idx % 2 === 0 ? 1 : 0.7),
        vy: -(0.005 + depth * 0.012),
        radius: 0.55 + depth * 1.1,
        depth,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.2 + Math.random() * 2.1,
      };
    });

    const constellationNodes: ConstellationNode[] = Array.from(
      { length: 24 },
      (_, idx) => ({
        x: 0.05 + Math.random() * 0.9,
        y: 0.06 + Math.random() * 0.86,
        vx: (Math.random() - 0.5) * 0.02,
        vy: (Math.random() - 0.5) * 0.015,
        major: idx % 4 === 0,
        phase: Math.random() * Math.PI * 2,
      })
    );

    const meteors: ShootingStar[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawDiamondSparkle = (
      px: number,
      py: number,
      size: number,
      alpha: number
    ) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.24, -size * 0.24);
      ctx.lineTo(size, 0);
      ctx.lineTo(size * 0.24, size * 0.24);
      ctx.lineTo(0, size);
      ctx.lineTo(-size * 0.24, size * 0.24);
      ctx.lineTo(-size, 0);
      ctx.lineTo(-size * 0.24, -size * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const spawnMeteor = () => {
      const rightSide = Math.random() > 0.3;
      meteors.push({
        x: rightSide
          ? width * (0.4 + Math.random() * 0.58)
          : width * (0.2 + Math.random() * 0.4),
        y: height * (0.03 + Math.random() * 0.36),
        vx: -(520 + Math.random() * 260),
        vy: 250 + Math.random() * 140,
        length: 110 + Math.random() * 85,
        life: 0,
        maxLife: 0.78 + Math.random() * 0.42,
      });
    };

    const renderFrame = (dt: number, animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      if (animate) {
        pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * 0.05;
        pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * 0.05;
      }

      // Layer 1: Parallax drifting starfield
      for (const s of bgStars) {
        if (animate) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.x > 1.02) s.x = -0.02;
          if (s.x < -0.02) s.x = 1.02;
          if (s.y < -0.02) s.y = 1.02;
          if (s.y > 1.02) s.y = -0.02;
        }

        const twinkle =
          0.42 + 0.5 * (0.5 + 0.5 * Math.sin(time * s.twinkleSpeed + s.phase));
        const px = s.x * width + pointerSmooth.x * s.depth * 16;
        const py = s.y * height + pointerSmooth.y * s.depth * 16;

        ctx.beginPath();
        ctx.arc(px, py, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(twinkle * (0.35 + s.depth * 0.55)).toFixed(3)})`;
        ctx.fill();
      }

      // Layer 2: Dynamic silver constellations
      const maxDist = Math.min(240, Math.max(150, width * 0.17));
      const positions: Array<{
        px: number;
        py: number;
        major: boolean;
        phase: number;
      }> = [];

      for (const node of constellationNodes) {
        if (animate) {
          node.x += node.vx * dt;
          node.y += node.vy * dt;
          if (node.x < 0.04 || node.x > 0.96) node.vx *= -1;
          if (node.y < 0.05 || node.y > 0.94) node.vy *= -1;
          node.x = Math.min(0.96, Math.max(0.04, node.x));
          node.y = Math.min(0.94, Math.max(0.05, node.y));
        }

        positions.push({
          px: node.x * width + pointerSmooth.x * 24,
          py: node.y * height + pointerSmooth.y * 24,
          major: node.major,
          phase: node.phase,
        });
      }

      ctx.lineWidth = 0.8;
      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const dx = positions[i].px - positions[j].px;
          const dy = positions[i].py - positions[j].py;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const strength = 1 - dist / maxDist;
            ctx.strokeStyle = `rgba(255, 255, 255, ${(strength * 0.25).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(positions[i].px, positions[i].py);
            ctx.lineTo(positions[j].px, positions[j].py);
            ctx.stroke();
          }
        }
      }

      for (const pos of positions) {
        const pulse = 0.72 + 0.28 * Math.sin(time * 1.5 + pos.phase);
        if (pos.major) {
          drawDiamondSparkle(pos.px, pos.py, 5.5, 0.9 * pulse);
        } else {
          ctx.beginPath();
          ctx.arc(pos.px, pos.py, 1.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.82 * pulse).toFixed(3)})`;
          ctx.fill();
        }
      }

      // Layer 3: Frequent crisp diagonal meteors
      if (animate) {
        nextMeteorTimer -= dt;
        if (nextMeteorTimer <= 0) {
          spawnMeteor();
          nextMeteorTimer = 1.6 + Math.random() * 2.0;
        }

        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.life += dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;

          const progress = m.life / m.maxLife;
          if (progress >= 1) {
            meteors.splice(i, 1);
            continue;
          }

          const fade = Math.sin(progress * Math.PI);
          const speed = Math.hypot(m.vx, m.vy);
          const tailX = m.x - (m.vx / speed) * m.length;
          const tailY = m.y - (m.vy / speed) * m.length;

          const grad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
          grad.addColorStop(0, "rgba(255, 255, 255, 0)");
          grad.addColorStop(
            0.65,
            `rgba(255, 255, 255, ${(0.4 * fade).toFixed(3)})`
          );
          grad.addColorStop(
            1,
            `rgba(255, 255, 255, ${(0.95 * fade).toFixed(3)})`
          );

          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${fade.toFixed(3)})`;
          ctx.fill();
        }
      }
    };

    let lastNow = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - lastNow) * 0.001, 0.05);
      lastNow = now;
      time += dt;
      renderFrame(dt, true);
      animationId = window.requestAnimationFrame(loop);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      pointerTarget.x = e.clientX / w - 0.5;
      pointerTarget.y = e.clientY / h - 0.5;
    };

    const handleMotionChange = () => {
      window.cancelAnimationFrame(animationId);
      if (motionQuery.matches) {
        renderFrame(0, false);
      } else {
        lastNow = performance.now();
        animationId = window.requestAnimationFrame(loop);
      }
    };

    resize();
    if (motionQuery.matches) {
      renderFrame(0, false);
    } else {
      animationId = window.requestAnimationFrame(loop);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      window.cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, [videoSrc]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[#050507]"
    >
      {videoSrc ? (
        <video
          autoPlay
          muted
          loop
          playsInline
          className="h-full w-full object-cover opacity-35 grayscale"
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      ) : (
        <>
          {/* Volumetric Overhead Silver-Slate Spotlight Beams */}
          <div
            className="animate-spotlight absolute left-1/2 top-[-12%] h-[68vh] w-[90vw] max-w-5xl"
            style={{
              background:
                "conic-gradient(from 154deg at 50% 0%, transparent 0deg, rgba(226,232,240,0.06) 14deg, rgba(255,255,255,0.22) 26deg, rgba(226,232,240,0.07) 38deg, transparent 54deg)",
              maskImage:
                "radial-gradient(ellipse 75% 88% at 50% 0%, black 20%, transparent 90%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 75% 88% at 50% 0%, black 20%, transparent 90%)",
            }}
          />

          {/* Soft Top Ambient Halo */}
          <div
            className="absolute inset-x-0 top-0 h-[46vh]"
            style={{
              background:
                "radial-gradient(ellipse 52% 65% at 50% 0%, rgba(255,255,255,0.16) 0%, rgba(148,163,184,0.05) 48%, transparent 80%)",
            }}
          />

          {/* Illuminated 3D Perspective Floor Grid */}
          <div
            className="absolute inset-x-0 bottom-[-10%] h-[42vh] overflow-hidden opacity-[0.22]"
            style={{
              maskImage:
                "radial-gradient(ellipse 68% 78% at 50% 70%, black 15%, transparent 82%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 68% 78% at 50% 70%, black 15%, transparent 82%)",
            }}
          >
            <div
              className="mx-auto h-[160%] w-[140%] -ml-[20%]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(255,255,255,0.32) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.32) 1px, transparent 1px)",
                backgroundSize: "52px 52px",
                transform: "perspective(520px) rotateX(62deg)",
                transformOrigin: "50% 20%",
              }}
            />
          </div>

          {/* 2D Canvas Starfield + Dynamic Constellations + Shooting Stars */}
          <canvas ref={canvasRef} className="relative block h-full w-full" />
        </>
      )}

      {/* Subtle Vignette for Razor-Sharp Contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 38%, transparent 22%, rgba(5,5,7,0.44) 76%, rgba(5,5,7,0.88) 100%)",
        }}
      />
    </div>
  );
}
