"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { assetPath } from "@/lib/asset-path";

/**
 * Full-bleed image that protects photos whose shape is far from their frame.
 * Close-enough images cover-fill exactly like a plain `object-cover` img.
 * When covering would throw away roughly two-thirds of the picture (a
 * portrait photo in the wide page hero, a panorama in the portrait portal),
 * the whole photo is shown instead and the frame is filled the way Apple's
 * lock-screen wallpaper does it: the picture continues past its own edges.
 * Mirrored copies of the photo sit flush against each side, blurred like a
 * focus falloff. Because a mirror shares its seam pixels with the photo,
 * there is no color step, no glow, no visible border, just the image
 * dissolving outwards. A deeper blur wash sits behind for frames wider than
 * the mirrors can reach.
 *
 * "tall": photo too tall for the frame, so it fills the height and extends
 * sideways. "wide": the reverse. Re-evaluated on resize with hysteresis, so
 * a portrait photo covers normally on narrow phone screens and only goes
 * ambient once the frame is wide enough to make cover-cropping destructive,
 * without flickering at the boundary. Any mode change after first paint
 * crossfades instead of swapping in one frame — the hero band's height is
 * scroll-linked, so its frame legitimately changes shape while the visitor
 * is looking at it.
 */
type Fit = "cover" | "tall" | "wide";

/** Per-usage override: "auto" picks by crop quality, "cover" always crops
 *  (the blur never appears), "full" always shows the entire photo. */
export type FitMode = "auto" | "cover" | "full";

// Cover keeps `kept` of the photo's cropped axis. Below ENTER the crop is
// discarding the picture instead of framing it; the wider EXIT keeps a
// window resize hovering at the boundary from thrashing between modes.
const ENTER_AMBIENT = 0.35;
const EXIT_AMBIENT = 0.4;
// In "full" mode the tall/wide axis follows the live frame, which the
// scroll-linked hero band sweeps continuously; the flip only happens once
// the photo/frame ratio clearly leaves the crossover, so a scroll parked
// exactly at the boundary cannot strobe between layouts.
const FULL_FLIP_LOW = 0.97;
const FULL_FLIP_HIGH = 1.03;

// Blur ramp for the "full" fills: the base level sits beside the photo
// with city outlines still readable, and each deeper level is revealed by
// a gradient mask further out, reaching the full wash at the frame edge.
// `from`/`to` are gradient stops across the fill, seam to edge; the base
// layer is unmasked. The masked layers only render at lg+: each is a
// full-frame GPU texture at device resolution, and stacking three per
// side on a 3x phone display is enough for mobile Safari to kill the
// page ("a problem repeatedly occurred") — one base layer per side reads
// fine at phone size.
const FULL_BLUR_RAMP: { blur: string; from?: number; to?: number }[] = [
  { blur: "blur-[12px]" },
  { blur: "blur-[24px] max-lg:hidden", from: 12, to: 55 },
  { blur: "blur-[48px] max-lg:hidden", from: 48, to: 88 },
];

export function AmbientImage({
  src,
  fit: fitMode = "auto",
  coverPosition,
  measureRef,
  className = "",
}: {
  src: string;
  fit?: FitMode;
  /** CSS object-position for the cover crop, when the default top-center
   *  framing shows the wrong part of the photo. Ambient modes show the
   *  whole photo, so nothing there to reposition. */
  coverPosition?: string;
  /**
   * Stable element to judge the auto cover-vs-ambient decision against,
   * instead of the frame itself. The hero band's height is scroll-linked,
   * so measuring the frame live would sweep its aspect through a 2x range
   * on every rise and flip modes mid-scroll; the constant-size hero spacer
   * only changes on real viewport resizes — which is what the hysteresis
   * thresholds were designed for.
   */
  measureRef?: RefObject<HTMLElement | null>;
  className?: string;
}) {
  const resolvedSrc = assetPath(src);
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const aspect = useRef<number | null>(null);
  const fitRef = useRef<Fit>("cover");
  // Mode changes that resolve before first paint (cached images read their
  // aspect in the layout effect) must swap instantly or the hero would
  // blink; anything later crossfades.
  const prePaint = useRef(true);
  const [state, setState] = useState<{ fit: Fit; animated: boolean }>({
    fit: "cover",
    animated: false,
  });

  const evaluate = useCallback(() => {
    const frame = frameRef.current;
    const imageAspect = aspect.current;
    if (!frame || !imageAspect) return;
    const { width, height } = frame.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = imageAspect / (width / height);
    const current = fitRef.current;
    let next: Fit;
    if (fitMode === "cover") {
      // Always the crop, however harsh.
      next = "cover";
    } else if (fitMode === "full") {
      // Always the whole photo. The fill axis tracks the live frame (a
      // shrinking band really does change which axis the photo fills), but
      // only flips outside the crossover window, and crossfades below.
      next =
        current === "tall"
          ? ratio > FULL_FLIP_HIGH
            ? "wide"
            : "tall"
          : current === "wide"
            ? ratio < FULL_FLIP_LOW
              ? "tall"
              : "wide"
            : ratio < 1
              ? "tall"
              : "wide";
    } else {
      // Crop quality is judged against the stable measure target when one
      // is provided, so scroll-linked frame changes can't flip the mode.
      const target = measureRef?.current ?? frame;
      const rect =
        target === frame ? { width, height } : target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const decisionRatio = imageAspect / (rect.width / rect.height);
      const kept = decisionRatio < 1 ? decisionRatio : 1 / decisionRatio;
      const threshold = current === "cover" ? ENTER_AMBIENT : EXIT_AMBIENT;
      next =
        kept >= threshold ? "cover" : decisionRatio < 1 ? "tall" : "wide";
    }
    if (next === fitRef.current) return;
    fitRef.current = next;
    setState({ fit: next, animated: !prePaint.current });
  }, [fitMode, measureRef]);

  const readAspect = useCallback(
    (img: HTMLImageElement) => {
      if (!img.naturalWidth || !img.naturalHeight) return;
      aspect.current = img.naturalWidth / img.naturalHeight;
      evaluate();
    },
    [evaluate],
  );

  // Layout effect so already-cached images pick their fit before first
  // paint. onLoad covers the async path; the complete check covers load
  // events that fired before hydration attached the handler.
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (img?.complete) readAspect(img);
    prePaint.current = false;
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(evaluate);
    observer.observe(frame);
    const measure = measureRef?.current;
    if (measure && measure !== frame) observer.observe(measure);
    return () => observer.disconnect();
  }, [evaluate, readAspect, measureRef]);

  const { fit, animated } = state;

  // How the leftover frame is filled differs by mode. Auto-ambient mirrors
  // the whole photo against each side (seam pixels match exactly). "full"
  // (About) instead stretches only the OUTERMOST QUARTER of the photo —
  // pure background, the subject lives in the middle half and is never
  // sampled — from each seam to past the frame edge, defocused: the
  // background genuinely extends to the ends of the frame without a trace
  // of the subject. The photo's dissolve zone also widens in "full" so it
  // melts into the continuation instead of ending on a cut line.
  // The full-mode feather is min(22%, 140px) per side: percentage keeps
  // small settled bands from dissolving entirely, the cap keeps the
  // feather on huge screens inside the fills' fixed 256px under-photo
  // tuck (plus blur falloff) so their fading edges can never peek
  // through the semi-transparent zone.
  const photoMask =
    fitMode === "full"
      ? fit === "tall"
        ? "mask-x-from-[max(78%,calc(100%-140px))]"
        : "mask-y-from-[max(78%,calc(100%-140px))]"
      : fit === "tall"
        ? "mask-x-from-88%"
        : "mask-y-from-88%";

  // One progressive-blur fill for the "full" layout: the photo's outer
  // quarter (background only — the subject lives in the middle half and is
  // never sampled) stretched across the fill, stacked at the ramp's blur
  // levels. Layers are oversized past every edge so the blur's own falloff
  // rim lands outside the frame — and 256px under the photo, deeper than
  // the feather can ever reach, so the rim can't show through it. Masks
  // are written in the layers' pre-flip space: the mirror flip that makes
  // the seam pixels continue the photo's edge also flips the gradient
  // axis.
  const rampFill = (side: "start" | "end") => {
    const horizontal = fit === "tall";
    const overhang =
      side === "start"
        ? horizontal
          ? "-inset-y-20 -left-20 -right-64"
          : "-inset-x-20 -top-20 -bottom-64"
        : horizontal
          ? "-inset-y-20 -left-64 -right-20"
          : "-inset-x-20 -top-64 -bottom-20";
    const maskDir =
      side === "start"
        ? horizontal
          ? "to right"
          : "to bottom"
        : horizontal
          ? "to left"
          : "to top";
    const slice = {
      backgroundImage: `url(${resolvedSrc})`,
      backgroundSize: horizontal ? "400% 100%" : "100% 400%",
      backgroundPosition:
        side === "start"
          ? horizontal
            ? "0% 50%"
            : "50% 0%"
          : horizontal
            ? "100% 50%"
            : "50% 100%",
    };
    return (
      <div aria-hidden className="relative flex-1">
        {FULL_BLUR_RAMP.map(({ blur, from, to }) => {
          const mask =
            from == null
              ? undefined
              : `linear-gradient(${maskDir}, transparent ${from}%, black ${to}%)`;
          return (
            <div
              key={blur}
              className={`absolute ${overhang} bg-no-repeat ${blur} ${
                horizontal ? "-scale-x-100" : "-scale-y-100"
              }`}
              style={{ ...slice, maskImage: mask, WebkitMaskImage: mask }}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div ref={frameRef} className={`relative overflow-hidden ${className}`}>
      {/* Each fit renders as its own absolutely-positioned layer, keyed by
          mode: post-paint mode changes crossfade (the outgoing layout
          lingers under the incoming one) instead of re-composing the whole
          picture in a single frame. */}
      <AnimatePresence initial={false}>
        <motion.div
          key={fit}
          initial={animated ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="absolute inset-0"
        >
          {fit === "cover" ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              ref={imgRef}
              src={resolvedSrc}
              alt=""
              onLoad={(e) => readAspect(e.currentTarget)}
              className="h-full w-full object-cover object-top"
              style={coverPosition ? { objectPosition: coverPosition } : undefined}
            />
          ) : fitMode === "full" ? (
            /* "full": the photo flanked by exact-width fills (flex-1 spans
               seam to frame edge at any viewport), each a stack of the
               same face-free edge slice at deepening blur — readable city
               outlines beside the photo, dissolving to a wash by the very
               edge. The photo sits above the fills (z-10) so both tucked
               seams blend identically. */
            <div
              className={`absolute inset-0 flex ${
                fit === "wide" ? "flex-col" : ""
              }`}
            >
              {rampFill("start")}
              <div
                className={`relative z-10 shrink-0 ${
                  fit === "tall" ? "h-full" : "w-full"
                }`}
              >
                {/* The photo, feathered only along the extension axis so
                    it defocuses into its own continuation instead of
                    ending. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={imgRef}
                  src={resolvedSrc}
                  alt=""
                  onLoad={(e) => readAspect(e.currentTarget)}
                  className={`${photoMask} ${
                    fit === "tall"
                      ? "h-full w-auto max-w-none"
                      : "h-auto max-h-none w-full"
                  }`}
                />
              </div>
              {rampFill("end")}
            </div>
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {/* Halved blur radius below lg: the filter pads its raster
                  region by a multiple of the radius, and 96px at 3x device
                  pixels is the deepest single texture in the app. */}
              <img
                src={resolvedSrc}
                alt=""
                aria-hidden
                className="absolute inset-0 h-full w-full scale-110 object-cover blur-[96px] saturate-[1.2] max-lg:blur-[48px]"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className={`relative ${fit === "tall" ? "h-full" : "w-full"}`}
                >
                  {/* Mirrored continuations, tucked a few px under the
                      photo so their blur-softened rims stay hidden.
                      Untinted: their seam pixels must match the photo's
                      exactly. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvedSrc}
                    alt=""
                    aria-hidden
                    className={`absolute blur-[28px] ${
                      fit === "tall"
                        ? "top-0 right-[calc(100%-40px)] h-full w-auto max-w-none -scale-x-100"
                        : "left-0 bottom-[calc(100%-40px)] h-auto max-h-none w-full -scale-y-100"
                    }`}
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvedSrc}
                    alt=""
                    aria-hidden
                    className={`absolute blur-[28px] ${
                      fit === "tall"
                        ? "top-0 left-[calc(100%-40px)] h-full w-auto max-w-none -scale-x-100"
                        : "left-0 top-[calc(100%-40px)] h-auto max-h-none w-full -scale-y-100"
                    }`}
                  />
                  {/* The photo, feathered only along the extension axis so
                      it defocuses into its own continuation instead of
                      ending. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={imgRef}
                    src={resolvedSrc}
                    alt=""
                    onLoad={(e) => readAspect(e.currentTarget)}
                    className={`relative ${photoMask} ${
                      fit === "tall"
                        ? "h-full w-auto max-w-none"
                        : "h-auto max-h-none w-full"
                    }`}
                  />
                </div>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
