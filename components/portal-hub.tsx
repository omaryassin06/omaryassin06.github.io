"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { preload } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import { AmbientImage } from "@/components/ambient-image";
import { usePortalTransition } from "@/components/transition-provider";
import { projectImage, projects, sectionImage, sections } from "@/lib/data";
import { assetPath } from "@/lib/asset-path";

type Dimension = {
  href: string;
  label: string;
  image: string;
  bg: string;
  adaptive?: boolean;
  heroFit?: "full" | "cover";
  previewPosition?: string;
};

const dimensions: Dimension[] = [
  ...sections.map((s) => ({
    href: `/${s.slug}`,
    label: s.label,
    image: sectionImage(s),
    bg: s.theme.bg,
    adaptive: s.adaptive,
    heroFit: s.heroFit,
  })),
  ...projects.map((p) => ({
    href: `/projects/${p.slug}`,
    label: p.name,
    image: projectImage(p),
    bg: p.theme.bg,
    heroFit: p.heroFit,
    previewPosition: p.previewPosition,
  })),
];

const sectionCount = sections.length;
const ease = [0.16, 1, 0.3, 1] as const;

export function PortalHub() {
  const reduce = useReducedMotion();
  const { openPortal, arriving } = usePortalTransition();
  const portalRef = useRef<HTMLDivElement>(null);
  // active + the preview it replaced: only those two mount an AmbientImage.
  // Keeping all six mounted held six decoded full-res bitmaps alive for
  // the whole session — the baseline every portal transition stacked its
  // own overlay and destination hero on top of.
  const [preview, setPreview] = useState({ active: 0, prev: 0 });
  const active = preview.active;
  const [interacted, setInteracted] = useState(false);

  const show = (index: number) =>
    setPreview((current) =>
      index === current.active
        ? current
        : { active: index, prev: current.active },
    );

  // Warm the HTTP cache for every preview so a direct click on a
  // never-previewed item still expands with its photo ready — fetched,
  // not decoded: undecoded cache entries cost no bitmap memory.
  useEffect(() => {
    for (const dimension of dimensions) {
      preload(assetPath(dimension.image), { as: "image" });
    }
  }, []);

  // Idle attract loop: the portal slowly cycles previews until the visitor
  // points at something, then it follows them. Paused while the portal
  // overlay covers the hub — a crossfade nobody can see would keep
  // re-rendering under the expansion.
  useEffect(() => {
    if (interacted || reduce || arriving) return;
    const id = setInterval(
      () => setPreview((current) => ({
        active: (current.active + 1) % dimensions.length,
        prev: current.active,
      })),
      3600,
    );
    return () => clearInterval(id);
  }, [interacted, reduce, arriving]);

  // Reset runs on a short grace timer: hopping between adjacent items
  // cancels it, but drifting off the text in any direction returns the hub
  // to its untouched attract state almost immediately.
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const focus = (index: number) => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
    setInteracted(true);
    show(index);
  };

  const scheduleRest = () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setInteracted(false), 90);
  };

  useEffect(() => {
    return () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  const go = (event: MouseEvent<HTMLAnchorElement>, index: number) => {
    event.preventDefault();
    const dimension = dimensions[index];
    const portalRect = portalRef.current?.getBoundingClientRect();
    const portalVisible =
      portalRect && portalRect.bottom > 0 && portalRect.top < window.innerHeight;
    const rect = portalVisible
      ? portalRect
      : event.currentTarget.getBoundingClientRect();
    // Adaptive dimensions (About) land on a mode-aware page, so the overlay
    // must match the CURRENT mode's background, not a fixed palette.
    const bg = dimension.adaptive
      ? getComputedStyle(document.documentElement)
          .getPropertyValue("--background")
          .trim() || dimension.bg
      : dimension.bg;
    openPortal({
      rect,
      image: dimension.image,
      bg,
      href: dimension.href,
      heroFit: dimension.heroFit,
      previewPosition: dimension.previewPosition,
      // The ghost replicates the clicked element, which only makes sense
      // when that element is the photo-bearing portal card, not the
      // text-link fallback rect.
      ghost: Boolean(portalVisible),
    });
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col px-4 pt-10 pb-12 sm:px-8 lg:pt-12">
      {/* Below md, the whole hub scales as one system: type, pills, spacing,
          and the portal card all track the viewport via clamps, so a
          shrinking window shrinks everything proportionally instead of
          leaving full-size text over a thumbnail card. The side-by-side
          layout holds from md (768px) up so the portal stays beside the
          menu as long as the width allows; md+ desktop is untouched. */}
      <h1 className="text-[clamp(2.25rem,6.5vw,4.5rem)] font-medium tracking-tighter">
        <span className="block overflow-hidden pb-[0.08em]">
          <motion.span
            className="block leading-[0.98]"
            initial={reduce ? false : { y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.9, delay: 0.05, ease }}
          >
            Omar Yassin
          </motion.span>
        </span>
      </h1>
      {/* Below md the portal row takes ALL height left under the menu
          (auto/1fr rows) and the card fills it via container units, so
          the card grows and shrinks continuously with the window instead
          of jumping at fixed clamp stops. */}
      <div className="mt-[clamp(1.75rem,5svh,3rem)] grid flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] items-center gap-[clamp(1.25rem,4svh,2.5rem)] md:mt-8 md:grid-cols-12 md:grid-rows-none md:gap-12">
        <div className="md:col-span-5">
          <nav aria-label="Main">
            <ul className="space-y-3">
              {sections.map((section, i) => (
                <motion.li
                  key={section.slug}
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.1 + i * 0.08, ease }}
                >
                  <Link
                    href={`/${section.slug}`}
                    onClick={(e) => go(e, i)}
                    onMouseEnter={() => focus(i)}
                    onMouseLeave={scheduleRest}
                    onFocus={() => focus(i)}
                    onBlur={scheduleRest}
                    className={`inline-block text-[clamp(1.625rem,4.2vw,2.75rem)] leading-none font-medium tracking-tighter transition-colors duration-300 md:text-[clamp(2rem,3.6vw,3rem)] ${
                      interacted && active === i
                        ? "text-foreground"
                        : interacted
                          ? "text-foreground/35 hover:text-foreground"
                          : "text-foreground"
                    }`}
                  >
                    {section.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
          </nav>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.38, ease }}
            className="mt-[clamp(1.5rem,4svh,3rem)] md:mt-12"
          >
            <p className="text-sm text-muted">Projects</p>
            <ul className="mt-4 flex flex-wrap gap-3">
              {projects.map((project, i) => {
                const index = sectionCount + i;
                return (
                  <li key={project.slug}>
                    <Link
                      href={`/projects/${project.slug}`}
                      onClick={(e) => go(e, index)}
                      onMouseEnter={() => focus(index)}
                      onMouseLeave={scheduleRest}
                      onFocus={() => focus(index)}
                      onBlur={scheduleRest}
                      className={`inline-block rounded-full border px-[clamp(0.875rem,1.6vw,1.25rem)] py-[clamp(0.45rem,0.9vw,0.625rem)] text-[clamp(0.8125rem,1.5vw,1rem)] transition-colors duration-300 md:px-5 md:py-2.5 md:text-base ${
                        interacted && active === index
                          ? "border-foreground bg-foreground text-background"
                          : "border-foreground/20 hover:border-foreground"
                      }`}
                    >
                      {project.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </div>
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.25, ease }}
          className="max-md:min-h-0 max-md:self-stretch max-md:[container-type:size] md:col-span-6 md:col-start-7"
        >
          {/* The portal stays a portrait 3:4 card at every viewport and
              shrinks to fit. Width and height are BOTH explicit, derived
              from the same clamp (w = h * 3/4, each min() term paired), so
              the ratio holds by construction: no aspect-ratio or max-width
              dependence, which is what once collapsed the card to a
              text-width sliver in a webview. The width-bound min() term
              keeps very narrow windows from overflowing horizontally. svh,
              not dvh, per the page-shell hero rule: the card must not
              change size mid-scroll when mobile browser chrome collapses. */}
          <div className="mx-auto w-fit max-w-full max-md:flex max-md:h-full max-md:flex-col max-md:justify-center">
          <div
            ref={portalRef}
            className="relative h-[clamp(180px,min(calc(100cqh-3.75rem),calc((100vw-2rem)*1.3333)),700px)] w-[clamp(135px,min(calc(75cqh-2.8125rem),calc(100vw-2rem)),525px)] overflow-hidden rounded-3xl md:h-[clamp(320px,min(62svh,calc((min(50vw,700px)-3.5rem)*1.3333)),700px)] md:w-[clamp(240px,min(46.5svh,calc(min(50vw,700px)-3.5rem)),525px)]"
          >
            {dimensions.map((dimension, i) => (
              <motion.div
                key={dimension.href}
                initial={false}
                animate={{ opacity: active === i ? 1 : 0 }}
                transition={{ duration: 0.6, ease: "easeInOut" }}
                className="absolute inset-0"
              >
                {/* Only the visible crossfade pair holds a decoded image;
                    the other wrappers stay mounted but empty so the
                    opacity animation state is preserved. */}
                {(preview.active === i || preview.prev === i) && (
                  <AmbientImage
                    src={dimension.image}
                    coverPosition={dimension.previewPosition}
                    className="h-full w-full"
                  />
                )}
              </motion.div>
            ))}
          </div>
          {/* Only announce while the visitor is driving the preview; the
              idle attract loop would otherwise chatter every few seconds. */}
          <p
            className="mt-4 text-sm text-muted"
            aria-live={interacted ? "polite" : "off"}
          >
            {dimensions[active].label}
          </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
