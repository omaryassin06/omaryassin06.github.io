"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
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

// ─── Wash layers ─────────────────────────────────────────────────────────
// Every ambient underlay used to be a full-size element under a giant CSS
// blur. The browser rasterizes such a layer at device resolution plus a
// pad proportional to the radius, and re-rasterizes it whenever its layout
// size changes — the scroll-linked hero band resizes every frame of the
// rise, and the portal overlay clip-animates over the same stack, which is
// exactly the combination that made mobile Safari kill the page ("a
// problem repeatedly occurred"). A WashCanvas instead bakes the defocus
// once into a tiny canvas raster and lets the compositor stretch it: the
// width/height attributes pin the texture size no matter the CSS size
// (unlike a scaled-up element, whose raster scale the browser derives from
// the accumulated transform), so resizes and clips just re-sample a
// texture a few dozen pixels wide, and the bilinear upsample contributes
// its own free softening.
//
// backing = longest raster side in px; sigma = blur baked into that raster
// (small numbers here read like the old 30-100px CSS radii after the
// stretch). Tune these constants against before/after screenshots.
const WASH_BACKDROP = { backing: 32, sigma: 1.5, saturate: 1.2 };
const WASH_MIRROR = { backing: 128, sigma: 2 };

// Wash ramp for the "full" fills: the base level sits beside the photo
// with outlines still readable, and each deeper level is revealed by a
// gradient mask further out, reaching the full wash at the frame edge.
// `from`/`to` are gradient stops across the fill, seam to edge; the base
// layer is unmasked. The masked layers still only render at lg+ — their
// gradient masks rasterize at layout size, and one base layer per side
// reads fine at phone size.
const WASH_RAMP: {
  backing: number;
  sigma: number;
  visibility?: string;
  from?: number;
  to?: number;
}[] = [
  { backing: 96, sigma: 1 },
  { backing: 64, sigma: 1.5, visibility: "max-lg:hidden", from: 12, to: 55 },
  { backing: 32, sigma: 2, visibility: "max-lg:hidden", from: 48, to: 88 },
];

/**
 * Tiny-raster defocused copy of the photo, stretched by CSS. Draws once
 * per mount: downsample the source through a halving chain (each bilinear
 * pass is a box filter; chained they approximate a gaussian prefilter),
 * then a small blur+saturate baked in via ctx.filter where supported —
 * older Safari just keeps the chain's softness and loses the +20%
 * saturation, which the stretch hides. The draw pads the destination past
 * the canvas edge so the blur never samples transparency: no dark rim
 * after the upscale. Cached sources draw in the layout phase and appear
 * fully formed on the first frame (the portal-overlay handoff); network
 * loads fade in over 300ms.
 */
function WashCanvas({
  src,
  backing,
  sigma,
  saturate = 1,
  slice,
  fade,
  className = "",
  style,
}: {
  src: string;
  backing: number;
  sigma: number;
  saturate?: number;
  /** Sample only the outer quarter of the photo along the given axis —
   *  the full-mode fills extend pure background, never the subject. */
  slice?: { axis: "x" | "y"; side: "start" | "end" };
  /** Bake an alpha falloff toward one canvas-space edge (the old CSS blur
   *  feathered an element's outer rim for free; an opaque canvas box ends
   *  in a hard line). Side is in CANVAS space — callers that flip the
   *  element pass the pre-flip side. */
  fade?: { axis: "x" | "y"; side: "start" | "end" };
  className?: string;
  style?: CSSProperties;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"empty" | "faded-in" | "instant">("empty");
  const sliceAxis = slice?.axis;
  const sliceSide = slice?.side;
  const fadeAxis = fade?.axis;
  const fadeSide = fade?.side;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const img = new Image();
    img.src = src;

    const draw = (instant: boolean) => {
      if (cancelled || !img.naturalWidth || !img.naturalHeight) return;
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      let sx = 0;
      let sy = 0;
      let sw = nw;
      let sh = nh;
      if (sliceAxis === "x") {
        sw = nw / 4;
        sx = sliceSide === "start" ? 0 : nw - sw;
      } else if (sliceAxis === "y") {
        sh = nh / 4;
        sy = sliceSide === "start" ? 0 : nh - sh;
      }
      const aspect = sw / sh;
      const bw = Math.max(2, Math.round(aspect >= 1 ? backing : backing * aspect));
      const bh = Math.max(2, Math.round(aspect >= 1 ? backing / aspect : backing));
      canvas.width = bw;
      canvas.height = bh;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      // Halving chain toward the backing size before the final draw.
      let source: CanvasImageSource = img;
      let csx = sx;
      let csy = sy;
      let csw = sw;
      let csh = sh;
      while (csw >= bw * 4 && csh >= bh * 4) {
        const step = document.createElement("canvas");
        step.width = Math.max(2, Math.round(csw / 2));
        step.height = Math.max(2, Math.round(csh / 2));
        const stepCtx = step.getContext("2d");
        if (!stepCtx) break;
        stepCtx.drawImage(source, csx, csy, csw, csh, 0, 0, step.width, step.height);
        source = step;
        csx = 0;
        csy = 0;
        csw = step.width;
        csh = step.height;
      }
      ctx.filter = `saturate(${saturate}) blur(${sigma}px)`;
      // Overdraw past every edge so the blur kernel samples image pixels
      // instead of transparency at the rim.
      const pad = Math.ceil(sigma * 3);
      ctx.drawImage(source, csx, csy, csw, csh, -pad, -pad, bw + pad * 2, bh + pad * 2);
      if (fadeAxis && fadeSide) {
        // Erase toward the faded edge over its outer 35%.
        ctx.filter = "none";
        const along = fadeAxis === "x" ? bw : bh;
        const fadeStart = along * 0.65;
        const coords: [number, number, number, number] =
          fadeAxis === "x"
            ? fadeSide === "end"
              ? [fadeStart, 0, along, 0]
              : [along - fadeStart, 0, 0, 0]
            : fadeSide === "end"
              ? [0, fadeStart, 0, along]
              : [0, along - fadeStart, 0, 0];
        const gradient = ctx.createLinearGradient(...coords);
        gradient.addColorStop(0, "rgba(0,0,0,0)");
        gradient.addColorStop(1, "rgba(0,0,0,1)");
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, bw, bh);
        ctx.globalCompositeOperation = "source-over";
      }
      setPhase(instant ? "instant" : "faded-in");
    };

    if (img.complete && img.naturalWidth > 0) {
      // Cached (the overlay/hero handoff): draw before first paint.
      draw(true);
    } else {
      img
        .decode()
        .then(() => draw(false))
        .catch(() => {
          // decode() can reject on some cached/cross-origin combinations
          // even though drawing works; fall back to the load event.
          img.onload = () => draw(false);
        });
    }
    return () => {
      cancelled = true;
      img.onload = null;
    };
  }, [src, backing, sigma, saturate, sliceAxis, sliceSide, fadeAxis, fadeSide]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={`${className} ${
        phase === "instant" ? "" : "transition-opacity duration-300"
      } ${phase === "empty" ? "opacity-0" : "opacity-100"}`}
      style={style}
    />
  );
}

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

  // One progressive-defocus fill for the "full" layout: the photo's outer
  // quarter (background only — the subject lives in the middle half and is
  // never sampled) stretched across the fill, stacked at the ramp's wash
  // levels. Layers are oversized past every edge so any sampling falloff
  // lands outside the frame — and 256px under the photo, deeper than the
  // feather can ever reach. Masks are written in the layers' pre-flip
  // space: the mirror flip that makes the seam pixels continue the photo's
  // edge also flips the gradient axis.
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
    return (
      <div aria-hidden className="relative flex-1">
        {WASH_RAMP.map(({ backing, sigma, visibility = "", from, to }) => {
          const mask =
            from == null
              ? undefined
              : `linear-gradient(${maskDir}, transparent ${from}%, black ${to}%)`;
          return (
            // The overhang/flip/mask live on a div: a canvas is a replaced
            // element, so inset offsets alone would leave it at its tiny
            // intrinsic size instead of stretching it to the box.
            <div
              key={backing}
              className={`absolute ${overhang} ${visibility} ${
                horizontal ? "-scale-x-100" : "-scale-y-100"
              }`}
              style={{ maskImage: mask, WebkitMaskImage: mask }}
            >
              <WashCanvas
                src={resolvedSrc}
                backing={backing}
                sigma={sigma}
                slice={{ axis: horizontal ? "x" : "y", side }}
                className="absolute inset-0 h-full w-full"
              />
            </div>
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
              {/* Deep wash filling the whole frame behind the mirrors. */}
              <WashCanvas
                src={resolvedSrc}
                {...WASH_BACKDROP}
                className="absolute inset-0 h-full w-full scale-110 object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className={`relative ${fit === "tall" ? "h-full" : "w-full"}`}
                >
                  {/* Mirrored continuations, tucked a few px under the
                      photo so the seam blends. Untinted (no saturate):
                      their seam pixels must match the photo's exactly.
                      Each fades out toward its far edge, dissolving into
                      the backdrop the way the old blur's soft rim did —
                      fade sides are pre-flip (canvas space). */}
                  <WashCanvas
                    src={resolvedSrc}
                    {...WASH_MIRROR}
                    fade={{ axis: fit === "tall" ? "x" : "y", side: "end" }}
                    className={`absolute ${
                      fit === "tall"
                        ? "top-0 right-[calc(100%-40px)] h-full w-auto max-w-none -scale-x-100"
                        : "left-0 bottom-[calc(100%-40px)] h-auto max-h-none w-full -scale-y-100"
                    }`}
                  />
                  <WashCanvas
                    src={resolvedSrc}
                    {...WASH_MIRROR}
                    fade={{ axis: fit === "tall" ? "x" : "y", side: "start" }}
                    className={`absolute ${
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
