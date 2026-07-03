/**
 * ALL PLACEHOLDER CONTENT LIVES HERE.
 * Every project, job, hobby blurb, and link below is invented filler.
 * Swap each entry for the real thing; the components read only from this file.
 */

export type Project = {
  name: string;
  description: string;
  category: string;
  year: string; // placeholder years, not real
  gridSeed: string; // picsum placeholder seed for the work grid
  stripSeed: string; // picsum placeholder seed for the hero drag strip
  size: "full" | "half" | "wide";
};

// PLACEHOLDER: swap with real projects
export const projects: Project[] = [
  {
    name: "Cairn",
    description: "A route-planning app for climbers, from topo maps to trip logs.",
    category: "iOS app",
    year: "2025",
    gridSeed: "cairn-climbing-routes",
    stripSeed: "cairn-granite-wall",
    size: "full",
  },
  {
    name: "Moray",
    description: "A dive log that syncs straight from your dive computer.",
    category: "Mobile + hardware",
    year: "2024",
    gridSeed: "moray-dive-log",
    stripSeed: "moray-open-water",
    size: "half",
  },
  {
    name: "Ledgerline",
    description: "A personal finance tracker that reconciles accounts as you spend.",
    category: "Web platform",
    year: "2024",
    gridSeed: "ledgerline-finance",
    stripSeed: "ledgerline-desk",
    size: "half",
  },
  {
    name: "Quarry",
    description: "A remote build cache that cut a team's CI times roughly in half.",
    category: "Developer tool",
    year: "2023",
    gridSeed: "quarry-build-cache",
    stripSeed: "quarry-terminal",
    size: "wide",
  },
];

export type Job = {
  role: string;
  company: string;
  period: string;
};

// PLACEHOLDER: swap with real experience
export const experience: Job[] = [
  {
    role: "Senior Software Engineer",
    company: "Foundry Systems",
    period: "2023 to now",
  },
  {
    role: "Software Engineer",
    company: "Copperfield Labs",
    period: "2021 to 2023",
  },
  {
    role: "Software Engineer Intern",
    company: "Riverbend Health",
    period: "2020",
  },
];

// PLACEHOLDER: tighten this bio to taste
export const bio = [
  "I'm a software engineer who likes owning the whole problem: the architecture, the interface, and the unglamorous glue in between. Most of what I build starts as something I wanted to exist.",
  "When I'm not shipping, I'm usually underwater, on a wall, or behind a camera.",
];

export type Hobby = {
  title: string;
  line: string;
  seed: string;
};

export const hobbies: Hobby[] = [
  {
    title: "Scuba diving",
    line: "Happiest at thirty meters down.",
    seed: "scuba-reef-blue",
  },
  {
    title: "Rock climbing",
    line: "Chasing granite on weekends.",
    seed: "climbing-granite-crag",
  },
  {
    title: "Fitness",
    line: "Training for the next trip.",
    seed: "training-gym-morning",
  },
  {
    title: "Photography",
    line: "Shooting the places the other three take me.",
    seed: "photography-film-camera",
  },
];

export const links = {
  email: "omar.k.yassin@gmail.com",
  github: "https://github.com/TODO-your-handle", // TODO: real GitHub URL
  linkedin: "https://www.linkedin.com/in/TODO-your-handle", // TODO: real LinkedIn URL
};
