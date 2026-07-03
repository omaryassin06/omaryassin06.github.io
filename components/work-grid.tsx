import { projects } from "@/lib/data";
import { ProjectCard } from "@/components/project-card";

const placementBySize = {
  full: "md:col-span-12",
  half: "md:col-span-6",
  wide: "md:col-span-10 md:col-start-3",
} as const;

export function WorkGrid() {
  return (
    <section id="work" className="mx-auto max-w-[1400px] px-4 py-24 sm:px-8 md:py-36">
      <h2 className="max-w-[16ch] text-4xl font-medium tracking-tighter md:text-6xl">
        Selected work
      </h2>
      <div className="mt-12 grid grid-cols-1 gap-x-6 gap-y-16 md:mt-16 md:grid-cols-12 md:gap-y-24">
        {projects.map((project) => (
          <div key={project.name} className={placementBySize[project.size]}>
            <ProjectCard project={project} />
          </div>
        ))}
      </div>
    </section>
  );
}
