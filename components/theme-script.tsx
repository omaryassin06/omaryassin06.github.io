"use client";

// Stamps the saved theme on <html> during HTML parsing, before first paint.
// Must stay a raw inline <script>: next/script's beforeInteractive queues
// inline scripts behind the Next runtime, which runs after paint.
// type flips to text/plain on the client so React treats its (never-executed)
// client copy as a data block instead of warning about it in dev; the
// executable text/javascript copy is the one in the server HTML.
const STAMP =
  "try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch(e){}";

export function ThemeScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: STAMP }}
    />
  );
}
