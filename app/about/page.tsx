import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { bio, experience, sectionImage, sections } from "@/lib/data";

const section = sections.find((s) => s.slug === "about")!;

export const metadata: Metadata = {
  title: "About - Omar Yassin",
  description: bio[0],
};

export default function AboutPage() {
  return (
    <PageShell
      image={sectionImage(section)}
      heroFit={section.heroFit}
      title={section.title}
    >
      <div className="mx-auto max-w-[1400px] px-4 pt-12 pb-24 sm:px-8 md:pt-16 md:pb-36">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="space-y-5 md:col-span-6">
            {bio.map((paragraph) => (
              <p
                key={paragraph}
                className="max-w-[58ch] text-lg leading-relaxed text-muted"
              >
                {paragraph}
              </p>
            ))}
          </div>
          <div className="md:col-span-5 md:col-start-8">
            <h2 className="text-sm font-semibold">Experience</h2>
            <ul className="mt-6 space-y-6">
              {experience.map((job) => (
                <li
                  key={`${job.role}-${job.company}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"
                >
                  <div>
                    <p className="font-medium">{job.role}</p>
                    <p className="text-muted">{job.company}</p>
                  </div>
                  <p className="text-sm text-muted">{job.period}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
