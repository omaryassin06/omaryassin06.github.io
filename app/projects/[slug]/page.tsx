import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { NextProjectLink } from "@/components/next-project-link";
import { projectImage, projects } from "@/lib/data";

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  return {
    title: `${project.name} - Omar Yassin`,
    description: project.description,
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) notFound();

  const index = projects.indexOf(project);
  const next = projects[(index + 1) % projects.length];

  return (
    <PageShell
      theme={project.theme}
      image={projectImage(project)}
      media={project.heroMedia}
      heroFit={project.heroFit}
      title={project.name}
    >
      <div className="mx-auto max-w-[1400px] px-4 pb-24 sm:px-8 md:pb-36">
        <div className="mt-6 flex flex-wrap items-center gap-8 text-sm text-muted">
          <span>{project.category}</span>
          <span>{project.year}</span>
          {project.link && (
            <a
              href={project.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-foreground underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
            >
              Live at {project.linkLabel ?? project.link}
              <span aria-hidden>↗</span>
            </a>
          )}
        </div>
        <p className="mt-12 max-w-[30ch] text-2xl font-medium leading-snug tracking-tight md:text-4xl">
          {project.description}
        </p>
        <div className="mt-12 max-w-[62ch] space-y-5">
          {project.body.map((paragraph) => (
            <p key={paragraph} className="text-lg leading-relaxed text-muted">
              {paragraph}
            </p>
          ))}
        </div>
        {project.technologies && (
          <div className="mt-10 flex max-w-[62ch] flex-wrap gap-2">
            {project.technologies.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-current/20 px-3 py-1 text-sm text-muted"
              >
                {tech}
              </span>
            ))}
          </div>
        )}
        <div className="mt-24 md:mt-32">
          <NextProjectLink next={next} />
        </div>
      </div>
    </PageShell>
  );
}
