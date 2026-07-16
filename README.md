# omary-portfolio

Personal portfolio of Omar Yassin — a portal-hub landing page that opens into themed dimensions: projects, about, hobbies, and contact.

**Live:** [omaryassin06.github.io/omary-portfolio](https://omaryassin06.github.io/omary-portfolio/)

## Stack

- [Next.js 16](https://nextjs.org) (App Router) · React 19 · TypeScript
- Tailwind CSS 4
- GSAP + Motion for page transitions and micro-interactions
- Lenis smooth scrolling

All site content (projects, hobbies, copy, media paths) lives in [`lib/data.ts`](lib/data.ts).

## Develop

```bash
npm install
npm run dev
```

## Deploy

- **GitHub Pages** — every push to `main` runs the [deploy workflow](.github/workflows/deploy.yml), which builds a static export (`STATIC_EXPORT=true`) and publishes it.
- **Vercel** — import the repo as-is; the default build keeps full Next.js features (image optimization, etc.). No extra config.
