"use client";

import { motion, useReducedMotion } from "motion/react";
import { GithubLogoIcon, LinkedinLogoIcon } from "@phosphor-icons/react";
import { links } from "@/lib/data";

export function FooterContact() {
  const reduce = useReducedMotion();

  return (
    <footer id="contact" className="border-t border-foreground/10">
      <div className="mx-auto max-w-[1400px] px-4 py-24 sm:px-8 md:py-36">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="max-w-[18ch] text-4xl font-medium tracking-tighter md:text-6xl">
            Have something worth building?
          </h2>
          <a
            href={`mailto:${links.email}`}
            className="mt-10 inline-block break-all text-[clamp(1.4rem,4.6vw,4.2rem)] font-medium tracking-tighter underline decoration-foreground/20 decoration-2 underline-offset-8 transition-colors duration-300 hover:text-accent hover:decoration-accent"
          >
            {links.email}
          </a>
        </motion.div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 md:mt-24">
          <div className="flex items-center gap-6">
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
          <p className="text-sm text-muted">© 2026 Omar Yassin</p>
        </div>
      </div>
    </footer>
  );
}
