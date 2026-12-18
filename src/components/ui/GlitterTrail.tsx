import React, { useEffect, useRef } from 'react';
import {
  GLITTER_LENGTH_MS,
  GLITTER_SIZE_PX,
  getGlitterPrefs,
  glitterPalette,
  useGlitterPrefs,
} from '../../state/glitterPrefs';
import { playGlitterSparkle, unlockGlitterAudio } from '../../lib/audio/glitterSound';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  star: boolean;
  phase: number;
}

const MAX_PARTICLES = 450;

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

/**
 * Full-screen, click-through canvas that draws a sparkle trail behind the cursor.
 * Only runs its animation loop while sparkles are visible, so it costs nothing when idle.
 */
export function GlitterTrail() {
  const prefs = useGlitterPrefs();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: Particle[] = [];
    let last: { x: number; y: number } | null = null;
    let soundDistAccum = 0;
    let raf = 0;
    let lastFrame = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const frame = (now: number) => {
      const dt = Math.min(48, now - (lastFrame || now));
      lastFrame = now;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += 0.00004 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const t = p.age / p.life;
        const twinkle = 0.65 + 0.35 * Math.sin(p.age * 0.03 + p.phase);
        const alpha = Math.pow(1 - t, 1.3) * twinkle;
        const r = p.size * (1 - t * 0.55);

        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        if (p.star) {
          drawStar(ctx, p.x, p.y, r * 1.9);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (particles.length > 0) {
        raf = requestAnimationFrame(frame);
      } else {
        raf = 0;
        lastFrame = 0;
      }
    };

    const ensureLoop = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const spawn = (x: number, y: number) => {
      const cfg = getGlitterPrefs();
      const palette = glitterPalette(cfg);
      const size = GLITTER_SIZE_PX[cfg.thickness];
      const baseLife = GLITTER_LENGTH_MS[cfg.length];
      const count = cfg.thickness === 'thick' ? 2 : 1;

      for (let i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        const spread = size.max * 1.6;
        particles.push({
          x: x + (Math.random() - 0.5) * spread,
          y: y + (Math.random() - 0.5) * spread,
          vx: (Math.random() - 0.5) * 0.03,
          vy: (Math.random() - 0.3) * 0.025,
          age: 0,
          life: baseLife * (0.65 + Math.random() * 0.45),
          size: size.min + Math.random() * (size.max - size.min),
          color: palette[Math.floor(Math.random() * palette.length)],
          star: Math.random() < 0.45,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const onMove = (e: PointerEvent) => {
      // Mouse and Apple Pencil hover only; finger touches stay free for scrolling and editing.
      if (e.pointerType === 'touch') return;
      const cfg = getGlitterPrefs();
      if (!cfg.enabled) {
        last = null;
        return;
      }
      const x = e.clientX;
      const y = e.clientY;
      if (last) {
        const dx = x - last.x;
        const dy = y - last.y;
        const dist = Math.hypot(dx, dy);
        const spacing = GLITTER_SIZE_PX[cfg.thickness].spacing;
        if (dist < spacing) return;
        if (dist > 240) {
          spawn(x, y);
        } else {
          const steps = Math.floor(dist / spacing);
          for (let s = 1; s <= steps; s++) {
            spawn(last.x + (dx * s) / steps, last.y + (dy * s) / steps);
          }
        }
        if (cfg.soundEnabled) {
          soundDistAccum += dist;
          if (soundDistAccum >= 32) {
            soundDistAccum = 0;
            playGlitterSparkle({
              volume: cfg.soundVolume,
              xRatio: x / Math.max(1, window.innerWidth),
              speed: dist,
              thickness: cfg.thickness,
            });
          }
        }
      } else {
        spawn(x, y);
      }
      last = { x, y };
      ensureLoop();
    };

    const onLeave = () => {
      last = null;
      soundDistAccum = 0;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('resize', resize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Clear any leftover sparkles immediately when the trail is switched off.
  useEffect(() => {
    if (!prefs.enabled) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [prefs.enabled]);

  // Unlock browser Web Audio on the first user gesture when glitter sound is enabled across reloads.
  useEffect(() => {
    if (!prefs.enabled || !prefs.soundEnabled) return;
    const unlock = () => {
      unlockGlitterAudio();
    };
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [prefs.enabled, prefs.soundEnabled]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] w-screen h-screen"
    />
  );
}
