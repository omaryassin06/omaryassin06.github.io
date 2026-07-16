const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Prefixes the app's basePath onto root-relative local asset paths (files
 * in public/). next/link applies basePath automatically, but next/image,
 * raw <img>/<video> src, and CSS background-image url()s do not, so every
 * local media path from lib/data.ts needs this at the point of use.
 * Absolute URLs (the picsum placeholders) pass through untouched.
 */
export function assetPath(src: string): string {
  return src.startsWith("/") && !src.startsWith("//")
    ? `${basePath}${src}`
    : src;
}
