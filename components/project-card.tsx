"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import type { Project } from "@/lib/data";

const aspectBySize = {
  full: "aspect-[4/3] md:aspect-[21/9]",
  half: "aspect-[4/3]",
  wide: "aspect-[4/3] md:aspect-[16/9]",
} as const;

export function ProjectCard({ project }: { project: Project }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(
    scrollYProgress,
    [0, 1],
    reduce ? ["0%", "0%"] : ["-5%", "5%"],
  );

  return (
    <motion.article
      ref={ref}
      initial={reduce ? false : { opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className="group"
    >
      <div
        className={`relative overflow-hidden rounded-3xl ${aspectBySize[project.size]}`}
      >
        <motion.div style={{ y }} className="absolute -inset-y-[7%] inset-x-0">
          <Image
            src={`https://picsum.photos/seed/${project.gridSeed}/1600/1200`}
            alt={`${project.name} placeholder art`}
            fill
            sizes="(max-width: 768px) 100vw, 1400px"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        </motion.div>
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold tracking-tight md:text-xl">
            {project.name}
          </h3>
          <p className="mt-1 max-w-[52ch] text-muted">{project.description}</p>
        </div>
        <p className="shrink-0 text-sm text-muted">{project.category}</p>
      </div>
    </motion.article>
  );
}
