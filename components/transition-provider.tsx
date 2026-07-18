"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AmbientImage } from "@/components/ambient-image";
import { assetPath } from "@/lib/asset-path";

type Payload = {
  rect: DOMRect;
  image: string;
  bg: string;
  href: string;
  /** Destination hero's fit override; the overlay replica must match the
   *  destination or the handoff pops. */
  heroFit?: "full" | "cover";
  /** The hub preview's cover-crop position; the ghost must match the card
   *  it replaces or the first frame jumps to a different slice of the
   *  photo. The destination replica ignores it. */
  previewPosition?: string;
  /** True only when the clicked element itself displays the destination
   *  photo (the hub's portal card), so the first clipped frame replicates
   *  what was on screen. Text links skip it — a photo sliver popping over
   *  link text reads as a glitch. */
  ghost?: boolean;
};

/**
 * "idle": no overlay. "expanding": clip-path grows from the portal rect to
 * full screen. "holding": route push issued, overlay covers the swap until
 * the destination PageShell mounts and calls finishTransition.
 */
type Phase = "idle" | "expanding" | "holding";

// ─── Timing chain ────────────────────────────────────────────────────────
// These interlock; move them together.
// The clip-path expansion is the root of the chain.
const EXPAND_S = 0.6;
const EXPAND_EASE = [0.83, 0, 0.17, 1] as const;
// Push fallback for when onAnimationComplete never fires (throttled
// background tabs). Must exceed EXPAND_S * 1000 by a safe margin.
const FALLBACK_COMMIT_MS = 850;
// Overlay exit fade: fully gone ≈ destination mount + delay + duration.
// PageShell's portal-arrival hold must outlast that sum.
const EXIT_FADE_S = 0.3;
const EXIT_DELAY_S = 0.08;
// Ghost card dissolve; must finish before the expand reveals the replica.
const GHOST_FADE_S = 0.3;
// Post-commit grace for destinations without a PageShell.
const HOLD_GRACE_MS = 600;
// Absolute backstop for pushes that never commit at all.
const COMMIT_BACKSTOP_MS = 8000;

const TransitionContext = createContext<{
  openPortal: (payload: Payload) => void;
  finishTransition: () => void;
  /** True while the portal overlay covers the screen; pages mounting under
   *  it skip their own hero entrance so the handoff doesn't double up. */
  arriving: boolean;
}>({
  openPortal: () => {},
  finishTransition: () => {},
  arriving: false,
});

export function usePortalTransition() {
  return useContext(TransitionContext);
}

function rectToClip(rect: DOMRect) {
  const right = Math.max(0, window.innerWidth - rect.right);
  const bottom = Math.max(0, window.innerHeight - rect.bottom);
  return `inset(${rect.top}px ${right}px ${bottom}px ${rect.left}px round 24px)`;
}

export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [payload, setPayload] = useState<Payload | null>(null);
  const committed = useRef(false);
  // Where the push started from, so the effect below can tell when the
  // destination route has actually committed.
  const pushedFrom = useRef<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  // Push the route exactly once per transition, whether the expand animation
  // completed or the guard timer fired first (e.g. background tab). The
  // long backstop only covers pushes that never commit at all; a fixed
  // short guard here would race slow navigations and drop the overlay onto
  // the still-mounted source page.
  const commit = useCallback(
    (href: string) => {
      if (committed.current) return;
      committed.current = true;
      pushedFrom.current = pathname;
      setPhase("holding");
      router.push(href);
      timers.current.push(
        setTimeout(
          () => setPhase((c) => (c === "holding" ? "idle" : c)),
          COMMIT_BACKSTOP_MS,
        ),
      );
    },
    [router, pathname],
  );

  // The destination normally ends the transition itself (PageShell calls
  // finishTransition on mount, before this runs). Once the route has
  // committed, give a destination without a PageShell a short grace period
  // and then drop the overlay.
  useEffect(() => {
    if (phase !== "holding" || pathname === pushedFrom.current) return;
    const id = setTimeout(
      () => setPhase((c) => (c === "holding" ? "idle" : c)),
      HOLD_GRACE_MS,
    );
    return () => clearTimeout(id);
  }, [phase, pathname]);

  // A real history traversal (Back/Forward/swipe) while the overlay is up
  // must win: disarm the pending push so it can't shove the visitor back
  // into the dimension they just left, and drop the overlay over the
  // restored page. Next's own pushes never fire popstate.
  useEffect(() => {
    if (phase === "idle") return;
    const onPop = () => {
      committed.current = true;
      timers.current.forEach(clearTimeout);
      timers.current = [];
      setPhase("idle");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [phase]);

  const openPortal = useCallback(
    (p: Payload) => {
      if (reduce) {
        router.push(p.href);
        return;
      }
      committed.current = false;
      clearTimers();
      setPayload(p);
      setPhase("expanding");
      timers.current.push(setTimeout(() => commit(p.href), FALLBACK_COMMIT_MS));
    },
    [reduce, router, commit],
  );

  const finishTransition = useCallback(() => {
    setPhase((current) => (current === "holding" ? "idle" : current));
  }, []);

  useEffect(() => clearTimers, []);

  return (
    <TransitionContext.Provider
      value={{ openPortal, finishTransition, arriving: phase !== "idle" }}
    >
      {children}
      <AnimatePresence>
        {phase !== "idle" && payload && (
          <motion.div
            key="portal-overlay"
            className="fixed inset-0 z-[70]"
            style={{ backgroundColor: payload.bg }}
            initial={{ clipPath: rectToClip(payload.rect) }}
            animate={{ clipPath: "inset(0px 0px 0px 0px round 0px)" }}
            exit={{
              opacity: 0,
              transition: {
                duration: EXIT_FADE_S,
                ease: "easeOut",
                delay: EXIT_DELAY_S,
              },
            }}
            transition={{ duration: EXPAND_S, ease: EXPAND_EASE }}
            onAnimationComplete={() => commit(payload.href)}
          >
            {/* Replica of the destination PageShell hero band so the
                expansion lands the visitor inside the entire image and the
                overlay-to-page fade is a seamless handoff instead of a
                re-composition. svh to match the band exactly: with mobile
                chrome collapsed dvh runs taller, and the overlay's own
                background color already fills the strip below in the
                destination page's surface. */}
            <div className="h-[100svh]">
              <AmbientImage
                src={payload.image}
                fit={payload.heroFit}
                className="h-full w-full"
              />
            </div>
            {/* Ghost of the clicked card: the first clipped frame matches
                exactly what was on screen, then it dissolves into the
                replica as the expansion reveals it. Only rendered when the
                clicked element actually displayed the photo. */}
            {payload.ghost && (
              <motion.img
                src={assetPath(payload.image)}
                alt=""
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: GHOST_FADE_S, ease: "easeOut" }}
                className="absolute rounded-3xl object-cover"
                style={{
                  top: payload.rect.top,
                  left: payload.rect.left,
                  width: payload.rect.width,
                  height: payload.rect.height,
                  objectPosition: payload.previewPosition,
                }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </TransitionContext.Provider>
  );
}
