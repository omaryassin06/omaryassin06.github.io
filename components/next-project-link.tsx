"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { usePortalTransition } from "@/components/transition-provider";
import { projectImage, type Project } from "@/lib/data";

/** Hops straight into the next project's dimension using the same portal expand. */
export function NextProjectLink({ next }: { next: Project }) {
  const { openPortal } = usePortalTransition();

  const go = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    openPortal({
      rect: event.currentTarget.getBoundingClientRect(),
      image: projectImage(next),
      bg: next.theme.bg,
      href: `/projects/${next.slug}`,
      heroFit: next.heroFit,
    });
  };

  return (
    <div className="border-t border-foreground/10 pt-10">
      <p className="text-sm text-muted">Next project</p>
      <Link
        href={`/projects/${next.slug}`}
        onClick={go}
        className="group mt-4 inline-flex items-center gap-4 text-4xl font-medium tracking-tighter transition-colors duration-300 hover:text-accent md:text-6xl"
      >
        {next.name}
        <ArrowRightIcon
          size={36}
          weight="bold"
          className="transition-transform duration-300 group-hover:translate-x-2"
        />
      </Link>
    </div>
  );
}
