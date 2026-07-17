"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { AmbientImage } from "@/components/ambient-image";
import { usePortalTransition } from "@/components/transition-provider";
import { projectImage, projects, sectionImage, sections } from "@/lib/data";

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
  const { openPortal } = usePortalTransition();
  const portalRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [interacted, setInteracted] = useState(false);
  // Below lg the card is the short wide strip, where cover-cropping a
  // portrait shows only a forehead — those viewports get the dimension's
  // full-fit treatment. The desktop 3:4 card keeps auto/cover: its frame
  // matches the portraits exactly, and full mode would feather their edges
  // into blur for no reason. Effect-set (not render-read) so the SSG HTML
  // hydrates cleanly; the brief cover-first paint matches the image's own
  // load-in behavior.
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 1023px)");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Idle attract loop: the portal slowly cycles previews until the visitor
  // points at something, then it follows them.
  useEffect(() => {
    if (interacted || reduce) return;
    const id = setInterval(
      () => setActive((a) => (a + 1) % dimensions.length),
      3600,
    );
    return () => clearInterval(id);
  }, [interacted, reduce]);

  // Reset runs on a short grace timer: hopping between adjacent items
  // cancels it, but drifting off the text in any direction returns the hub
  // to its untouched attract state almost immediately.
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const focus = (index: number) => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
    setInteracted(true);
    setActive(index);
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
      // text-link fallback rect. It's a plain cover-crop img, so it must
      // also be skipped when the compact card rendered the full-fit
      // ambient composition — a crop popping over the whole-photo layout
      // is exactly the glitch the ghost exists to prevent.
      ghost:
        Boolean(portalVisible) && !(compact && dimension.heroFit === "full"),
    });
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col px-4 pt-10 pb-12 sm:px-8 lg:pt-12">
      <h1 className="text-[clamp(3rem,6.5vw,4.5rem)] font-medium tracking-tighter">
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
      <div className="mt-12 grid flex-1 grid-cols-1 items-center gap-10 lg:mt-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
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
                    className={`inline-block text-[clamp(2rem,3.6vw,3rem)] leading-none font-medium tracking-tighter transition-colors duration-300 ${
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
            className="mt-12"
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
                      className={`inline-block rounded-full border px-5 py-2.5 text-base transition-colors duration-300 ${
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
          className="lg:col-span-6 lg:col-start-7"
        >
          {/* Mobile portal is width-driven (w-full + fixed height): the menu
              already fills most of a phone screen, so the preview becomes a
              short wide card underneath instead of the tall 3:4 portal —
              which would overflow the viewport, and whose height-derived
              width collapses to a sliver inside w-fit when a webview
              resolves dvh/aspect-ratio oddly. Desktop keeps the tall
              height-driven portal. */}
          <div className="mx-auto w-full lg:w-fit lg:max-w-full">
          <div
            ref={portalRef}
            className="relative h-[clamp(160px,24dvh,280px)] w-full overflow-hidden rounded-3xl lg:aspect-[3/4] lg:h-[clamp(320px,62dvh,700px)] lg:w-auto lg:max-w-full"
          >
            {dimensions.map((dimension, i) => (
              <motion.div
                key={dimension.href}
                initial={false}
                animate={{ opacity: active === i ? 1 : 0 }}
                transition={{ duration: 0.6, ease: "easeInOut" }}
                className="absolute inset-0"
              >
                <AmbientImage
                  src={dimension.image}
                  fit={compact ? dimension.heroFit : undefined}
                  coverPosition={dimension.previewPosition}
                  className="h-full w-full"
                />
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
