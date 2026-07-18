"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { CaretLeftIcon, CaretRightIcon, XIcon } from "@phosphor-icons/react";
import { AmbientImage } from "@/components/ambient-image";
import { useSmoothScroll } from "@/components/smooth-scroll";
import { usePortalTransition } from "@/components/transition-provider";
import { assetPath } from "@/lib/asset-path";
import type { ProjectMedia, Theme } from "@/lib/data";

const ease = [0.16, 1, 0.3, 1] as const;

// After the auto-rise settles, the hero band keeps this much of the
// viewport: the picture stays pinned in the top half of the screen while
// the content owns the bottom half. Scrolling back up grows the band until
// the whole picture fills the viewport again.
const SETTLED_HERO_VISIBLE = 0.5;

/**
 * Themed wrapper for every dimension page: sets the page palette via CSS
 * variables, renders the full-bleed hero that the portal overlay hands off
 * to, and plays the shared entrance choreography. Entering a dimension
 * drops the visitor into the entire photo; a beat later the content rises
 * up on its own while the picture shrinks — in place — to a band across
 * the top half of the screen. Pages that omit `theme` follow the site's
 * adaptive light/dark tokens instead of a locked palette.
 */
export function PageShell({
  theme,
  image,
  media,
  heroFit,
  title,
  children,
}: {
  theme?: Theme;
  image: string;
  /** Optional hero carousel slides (photos/videos). When more than one is
   *  given, side arrows step through them and each step scrolls the page
   *  back up so the new slide is seen full screen. */
  media?: ProjectMedia[];
  /** Per-page hero fit: "full" always shows the entire photo (ambient
   *  blur fill), "cover" always crops, unset picks automatically. */
  heroFit?: "full" | "cover";
  title: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const { finishTransition, arriving } = usePortalTransition();
  const { scrollTo, onScroll } = useSmoothScroll();
  const heroRef = useRef<HTMLDivElement>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  const slides = media && media.length > 0 ? media : [{ image }];
  const [slide, setSlide] = useState(0);

  // Stepping the hero carousel also grows the band back to the full
  // viewport (the reverse of the auto-rise), so the incoming slide is
  // watched full screen rather than through the settled half-height band.
  const stepSlide = (direction: number) => {
    setSlide((current) => (current + direction + slides.length) % slides.length);
    scrollTo(0, { immediate: !!reduce });
  };
  // Frozen at mount: pages arriving under the portal overlay skip the hero
  // scale entrance, otherwise the overlay's exit crossfades over a hero
  // that is still zooming and the same image ghosts against itself.
  const [viaPortal] = useState(arriving);

  useEffect(() => {
    finishTransition();
  }, [finishTransition]);

  // The auto-rise: hold on the full photo, then bring the content up by
  // itself. Skipped if the visitor has already scrolled by the time the
  // hold ends — their hands are on the wheel, don't yank it.
  useEffect(() => {
    const rise = () => {
      if (window.scrollY > 2) return;
      // The hero fills the viewport, so the live viewport height stands in
      // whenever the measurement lands mid-layout (e.g. background tabs
      // report 0 and the rise would silently no-op).
      const heroHeight = heroRef.current?.offsetHeight || window.innerHeight;
      const target = Math.max(
        0,
        heroHeight - window.innerHeight * SETTLED_HERO_VISIBLE,
      );
      if (target === 0) return;
      scrollTo(target, { immediate: !!reduce });
    };
    // Reduced motion lands directly on the settled composition: one frame
    // after mount (past Next's own scroll reset), no animation; scrolling
    // up still reveals the whole image.
    if (reduce) {
      const id = requestAnimationFrame(rise);
      return () => cancelAnimationFrame(id);
    }
    // Portal arrivals hold just long enough for the overlay's exit fade to
    // finish (mount + ~400ms with the current provider timings); direct
    // loads give the hero zoom a moment to settle first.
    const id = setTimeout(rise, viaPortal ? 600 : 900);
    return () => clearTimeout(id);
  }, [reduce, viaPortal, scrollTo]);

  // Scroll-linked band: the image is pinned to the viewport top and its
  // height tracks the scroll position 1:1 — the photo shrinks in place as
  // the content rises over the fold, and grows back to fill the whole
  // viewport as the visitor scrolls up. Written straight to the style (no
  // React state) from the smooth-scroll subscription, which fires in the
  // same frame as each scroll write — a native scroll listener under
  // Lenis lags by a frame, which shows up as the band edge juddering
  // against the content during the fast part of the rise. (Touch scrolling
  // stays native/compositor-driven, so that path is inherently up to one
  // frame stale; downward scrolls self-mask via the sticky clamp, and
  // upward the band grows a frame late — bounded by the flick's per-frame
  // delta.) Below half a viewport the height clamps and the sticky
  // constraint scrolls the band away with the page.
  useEffect(() => {
    const spacer = heroRef.current;
    const band = bandRef.current;
    if (!spacer || !band) return;
    let lastHeight = 0;
    const apply = () => {
      const heroH = spacer.offsetHeight;
      if (!heroH) return;
      // Distance the spacer has scrolled past the viewport top, measured
      // from live layout so it can never drift from the painted position.
      // Rounded to whole px: sub-pixel deltas would defeat the dedupe and
      // relayout the band for movement nobody can see.
      const scrolled = Math.max(0, -spacer.getBoundingClientRect().top);
      const h = Math.round(
        Math.max(heroH * SETTLED_HERO_VISIBLE, heroH - scrolled),
      );
      if (h === lastHeight) return;
      lastHeight = h;
      band.style.height = `${h}px`;
    };
    apply();
    const unsubscribe = onScroll(apply);
    window.addEventListener("resize", apply);
    return () => {
      unsubscribe();
      window.removeEventListener("resize", apply);
    };
  }, [onScroll]);

  // Keep overscroll edges in the page's own color. Adaptive pages already
  // get this from the root tokens on body.
  useEffect(() => {
    if (!theme) return;
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = theme.bg;
    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, [theme]);

  const vars = theme
    ? ({
        "--background": theme.bg,
        "--foreground": theme.fg,
        "--muted": theme.muted,
        "--accent": theme.accent,
      } as CSSProperties)
    : undefined;

  return (
    <div
      style={vars}
      className="min-h-[100dvh] bg-background text-foreground"
    >
      <div className="fixed top-4 left-4 z-40 sm:top-6 sm:left-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-full border border-foreground/20 bg-background/70 px-4 py-2 text-sm backdrop-blur-md transition-colors duration-300 hover:border-foreground"
        >
          Close
          <XIcon size={14} weight="bold" />
        </Link>
      </div>
      {/* Spacer holds one viewport of scroll room; the band inside is the
          visible picture, pinned to the viewport top while the scroll
          handler above shrinks and grows it. svh, not dvh: neither element
          may reflow when mobile browser chrome collapses on the first touch
          scroll, or content below shifts against the scroll direction. At
          handoff (chrome expanded) svh and dvh are the same height, so the
          band still fills the viewport. No overflow-hidden on the spacer —
          that would turn it into the band's scroll container and unpin it;
          the band clips its own image instead. */}
      <div ref={heroRef} className="relative h-[100svh]">
        {/* contain: the band's scroll-linked height writes relayout and
            repaint only its own subtree, never the page around it. */}
        <div
          ref={bandRef}
          className="sticky top-0 h-[100svh] overflow-hidden [contain:layout_paint]"
        >
          <motion.div
            initial={reduce || viaPortal ? false : { scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.9, ease }}
            className="relative h-full w-full"
          >
            {/* measureRef: the crop-quality decision is judged against the
                constant-size spacer, not the shrinking band, so the fit
                can't flip modes mid-scroll. */}
            {slides.map((item, i) => (
              <div
                key={"image" in item ? item.image : item.video}
                className={`absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${
                  i === slide ? "opacity-100" : "opacity-0"
                }`}
              >
                {"image" in item ? (
                  <AmbientImage
                    src={item.image}
                    fit={heroFit}
                    measureRef={heroRef}
                    className="h-full w-full"
                  />
                ) : (
                  <HeroVideo
                    src={item.video}
                    poster={item.poster}
                    label={`${title} video`}
                    active={i === slide}
                  />
                )}
              </div>
            ))}
          </motion.div>
          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => stepSlide(-1)}
                aria-label="Previous hero slide"
                className="absolute top-1/2 left-3 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-sm transition-colors duration-300 hover:bg-black/55 sm:left-5"
              >
                <CaretLeftIcon size={18} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => stepSlide(1)}
                aria-label="Next hero slide"
                className="absolute top-1/2 right-3 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-sm transition-colors duration-300 hover:bg-black/55 sm:right-5"
              >
                <CaretRightIcon size={18} weight="bold" />
              </button>
            </>
          )}
        </div>
      </div>
      {/* Everything below starts under the fold, so entrances ride the
          auto-rise: each block plays as the scroll carries it into view.
          The children wrapper fades without translating: a transformed
          ancestor would skew GSAP pin measurements on the hobbies pan and
          become the containing block for its position:fixed pinning. */}
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
        {/* whileInView lives on the h1, not the sliding span: the span
            starts fully clipped by the overflow-hidden line mask, and a
            fully-clipped element never intersects the viewport, so it
            would never trigger and the title would stay invisible. The
            variant propagates from the h1 to the span. */}
        <motion.h1
          className="mt-10 max-w-[14ch] text-[clamp(2.5rem,6vw,4.5rem)] font-medium tracking-tighter md:mt-14"
          initial={reduce ? false : "hidden"}
          whileInView="visible"
          viewport={{ once: true }}
        >
          <span className="block overflow-hidden pb-[0.08em]">
            <motion.span
              className="block leading-[1.02]"
              variants={{
                hidden: { y: "110%" },
                visible: {
                  y: 0,
                  transition: { duration: 0.7, delay: 0.05, ease },
                },
              }}
            >
              {title}
            </motion.span>
          </span>
        </motion.h1>
      </div>
      <motion.div
        initial={reduce ? false : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.15, ease }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Video hero slide with the same ambient treatment the photo heroes get: a
 * blurred, oversized copy of the video fills the frame while the real one
 * sits contained in the middle, so a portrait clip survives the wide hero
 * without a destructive crop. Plays only while its slide is showing; under
 * reduced motion it becomes a user-controlled player.
 */
function HeroVideo({
  src,
  poster,
  label,
  active,
}: {
  src: string;
  poster?: string;
  label: string;
  active: boolean;
}) {
  const resolvedSrc = assetPath(src);
  const resolvedPoster = poster ? assetPath(poster) : undefined;
  const front = useRef<HTMLVideoElement>(null);
  const back = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    for (const ref of [front, back]) {
      const video = ref.current;
      if (!video) continue;
      // The blurred backdrop is display:none below lg — playing it there
      // would decode a second full stream nobody sees.
      const displayed = getComputedStyle(video).display !== "none";
      if (active && !reduce && displayed) void video.play().catch(() => {});
      else video.pause();
    }
  }, [active, reduce]);

  if (reduce) {
    return (
      <video
        src={resolvedSrc}
        poster={resolvedPoster}
        controls
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={label}
        className="absolute inset-0 h-full w-full bg-black object-contain"
      />
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* The blurred backdrop is desktop-only: a full-viewport video
          re-filtered through blur every frame is the single most expensive
          surface in the app, and phones (where Safari kills over-budget
          pages) letterbox against the page's own theme color instead.
          preload waits for the slide to be active — play() re-triggers
          buffering on demand, so an inactive slide holds no media buffers
          for a multi-MB clip. */}
      <video
        ref={back}
        src={resolvedSrc}
        muted
        loop
        playsInline
        disablePictureInPicture
        preload={active ? "auto" : "metadata"}
        aria-hidden
        className="absolute inset-0 hidden h-full w-full scale-110 object-cover blur-[64px] saturate-[1.2] lg:block"
      />
      <video
        ref={front}
        src={resolvedSrc}
        poster={resolvedPoster}
        muted
        loop
        playsInline
        disablePictureInPicture
        preload={active ? "auto" : "metadata"}
        aria-label={label}
        className="absolute inset-0 h-full w-full object-contain"
      />
    </div>
  );
}
