"use client";

import { motion, useReducedMotion } from "motion/react";

const items = [
  { label: "Work", href: "#work" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

export function Nav() {
  const reduce = useReducedMotion();

  return (
    <motion.header
      initial={reduce ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-x-0 top-0 z-40 bg-background/80 backdrop-blur-md"
    >
      <nav className="mx-auto flex h-[68px] max-w-[1400px] items-center justify-between px-4 sm:px-8">
        <a href="#top" className="text-base font-semibold tracking-tight">
          Omar Yassin
        </a>
        <div className="flex items-center gap-6 sm:gap-8">
          {items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-muted transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>
    </motion.header>
  );
}
