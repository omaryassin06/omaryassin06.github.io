"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

const FINE = "(pointer: fine)";
const REDUCE = "(prefers-reduced-motion: reduce)";

function subscribeMedia(onChange: () => void) {
  const fine = window.matchMedia(FINE);
  const reduce = window.matchMedia(REDUCE);
  fine.addEventListener("change", onChange);
  reduce.addEventListener("change", onChange);
  return () => {
    fine.removeEventListener("change", onChange);
    reduce.removeEventListener("change", onChange);
  };
}

function isEligible() {
  return window.matchMedia(FINE).matches && !window.matchMedia(REDUCE).matches;
}

/**
 * MetaLab-style circle cursor. Fine pointers only; never on touch devices.
 * Under prefers-reduced-motion the native cursor is left untouched.
 * White + difference blending so it inverts over any page theme or image.
 */
export function CustomCursor() {
  // false on the server and first client render, so no hydration mismatch.
  const enabled = useSyncExternalStore(subscribeMedia, isEligible, () => false);

  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);

  const mx = useMotionValue(-100);
  const my = useMotionValue(-100);
  const x = useSpring(mx, { stiffness: 2000, damping: 75, mass: 0.3 });
  const y = useSpring(my, { stiffness: 2000, damping: 75, mass: 0.3 });

  useEffect(() => {
    if (!enabled) return;

    document.documentElement.classList.add("custom-cursor");

    let shown = false;
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX);
      my.set(e.clientY);
      if (!shown) {
        shown = true;
        setVisible(true);
      }
    };
    const onOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      setHovering(!!target?.closest?.("a, button"));
    };
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);
    const onLeave = () => {
      shown = false;
      setVisible(false);
    };
    const onEnter = () => {
      shown = true;
      setVisible(true);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.documentElement.addEventListener("pointerenter", onEnter);

    return () => {
      document.documentElement.classList.remove("custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.documentElement.removeEventListener("pointerenter", onEnter);
    };
  }, [enabled, mx, my]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y }}
      className="pointer-events-none fixed top-0 left-0 z-[90] mix-blend-difference"
    >
      <motion.div
        animate={{
          scale: pressed ? 0.7 : hovering ? 2.4 : 1,
          opacity: visible ? 1 : 0,
        }}
        transition={{ type: "spring", stiffness: 380, damping: 26 }}
        className="h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
      />
    </motion.div>
  );
}
