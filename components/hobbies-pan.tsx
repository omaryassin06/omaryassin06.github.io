"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "motion/react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { hobbies, hobbyImage, type Hobby, type HobbySlide } from "@/lib/data";
import { useSmoothScroll } from "@/components/smooth-scroll";
import { assetPath } from "@/lib/asset-path";

gsap.registerPlugin(ScrollTrigger);

// Pin length in loops of the card row. Practically infinite (tens of
// thousands of scroll px); if someone does exhaust it, LAPS * lap ≡ 0
// (mod lap) so the runout lands on the natural card arrangement and the
// section simply unpins forward.
const LAPS = 24;

/**
 * Pinned section: vertical scroll drives an endless horizontal walk
 * through the hobby panels. Scrolling down loops the four cards forever —
 * each card recycles from the left edge back to the right end of the row.
 * Scrolling up is asymmetric: any whole laps already traveled are
 * teleported away (a scroll jump by a multiple of the lap width, which the
 * modulo positioning renders pixel-identically), so the rewind reaches the
 * first card within one lap and then the pin releases into the page.
 * Collapses to a static vertical stack under reduced motion.
 */
export function HobbiesPan({ showIntro = true }: { showIntro?: boolean }) {
  const wrap = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { shiftBy } = useSmoothScroll();

  useEffect(() => {
    if (reduce || !wrap.current || !track.current) return;
    const trackEl = track.current;
    const ctx = gsap.context(() => {
      const cards = Array.from(trackEl.children) as HTMLElement[];
      if (cards.length < 2) return;
      const setters = cards.map((card) => gsap.quickSetter(card, "x", "px"));
      let baseX: number[] = [];
      let span = 0;
      let lap = 0;
      let lastScroll = 0;
      let teleporting = false;

      // offsetLeft ignores transforms, so re-measuring mid-pin (resize,
      // breakpoint flip, rotation) needs no unwinding. Cards are uniform,
      // so one span covers them all. At p = 0 the last card pre-wraps one
      // slot off-left with its right edge at (track padding - gap) px:
      // offscreen only while the track's px-* stays below its gap-*
      // (16 < 24 mobile, 32 < 40 desktop today).
      const measure = () => {
        baseX = cards.map((card) => card.offsetLeft);
        span = baseX[1] - baseX[0];
        lap = span * cards.length;
      };

      // Wrap each card's natural position minus the pan offset into the
      // window [S, S + lap). Every applied offset is -p plus a multiple of
      // lap, so a scroll teleport by a multiple of lap repaints nothing.
      const apply = (p: number) => {
        const S = -span;
        for (let i = 0; i < cards.length; i++) {
          const wrapped = S + ((((baseX[i] - p - S) % lap) + lap) % lap);
          setters[i](wrapped - baseX[i]);
        }
      };

      const st = ScrollTrigger.create({
        trigger: wrap.current,
        start: "top top",
        // measure() runs inside every refresh, before onRefresh, so lap
        // and baseX are fresh whenever positions are re-applied.
        end: () => {
          measure();
          return `+=${LAPS * lap}`;
        },
        pin: true,
        onRefresh(self) {
          lastScroll = self.scroll();
          apply(Math.max(0, lastScroll - self.start));
        },
        onUpdate(self) {
          const scroll = self.scroll();
          const delta = scroll - lastScroll;
          let p = scroll - self.start;
          // The asymmetry: on the first upward motion carrying a lap or
          // more of surplus, shift the scroll back by the whole laps.
          // delta <= -2 filters Lenis's sub-pixel settle so a downward
          // glide can't misfire; p >= lap guarantees the post-shift rewind
          // is under one lap and the shift can't re-fire until the
          // visitor loops forward again.
          if (!teleporting && self.isActive && delta <= -2 && p >= lap) {
            const surplus = lap * Math.floor(p / lap);
            // shiftBy re-enters this handler synchronously (Lenis emits
            // inside the immediate scrollTo); the flag routes that inner
            // call through the plain-update branch.
            teleporting = true;
            shiftBy(-surplus);
            teleporting = false;
            p -= surplus;
            lastScroll = scroll - surplus;
          } else {
            lastScroll = scroll;
          }
          apply(Math.max(0, p));
        },
      });
      measure();
      apply(Math.max(0, st.scroll() - st.start));
    }, wrap);
    return () => {
      const cards = Array.from(trackEl.children) as HTMLElement[];
      ctx.revert();
      // quickSetter writes bypass gsap.context tracking; clear by hand so
      // a reduced-motion flip or unmount leaves no stray transforms.
      gsap.set(cards, { clearProps: "transform" });
    };
  }, [reduce, shiftBy]);

  if (reduce) {
    return (
      <section className="mx-auto max-w-[1400px] px-4 py-24 sm:px-8">
        {showIntro && (
          <h2 className="text-4xl font-medium tracking-tighter md:text-6xl">
            Away from the keyboard
          </h2>
        )}
        <div className="mt-12 space-y-16">
          {hobbies.map((hobby) => (
            <HobbyPanel key={hobby.title} {...hobby} />
          ))}
        </div>
      </section>
    );
  }

  return (
    // overflow-hidden clips the recycled cards queued off-right. The track
    // holds only the uniform hobby cards — the loop math needs equal spans,
    // so no intro panel lives here (the sole consumer passes
    // showIntro={false}; the prop still drives the reduced-motion heading).
    // svh, not dvh, per the page-shell rule: the pinned row must not
    // reflow when mobile browser chrome collapses mid-pin.
    <section ref={wrap} className="relative overflow-hidden">
      <div ref={track} className="flex h-[100svh] w-max items-center gap-6 px-4 sm:gap-10 sm:px-8">
        {hobbies.map((hobby) => (
          // Card size keys off ORIENTATION, not viewport width: a portrait
          // iPad is wider than the sm: breakpoint but shaped like a phone,
          // and desktop-sized 46vw cards float tiny in its tall pinned
          // viewport. Portrait keeps the phone's big cards; landscape caps
          // the width against svh so the media + caption always fit.
          <div
            key={hobby.title}
            className="w-[78vw] shrink-0 landscape:w-[min(46vw,calc((100svh-9rem)*1.3333))]"
          >
            <HobbyPanel {...hobby} />
          </div>
        ))}
      </div>
    </section>
  );
}

const slideKey = (slide: HobbySlide) =>
  typeof slide === "string" ? slide : "video" in slide ? slide.video : slide.image;

/**
 * One hobby card with a minimal media carousel: side arrows, crossfading
 * slides, and a subtle dot indicator below. Slide count is unbounded; the
 * whole thing derives from `slides` — photos and looping videos mix freely.
 * Crossfade is pure CSS on purpose: this tree is GSAP-driven, so Motion
 * stays out of it.
 */
function HobbyPanel({ title, line, slides }: Hobby) {
  const [index, setIndex] = useState(0);
  const count = slides.length;

  const step = (direction: number) =>
    setIndex((current) => (current + direction + count) % count);

  return (
    <figure>
      <div className="relative overflow-hidden rounded-3xl">
        <div className="relative aspect-[4/3] w-full">
          {slides.map((slide, i) => (
            <div
              key={slideKey(slide)}
              className={`absolute inset-0 transition-opacity duration-500 ease-out motion-reduce:transition-none ${
                i === index ? "opacity-100" : "opacity-0"
              }`}
            >
              {typeof slide === "string" ? (
                <Image
                  src={hobbyImage(slide)}
                  alt={`${title} placeholder photo ${i + 1}`}
                  fill
                  sizes="(orientation: portrait) 78vw, 46vw"
                  className="object-cover"
                />
              ) : "video" in slide ? (
                <LoopingVideo
                  src={slide.video}
                  poster={slide.poster}
                  label={`${title} video ${i + 1}`}
                  active={i === index}
                />
              ) : (
                <Image
                  src={assetPath(slide.image)}
                  alt={`${title} photo ${i + 1}`}
                  fill
                  sizes="(orientation: portrait) 78vw, 46vw"
                  className="object-cover"
                />
              )}
            </div>
          ))}
        </div>
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={`Previous ${title} slide`}
              className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-sm transition-colors duration-300 hover:bg-black/55"
            >
              <CaretLeftIcon size={18} weight="bold" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label={`Next ${title} slide`}
              className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-sm transition-colors duration-300 hover:bg-black/55"
            >
              <CaretRightIcon size={18} weight="bold" />
            </button>
          </>
        )}
      </div>
      <figcaption className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="text-xl font-medium tracking-tight">{title}</h3>
        {line && <p className="text-sm text-muted">{line}</p>}
      </figcaption>
      <div className={`mt-3 flex justify-center gap-1.5 ${count > 1 ? "" : "invisible"}`}>
        {(count > 1 ? slides : [slides[0]]).map((slide, i) => (
          <span
            key={slideKey(slide)}
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
              i === index ? "bg-foreground" : "bg-foreground/25"
            }`}
          />
        ))}
        {count > 1 && (
          <span className="sr-only" aria-live="polite">
            Slide {index + 1} of {count}
          </span>
        )}
      </div>
    </figure>
  );
}

const LOOP_FADE_MS = 1000;

/**
 * Autoplaying video slide that loops without the hard cut native `loop`
 * gives you: two copies of the clip sit stacked, and as the front one nears
 * its end the other starts from zero and dissolves in over it, so the seam
 * reads as one continuous shot. The retiring copy holds full opacity beneath
 * the incoming one until it is covered (a mutual fade would dip toward the
 * backdrop mid-seam), then hides and rewinds, ready for the next handoff.
 * Playback runs only while the slide is active and the card is on screen;
 * under reduced motion it degrades to a user-controlled player.
 */
function LoopingVideo({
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
  const container = useRef<HTMLDivElement>(null);
  const videoA = useRef<HTMLVideoElement>(null);
  const videoB = useRef<HTMLVideoElement>(null);
  const frontRef = useRef(0);
  const swapping = useRef(false);
  const [front, setFront] = useState(0);
  const [inView, setInView] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce || !container.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [reduce]);

  const playing = active && inView && !reduce;

  useEffect(() => {
    const videos = [videoA.current, videoB.current];
    if (!videos[0] || !videos[1]) return;
    if (!playing) {
      for (const video of videos) video?.pause();
      return;
    }
    void videos[frontRef.current]?.play().catch(() => {});
    let raf = requestAnimationFrame(function tick() {
      raf = requestAnimationFrame(tick);
      const current = videos[frontRef.current]!;
      const next = videos[1 - frontRef.current]!;
      const duration = current.duration;
      if (swapping.current || !Number.isFinite(duration) || duration <= 0) return;
      // Clamped so clips shorter than three fades still get a working seam.
      const fadeS = Math.min(LOOP_FADE_MS / 1000, duration / 3);
      if (duration - current.currentTime > fadeS) return;
      swapping.current = true;
      next.currentTime = 0;
      next
        .play()
        .then(() => {
          // play() resolved: the incoming copy is producing frames, so the
          // dissolve never lands on a blank element.
          frontRef.current = 1 - frontRef.current;
          setFront(frontRef.current);
          window.setTimeout(() => {
            current.pause();
            current.currentTime = 0;
            swapping.current = false;
          }, LOOP_FADE_MS + 100);
        })
        .catch(() => {
          swapping.current = false;
        });
    });
    return () => cancelAnimationFrame(raf);
  }, [playing]);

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
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  }

  return (
    // `isolate` keeps the copies' z-indexes from stacking above the arrows.
    <div ref={container} className="absolute inset-0 isolate bg-black/20">
      {([videoA, videoB] as const).map((ref, i) => (
        <video
          key={i}
          ref={ref}
          src={resolvedSrc}
          poster={i === 0 ? resolvedPoster : undefined}
          muted
          playsInline
          disablePictureInPicture
          // Buffer only once the card scrolls into view — both seam-swap
          // copies of every hobby clip otherwise download at page load.
          preload={inView ? "auto" : "metadata"}
          aria-label={i === 0 ? label : undefined}
          aria-hidden={i === 0 ? undefined : true}
          className="absolute inset-0 h-full w-full object-cover"
          style={{
            zIndex: front === i ? 2 : 1,
            opacity: front === i ? 1 : 0,
            transition:
              front === i
                ? `opacity ${LOOP_FADE_MS}ms linear`
                : `opacity 1ms linear ${LOOP_FADE_MS}ms`,
          }}
        />
      ))}
    </div>
  );
}
