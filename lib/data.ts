/**
 * ALL PLACEHOLDER CONTENT LIVES HERE.
 * Every project, job, hobby blurb, theme, and link below is invented filler.
 * Swap each entry for the real thing; the components read only from this file.
 *
 * Themes are placeholder palettes matched to the placeholder images. When real
 * imagery lands, re-derive each theme from the actual photo (bg pulled from the
 * image's dominant tone, fg/muted/accent checked for WCAG AA contrast).
 */

export type Theme = {
  bg: string;
  fg: string;
  muted: string;
  accent: string;
};

export const hubTheme: Theme = {
  bg: "#fafafa",
  fg: "#18181b",
  muted: "#52525b",
  accent: "#2545ff",
};

export type Section = {
  slug: string;
  label: string; // menu label on the hub
  title: string; // display title on the page itself
  seed: string; // picsum placeholder seed for portal + page hero
  theme: Theme;
  /** Follows the site's light/dark mode instead of a locked palette. */
  adaptive?: boolean;
  /**
   * Image is portrait-ratio. Images too narrow (or too wide) for a frame get
   * the ambient treatment automatically: the full photo shown over a blurred
   * copy of itself instead of being cover-cropped.
   */
  portrait?: boolean;
  /**
   * Per-page hero fit for the portal overlay + page hero, overriding the
   * automatic crop-quality threshold. "full": always show the ENTIRE
   * photo, blur-filling any leftover frame (use where a cover-crop
   * butchers the picture, e.g. a portrait showing only the top of a
   * head). "cover": always fill the frame with a crop, even a harsh one —
   * the blur never appears. Unset: automatic.
   */
  heroFit?: "full" | "cover";
  /** Real photo in /public, overriding the picsum placeholder. */
  image?: string;
};

/** Section's real photo if one has landed, otherwise the picsum placeholder. */
export function sectionImage(section: Section) {
  return section.image ?? dimensionImage(section.seed, section.portrait);
}

export const sections: Section[] = [
  {
    slug: "about",
    label: "About me",
    title: "About me",
    seed: "omar-portrait-placeholder",
    image: "/images/omar-about.jpg",
    theme: hubTheme, // fallback only; the page itself follows light/dark mode
    adaptive: true,
    portrait: true, // live example of the ambient hero: see /about on desktop
    heroFit: "full", // whole selfie, never a cover-crop of the top of a head
  },
  {
    slug: "hobbies",
    label: "Hobbies",
    title: "Away from the keyboard",
    seed: "alpine-ridge-dusk",
    image: "/images/scuba-hero.jpg",
    theme: {
      bg: "#0f1d18",
      fg: "#edf2ee",
      muted: "#9fb0a6",
      accent: "#d9a441",
    },
  },
  {
    slug: "contact",
    label: "Contact me",
    title: "Want to reach out?",
    seed: "cobalt-studio-desk",
    heroFit: "cover", // plain crop like hobbies; losing half the photo is fine
    theme: {
      bg: "#2038d6",
      fg: "#f4f6ff",
      muted: "#c9d1f7",
      accent: "#d4dcff",
    },
  },
];

/** One hero-carousel slide on a project page: a photo or a looping video. */
export type ProjectMedia = { image: string } | { video: string; poster?: string };

export type Project = {
  slug: string;
  name: string;
  description: string;
  category: string;
  year: string; // placeholder years, not real
  seed: string; // picsum placeholder seed for portal + page hero
  theme: Theme;
  body: string[]; // placeholder case-study paragraphs
  /** Per-page hero fit override; see Section.heroFit. */
  heroFit?: "full" | "cover";
  /**
   * CSS object-position for the hub portal preview's cover crop (and the
   * click ghost that replicates it), when the default centered crop frames
   * the wrong part of the photo. The page hero after entering is unaffected.
   */
  previewPosition?: string;
  /** Real photo in /public, overriding the picsum placeholder. */
  image?: string;
  /**
   * Extra hero slides for the project page (photo + video, etc.). The page
   * hero becomes a carousel: side arrows step through the slides and grow
   * the hero back to full screen. The first slide should usually repeat
   * `image` so the portal handoff lands on the same picture.
   */
  heroMedia?: ProjectMedia[];
  /** Live, hosted URL for the project, if it's shipped. */
  link?: string;
  linkLabel?: string;
  technologies?: string[];
};

/** Project's real photo if one has landed, otherwise the picsum placeholder. */
export function projectImage(project: Project) {
  return project.image ?? dimensionImage(project.seed);
}

export const projects: Project[] = [
  {
    slug: "elafate",
    name: "Elafate",
    description:
      "A job prep workspace: an AI career agent, a ranked job board, an application tracker, a resume builder and a weekly plan in one place.",
    category: "Web app",
    year: "2026",
    seed: "elafate-workspace",
    // Home in Elafate's public demo (elafate.com/landing/demo), dark theme.
    image: "/images/elafate-hero.png",
    // Same as Vociribe: the logo and nav rail sit on the left edge, so the
    // portrait preview crops from there instead of the middle.
    previewPosition: "left top",
    link: "https://elafate.com",
    linkLabel: "elafate.com",
    technologies: [
      "React",
      "TypeScript",
      "NestJS",
      "PostgreSQL",
      "Prisma",
      "Mastra",
      "OpenRouter",
      "Stripe",
      "WorkOS",
      "Cloudflare",
      "Docker",
    ],
    theme: {
      bg: "#0d1318",
      fg: "#edf3f7",
      muted: "#9aabb8",
      accent: "#2793cc",
    },
    body: [
      "Elafate is a workspace for getting your next job. Instead of juggling a resume doc, a handful of job boards, a tracking spreadsheet and a separate AI chat, everything lives in one place: an AI career agent, a ranked job board, an application tracker, a resume builder and a weekly plan.",
      "Each week turns the search into concrete next steps: roles worth applying to, follow-ups on applications that have gone quiet, and prep for interviews that are coming up, with streaks and XP to keep the momentum going. The agent works across the whole workspace, so you can paste a job link and have it tracked, or ask it to tailor your resume for a role.",
      "I'm building Elafate with a small team and have been one of its main engineers since May 2026. Most of my work is on the AI agent and the resume system: the agent's tools for editing resumes and the tracker with one-click undo, the approval step it takes before risky changes, and the safeguards that stop text in job postings from steering it. On the resume side, I built the editor that shows a resume exactly as it was uploaded and lets you edit it in place, along with the AI review. I've also worked on the weekly plan and much of the web app's interface.",
      "The frontend is React and TypeScript, hosted on Cloudflare. The backend is a NestJS API on PostgreSQL through Prisma, with background jobs that keep postings from about 25,000 company job boards fresh, and an agent built on Mastra and OpenRouter. Stripe handles billing and WorkOS handles sign-in.",
    ],
  },
  {
    slug: "vociribe",
    name: "Vociribe",
    description:
      "Real-time AI lecture transcription that surfaces and explains confusing technical terms as they come up.",
    category: "Web app",
    year: "2026",
    seed: "vociribe-lecture-hall",
    image: "/images/vociribe-hero.png",
    // The screenshot's branded sidebar hugs its left edge; a centered
    // portrait crop would show mostly empty canvas.
    previewPosition: "left top",
    link: "https://vociribe.com",
    linkLabel: "vociribe.com",
    technologies: [
      "React",
      "TypeScript",
      "Python (FastAPI)",
      "PostgreSQL",
      "WebSockets",
      "OpenRouter",
      "Cloudflare",
      "Docker",
      "GitHub Actions",
    ],
    theme: {
      bg: "#12102a",
      fg: "#f1eefc",
      muted: "#a9a2cf",
      accent: "#7c5cff",
    },
    body: [
      "Vociribe is a full-stack web app that helps students follow lectures in real time and turn recordings into useful study material. It transcribes lectures live with near-real-time latency and automatically identifies technical terms or concepts that may need clarification, then gives students quick definitions and explanations as the lecture is happening.",
      "The prompting is designed to pick out only technical, course-specific, or potentially confusing terminology instead of explaining common words that students already understand.",
      "Students can also upload or replay recordings with the transcript highlighted word by word in sync with the audio. From there, Vociribe generates organized notes, flashcards, quizzes, and other study materials grouped by course.",
      "I took the product from a local prototype to a live production app at vociribe.com. The system includes a WebSocket-based streaming pipeline, secure multi-user authentication and data isolation, object storage for lecture audio, managed PostgreSQL, a containerized backend, an edge-hosted frontend, automated schema migrations, abuse protection for paid AI features, and automated unit, integration, and end-to-end testing.",
    ],
  },
  {
    slug: "stocksearch",
    name: "StockSearch",
    description: "A full-stack Flask app delivering real-time stock market data.",
    category: "Web app",
    year: "Fall 2025",
    seed: "stocksearch-ticker",
    image: "/images/stocksearch-hero.png",
    link: "http://3.14.73.9:5000/",
    linkLabel: "3.14.73.9:5000",
    technologies: [
      "Python (Flask)",
      "AWS EC2",
      "Tiingo API",
      "HTML",
      "CSS",
      "JavaScript",
    ],
    theme: {
      bg: "#0b1a12",
      fg: "#eaf4ec",
      muted: "#9db5a5",
      accent: "#2fbf71",
    },
    body: [
      "Built and deployed a full-stack Flask application on AWS EC2 that delivers real-time stock market data using the Tiingo API, enabling users to search and view up-to-date financial metrics.",
      "Wrote backend logic to efficiently fetch, parse, and serve financial API responses, ensuring accurate display of stock details (open, close, volume, etc.).",
      "Designed a responsive, simple UI with HTML, CSS, and JavaScript, enabling seamless stock ticker lookup across devices.",
    ],
  },
  {
    slug: "autobuggy",
    name: "AutoBuggy",
    description:
      "An autonomous obstacle-avoidance RC car that only starts for an authorized RFID tag.",
    category: "Embedded systems",
    year: "Spring 2024",
    seed: "autobuggy-workbench",
    image: "/images/autobuggy-hero-v3.jpg",
    heroMedia: [
      { image: "/images/autobuggy-hero-v3.jpg" },
      { video: "/videos/autobuggy.mp4" },
    ],
    heroFit: "full", // portrait photo; a wide cover-crop would cut the buggy
    technologies: [
      "C++",
      "Arduino",
      "Servo motors",
      "Ultrasonic ping sensor",
      "RFID RC-522",
      "LEDs",
    ],
    theme: {
      bg: "#211d17",
      fg: "#f0ece4",
      muted: "#a89f90",
      accent: "#e0482e",
    },
    body: [
      "This project is an autonomous obstacle-avoidance RC car built with C++ and Arduino. The system integrates servo motors, an ultrasonic ping sensor, turn-signal LEDs, and an RFID RC-522 reader. The car only activates when an authorized RFID tag is scanned, then continuously measures the distance to nearby objects, signals its intended direction, and adjusts its motors to avoid collisions.",
      "I developed and refined the system through repeated hardware and software testing, using serial logs and live sensor readings to diagnose issues with wiring, motor control, timing, and obstacle-detection thresholds. The project demonstrates my ability to integrate hardware components, program an embedded system, and iteratively debug real-world device behavior.",
    ],
  },
];

export type Job = {
  role: string;
  company: string;
  period: string;
};

export const experience: Job[] = [
  {
    role: "Product Manager Intern",
    company: "IBM",
    period: "May 2026 to Aug 2026",
  },
  {
    role: "Software Engineering Intern",
    company: "AZcare",
    period: "Sept 2025 to Feb 2026",
  },
  {
    role: "Software Developer Intern",
    company: "Ummazing",
    period: "June 2024 to Nov 2024",
  },
];

export const bio = [
  "Hi, I'm a CS student at San José State University. Most recently, I'm a product manager intern at IBM, planning voice agent features end to end, working with devs and designers to get these features shipped, and doing competitor research to ensure we are on top. Before that I was also in the voice agent space as a SWE at a startup called AZcare, where I worked directly with clients and worked on getting low latency, working voice agents running. Lots of voice agent stuff, I know, but that's not all I can do or want to do, looking to explore and diversify as much as I can.",
  "Recently I also built an app out of my struggles with understanding every phrase or word during a lecture and staying active in my classes, Vociribe, which is live right now.",
  "Outside of work I scuba dive, PADI certified in Aqaba off the Red Sea, rock climb, hike, play basketball, and take photos as I travel.",
];

/**
 * One carousel slide: a plain string is a picsum photo seed, an object is
 * either a self-hosted/CDN video (drop real clips in public/videos/ and use
 * "/videos/name.mp4"; videos autoplay muted and loop with a crossfade) or a
 * real self-hosted photo (drop files in public/images/... and use
 * { image: "/images/name.jpg" }).
 */
export type HobbySlide =
  | string
  | { video: string; poster?: string }
  | { image: string };

export type Hobby = {
  title: string;
  /** Optional caption under the title; omit when there's nothing to add. */
  line?: string;
  /** Any number of photos and/or videos; the carousel adapts. PLACEHOLDER content for now. */
  slides: HobbySlide[];
};

export const hobbies: Hobby[] = [
  {
    title: "Scuba diving",
    line: "PADI Open Water Certified.",
    slides: [
      { video: "/videos/scuba-dive.mp4" },
      { image: "/images/scuba/scuba-02.jpg" },
      { image: "/images/scuba/scuba-01.jpg" },
      { image: "/images/scuba/scuba-03.jpg" },
      { image: "/images/scuba/scuba-04.jpg" },
    ],
  },
  {
    title: "Skiing",
    line: "Lake Tahoe Winters.",
    slides: [
      { video: "/videos/skiing-tahoe.mp4" },
      { image: "/images/skiing/tahoe-lake.jpg" },
    ],
  },
  {
    title: "Fitness",
    slides: [{ image: "/images/fitness/IMG_0903.jpg" }],
  },
  {
    title: "Photography",
    line: "Documenting places I've been.",
    slides: [
      { image: "/images/photography/IMG_1254.jpg" },
      { image: "/images/photography/IMG_6270.jpg" },
      { image: "/images/photography/IMG_6521.jpg" },
      { image: "/images/photography/IMG_6525.jpg" },
      { image: "/images/photography/IMG_8784.jpg" },
      { image: "/images/photography/IMG_8807.jpg" },
      { image: "/images/photography/IMG_8814.jpg" },
      { image: "/images/photography/IMG_8836.jpg" },
      { image: "/images/photography/IMG_8883.jpg" },
      { image: "/images/photography/IMG_8903.jpg" },
      { image: "/images/photography/IMG_8997.jpg" },
      { image: "/images/photography/IMG_9020.jpg" },
      { image: "/images/photography/IMG_9054.jpg" },
      { image: "/images/photography/IMG_9236.jpg" },
    ],
  },
];

export function hobbyImage(seed: string) {
  return `https://picsum.photos/seed/${seed}/1200/900`;
}

export const links = {
  email: "omar.k.yassin@gmail.com",
  github: "https://github.com/omaryassin06",
  linkedin: "https://www.linkedin.com/in/omaryassin06",
};

/** Single image URL per dimension so portal, overlay, and page hero share one cache entry. */
export function dimensionImage(seed: string, portrait = false) {
  return portrait
    ? `https://picsum.photos/seed/${seed}/900/1400`
    : `https://picsum.photos/seed/${seed}/1600/1200`;
}
