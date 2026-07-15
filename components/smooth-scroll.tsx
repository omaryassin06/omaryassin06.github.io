"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Layout effect on the client, plain effect during SSR rendering.
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

type ScrollApi = {
  /** Programmatic scroll that rides Lenis when it's driving the page, so
   *  it glides instead of fighting the smoothed scroll. Falls back to
   *  native scrolling when Lenis is off (reduced motion). */
  scrollTo: (y: number, opts?: { immediate?: boolean }) => void;
  /**
   * Scroll-position subscription for scroll-linked UI. Fires from Lenis's
   * own scroll callback — synchronously after it writes the frame's scroll
   * position, before paint — so subscribers never lag the scroll by a
   * frame the way a native scroll listener does under Lenis (the browser
   * dispatches that event on the NEXT frame, which reads as jitter on
   * anything geometry-locked to the scroll). Returns an unsubscribe.
   */
  onScroll: (cb: () => void) => () => void;
};

const ScrollContext = createContext<ScrollApi>({
  scrollTo: (y, opts) =>
    window.scrollTo({ top: y, behavior: opts?.immediate ? "auto" : "smooth" }),
  onScroll: (cb) => {
    window.addEventListener("scroll", cb, { passive: true });
    return () => window.removeEventListener("scroll", cb);
  },
});

export function useSmoothScroll() {
  return useContext(ScrollContext);
}

export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const subscribers = useRef(new Set<() => void>());
  const pathname = usePathname();

  useEffect(() => {
    const notify = () => subscribers.current.forEach((cb) => cb());

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // No Lenis: native scroll events are frame-aligned on their own.
      window.addEventListener("scroll", notify, { passive: true });
      return () => window.removeEventListener("scroll", notify);
    }

    const lenis = new Lenis({
      lerp: 0.12,
      anchors: { offset: -80 },
    });
    lenisRef.current = lenis;

    // Lenis emits this synchronously after writing each frame's scroll
    // position (animated and native alike), so scroll-linked subscribers
    // update in the same frame as the scroll itself.
    lenis.on("scroll", ScrollTrigger.update);
    lenis.on("scroll", notify);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Back/Forward/swipe must keep the browser's own scroll restoration;
  // only pushes land at the top. popstate fires before React commits the
  // new route, so the flag is always set before the layout effect below
  // consumes it. Recording the destination pathname (already updated when
  // popstate fires) keeps a hash-only traversal from leaking the flag
  // into a later push.
  const poppedTo = useRef<string | null>(null);
  useEffect(() => {
    const onPop = () => {
      poppedTo.current = window.location.pathname;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Land at the top of each dimension instantly on route change. Runs in
  // the layout phase so it lands in the same commit as Next's own scroll
  // reset — before the next Lenis raf tick can re-apply an in-flight
  // auto-rise animation from the previous page to this one.
  useIsomorphicLayoutEffect(() => {
    const isTraversal = poppedTo.current === pathname;
    poppedTo.current = null;
    const lenis = lenisRef.current;
    if (!lenis) return;
    // Always reset: it stops a just-armed rise animation unconditionally
    // (scrollTo(0) alone early-returns when targetScroll is already 0) and
    // syncs Lenis to the actual — possibly browser-restored — scroll
    // position. Lenis only types reset() private.
    (lenis as unknown as { reset: () => void }).reset();
    if (!isTraversal) lenis.scrollTo(0, { immediate: true });
  }, [pathname]);

  const scrollTo = useCallback(
    (y: number, opts?: { immediate?: boolean }) => {
      const lenis = lenisRef.current;
      if (!lenis) {
        window.scrollTo({
          top: y,
          behavior: opts?.immediate ? "auto" : "smooth",
        });
        return;
      }
      // Lenis clamps targets to its cached document height, which goes
      // stale in hidden tabs (ResizeObserver delivery is tied to rendering
      // frames) — a rise fired after a background-tab navigation would be
      // clamped to 0 and silently dropped. resize() re-measures
      // synchronously and is harmless when already fresh.
      lenis.resize();
      if (opts?.immediate) {
        lenis.scrollTo(y, { immediate: true });
        return;
      }
      // Ease-in-out: the rise must gather speed from a standstill — an
      // ease-out curve launches at max velocity and reads as a jolt.
      lenis.scrollTo(y, {
        duration: 1,
        easing: (t: number) =>
          t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
      });
    },
    [],
  );

  const onScroll = useCallback((cb: () => void) => {
    subscribers.current.add(cb);
    return () => {
      subscribers.current.delete(cb);
    };
  }, []);

  return (
    <ScrollContext.Provider value={{ scrollTo, onScroll }}>
      {children}
    </ScrollContext.Provider>
  );
}
