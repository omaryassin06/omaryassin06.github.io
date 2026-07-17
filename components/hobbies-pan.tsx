"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "motion/react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { hobbies, hobbyImage, type Hobby, type HobbySlide } from "@/lib/data";
import { assetPath } from "@/lib/asset-path";

gsap.registerPlugin(ScrollTrigger);

/**
 * Pinned section: vertical scroll drives a horizontal walk through the
 * hobby panels. Collapses to a static vertical stack under reduced motion.
 */
export function HobbiesPan({ showIntro = true }: { showIntro?: boolean }) {
  const wrap = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce || !wrap.current || !track.current) return;
    const ctx = gsap.context(() => {
      const distance = () => track.current!.scrollWidth - window.innerWidth;
      gsap.to(track.current, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: wrap.current,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
    }, wrap);
    return () => ctx.revert();
  }, [reduce]);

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
    <section ref={wrap} className="relative overflow-hidden">
      <div ref={track} className="flex h-[100dvh] w-max items-center gap-6 px-4 sm:gap-10 sm:px-8">
        {showIntro && (
          <div className="w-[82vw] shrink-0 sm:w-[38vw]">
            <h2 className="text-4xl font-medium tracking-tighter text-nowrap md:text-6xl">
              Away from the keyboard
            </h2>
            <p className="mt-6 max-w-[36ch] text-lg text-muted">
              The other things I keep getting better at.
            </p>
          </div>
        )}
        {hobbies.map((hobby) => (
          <div key={hobby.title} className="w-[78vw] shrink-0 sm:w-[46vw]">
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
                  sizes="(max-width: 640px) 78vw, 46vw"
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
                  sizes="(max-width: 640px) 78vw, 46vw"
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
