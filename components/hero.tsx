"use client";

import { motion, useReducedMotion } from "motion/react";
import { WorkStrip } from "@/components/work-strip";

const lines = ["I build software,", "end to end."];

export function Hero() {
  const reduce = useReducedMotion();

  return (
    <section id="top" className="pt-24 md:pt-28">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
        <h1 className="text-5xl font-medium tracking-tighter sm:text-6xl md:text-7xl lg:text-8xl">
          {lines.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-[0.08em]">
              <motion.span
                className="block leading-[0.98]"
                initial={reduce ? false : { y: "110%" }}
                animate={{ y: 0 }}
                transition={{
                  duration: 0.9,
                  delay: 0.15 + i * 0.12,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted md:text-xl"
        >
          Software engineer and builder. I take products from first commit to
          shipped, and I sweat the details in between.
        </motion.p>
      </div>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="mt-14 md:mt-20"
      >
        <WorkStrip />
      </motion.div>
    </section>
  );
}
