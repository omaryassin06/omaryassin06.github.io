import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { HobbiesPan } from "@/components/hobbies-pan";
import { sectionImage, sections } from "@/lib/data";

const section = sections.find((s) => s.slug === "hobbies")!;

export const metadata: Metadata = {
  title: "Hobbies - Omar Yassin",
  description: "Scuba diving, rock climbing, fitness, and photography.",
};

export default function HobbiesPage() {
  return (
    <PageShell
      theme={section.theme}
      image={sectionImage(section)}
      heroFit={section.heroFit}
      title={section.title}
    >
      <div className="mx-auto max-w-[1400px] px-4 pt-12 sm:px-8 md:pt-16">
        <p className="max-w-[46ch] text-lg leading-relaxed text-muted">
          The other things I keep getting better at.
        </p>
      </div>
      <HobbiesPan showIntro={false} />
      <div className="pb-12" />
    </PageShell>
  );
}
