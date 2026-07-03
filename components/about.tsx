"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { bio, experience } from "@/lib/data";

export function About() {
  const reduce = useReducedMotion();

  return (
    <section id="about" className="mx-auto max-w-[1400px] px-4 py-24 sm:px-8 md:py-36">
      <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="md:col-span-5"
        >
          {/* TODO: replace with a real portrait photo */}
          <div className="overflow-hidden rounded-3xl">
            <Image
              src="https://picsum.photos/seed/omar-portrait-placeholder/900/1125"
              alt="Portrait placeholder"
              width={900}
              height={1125}
              sizes="(max-width: 768px) 100vw, 560px"
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
        </motion.div>
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="md:col-span-6 md:col-start-7"
        >
          <h2 className="text-4xl font-medium tracking-tighter md:text-6xl">
            About
          </h2>
          <div className="mt-8 space-y-5">
            {bio.map((paragraph) => (
              <p key={paragraph} className="max-w-[58ch] text-lg leading-relaxed text-muted">
                {paragraph}
              </p>
            ))}
          </div>
          <div className="mt-14 border-t border-foreground/10 pt-8">
            <h3 className="text-sm font-semibold">Experience</h3>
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
        </motion.div>
      </div>
    </section>
  );
}
