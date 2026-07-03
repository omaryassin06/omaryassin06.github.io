"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "motion/react";
import { hobbies } from "@/lib/data";

gsap.registerPlugin(ScrollTrigger);

/**
 * Pinned section: vertical scroll drives a horizontal walk through the
 * hobby panels. Collapses to a static vertical stack under reduced motion.
 */
export function HobbiesPan() {
  const wrap = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce || !wrap.current || !track.current) return;
    const ctx = gsap.context(() => {
      const distance = () => track.current!.scrollWidth - window.innerWidth;
      gsap.to(track.current, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: wrap.current,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
    }, wrap);
    return () => ctx.revert();
  }, [reduce]);

  if (reduce) {
    return (
      <section className="mx-auto max-w-[1400px] px-4 py-24 sm:px-8">
        <h2 className="text-4xl font-medium tracking-tighter md:text-6xl">
          Away from the keyboard
        </h2>
        <div className="mt-12 space-y-16">
          {hobbies.map((hobby) => (
            <HobbyPanel key={hobby.title} {...hobby} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={wrap} className="relative overflow-hidden">
      <div ref={track} className="flex h-[100dvh] w-max items-center gap-6 px-4 sm:gap-10 sm:px-8">
        <div className="w-[82vw] shrink-0 sm:w-[38vw]">
          <h2 className="max-w-[12ch] text-4xl font-medium tracking-tighter md:text-6xl">
            Away from the keyboard
          </h2>
          <p className="mt-6 max-w-[36ch] text-lg text-muted">
            The other things I keep getting better at.
          </p>
        </div>
        {hobbies.map((hobby) => (
          <div key={hobby.title} className="w-[78vw] shrink-0 sm:w-[46vw]">
            <HobbyPanel {...hobby} />
          </div>
        ))}
      </div>
    </section>
  );
}

function HobbyPanel({ title, line, seed }: { title: string; line: string; seed: string }) {
  return (
    <figure>
      <div className="overflow-hidden rounded-3xl">
        <Image
          src={`https://picsum.photos/seed/${seed}/1200/900`}
          alt={`${title} placeholder photo`}
          width={1200}
          height={900}
          sizes="(max-width: 640px) 78vw, 46vw"
          className="aspect-[4/3] w-full object-cover"
        />
      </div>
      <figcaption className="mt-4 flex items-baseline justify-between gap-4">
        <span className="text-lg font-semibold tracking-tight">{title}</span>
        <span className="text-muted">{line}</span>
      </figcaption>
    </figure>
  );
}
