"use client";

import { useEffect, useRef } from "react";
import { usePortalTransition } from "@/components/transition-provider";

type Dot = {
  bx: number; // base position
  by: number;
  ox: number; // spring offset from base
  oy: number;
  vx: number;
  vy: number;
  scale: number;
  hue: number; // angle around viewport center, degrees
  alpha: number; // vignette strength, 0 at content, up toward edges
};

const SPACING = 28;
const INNER = 0.6; // fraction of the half-viewport where the fade begins
const INFLUENCE = 110; // pointer influence radius, px
const PUSH = 0.9; // disperse impulse strength
const SPRING = 0.06; // pull back to base
const DAMPING = 0.78; // heavier damping: settle smoothly, no wobble
const MAX_ALPHA = 0.55;
const DRIFT_DEG_PER_SEC = 4; // slow hue rotation, ~90s per full cycle

function buildDots(width: number, height: number): Dot[] {
  const dots: Dot[] = [];
  const cx = width / 2;
  const cy = height / 2;
  for (let x = SPACING / 2; x < width; x += SPACING) {
    for (let y = SPACING / 2; y < height; y += SPACING) {
      const dx = (x - cx) / cx;
      const dy = (y - cy) / cy;
      // Rounded-rectangle falloff: dots frame the content on all sides and
      // fade to nothing as they approach it.
      const cheb = Math.max(Math.abs(dx), Math.abs(dy));
      const ellip = Math.sqrt(dx * dx + dy * dy);
      const nd = cheb * 0.65 + ellip * 0.35;
      const alpha = Math.min(1, Math.max(0, (nd - INNER) / (1 - INNER)));
      if (alpha <= 0.02) continue;
      dots.push({
        bx: x,
        by: y,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
        scale: 1,
        hue: (Math.atan2(y - cy, x - cx) * 180) / Math.PI,
        alpha: alpha * MAX_ALPHA,
      });
    }
  }
  return dots;
}

/**
 * Ambient rainbow dot vignette for the hub: a 360-degree frame of dots that
 * fades toward the content and disperses away from the cursor. Pure canvas,
 * pointer state lives in refs, never in React state.
 */
export function DotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { arriving } = usePortalTransition();
  const loopRef = useRef<{ start: () => void; stop: () => void } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots: Dot[] = [];
    let raf = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: -9999, y: -9999, active: false };
    const start = performance.now();

    const draw = (drift: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const dot of dots) {
        const r = 1.7 * dot.scale;
        ctx.globalAlpha = Math.min(0.8, dot.alpha * (0.6 + 0.4 * dot.scale));
        ctx.fillStyle = `hsl(${dot.hue + drift} 68% 55%)`;
        ctx.beginPath();
        ctx.arc(dot.bx + dot.ox, dot.by + dot.oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const step = () => {
      const drift = ((performance.now() - start) / 1000) * DRIFT_DEG_PER_SEC;
      for (const dot of dots) {
        let near = 0;
        if (pointer.active) {
          const px = dot.bx + dot.ox - pointer.x;
          const py = dot.by + dot.oy - pointer.y;
          const dist = Math.hypot(px, py);
          if (dist < INFLUENCE && dist > 0.001) {
            near = 1 - dist / INFLUENCE;
            dot.vx += (px / dist) * near * PUSH;
            dot.vy += (py / dist) * near * PUSH;
          }
        }
        dot.vx = (dot.vx - dot.ox * SPRING) * DAMPING;
        dot.vy = (dot.vy - dot.oy * SPRING) * DAMPING;
        dot.ox += dot.vx;
        dot.oy += dot.vy;
        const targetScale = 1 + near * 0.5;
        dot.scale += (targetScale - dot.scale) * 0.1;
      }
      draw(drift);
      raf = requestAnimationFrame(step);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = buildDots(width, height);
      // Paint immediately so the field exists before the first animation frame.
      draw(0);
    };

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };

    // During live resizes the whole grid re-derives from the viewport, which
    // reads as chaotic teleporting. Fade the field out while the window is
    // being dragged and rebuild once it settles.
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (window.innerWidth === width && window.innerHeight === height) return;
      canvas.style.opacity = "0";
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        resize();
        canvas.style.opacity = "1";
      }, 200);
    };

    resize();
    // ResizeObserver instead of the window resize event: it also catches
    // zoom, orientation, and emulated viewport changes.
    const observer = new ResizeObserver(onResize);
    observer.observe(canvas);

    // Loop control lives behind a ref so the pause effect below can stop
    // the spring/draw work while the portal overlay covers the hub — those
    // are exactly the frames the clip-path expansion needs headroom on.
    // (Hidden tabs need no listener: browsers suspend rAF there already.)
    const startLoop = () => {
      if (reduce || raf) return;
      raf = requestAnimationFrame(step);
    };
    const stopLoop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    loopRef.current = { start: startLoop, stop: stopLoop };

    if (!reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      startLoop();
    }

    return () => {
      loopRef.current = null;
      stopLoop();
      if (settleTimer) clearTimeout(settleTimer);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Freeze under the overlay, resume when it clears (Back/forward lands on
  // the still-mounted hub). The last painted frame simply persists.
  useEffect(() => {
    const loop = loopRef.current;
    if (!loop) return;
    if (arriving) loop.stop();
    else loop.start();
  }, [arriving]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full transition-opacity duration-500 ease-out"
    />
  );
}
