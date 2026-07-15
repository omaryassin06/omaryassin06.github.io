import type { Metadata } from "next";
import { GithubLogoIcon, LinkedinLogoIcon } from "@phosphor-icons/react/dist/ssr";
import { PageShell } from "@/components/page-shell";
import { links, sectionImage, sections } from "@/lib/data";

const section = sections.find((s) => s.slug === "contact")!;

export const metadata: Metadata = {
  title: "Contact - Omar Yassin",
  description: "Get in touch with Omar Yassin.",
};

export default function ContactPage() {
  return (
    <PageShell
      theme={section.theme}
      image={sectionImage(section)}
      heroFit={section.heroFit}
      title={section.title}
    >
      <div className="mx-auto max-w-[1400px] px-4 pt-10 pb-24 sm:px-8 md:pt-12 md:pb-36">
        <a
          href={`mailto:${links.email}`}
          className="inline-block break-all text-[clamp(1.4rem,4.6vw,4.2rem)] font-medium tracking-tighter underline decoration-foreground/30 decoration-2 underline-offset-8 transition-colors duration-300 hover:text-accent hover:decoration-accent"
        >
          {links.email}
        </a>
        <div className="mt-16 flex items-center gap-6 md:mt-24">
          <a
            href={links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
          >
            <GithubLogoIcon size={20} weight="regular" />
            GitHub
          </a>
          <a
            href={links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
          >
            <LinkedinLogoIcon size={20} weight="regular" />
            LinkedIn
          </a>
        </div>
      </div>
    </PageShell>
  );
}
