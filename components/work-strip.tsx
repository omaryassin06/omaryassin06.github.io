"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { projects } from "@/lib/data";

/**
 * MetaLab-signature draggable media strip. Doubles as the teaser for
 * the Selected Work section below.
 */
export function WorkStrip() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragLimit, setDragLimit] = useState(0);

  useEffect(() => {
    const measure = () => {
      if (!viewportRef.current || !trackRef.current) return;
      setDragLimit(
        Math.max(
          0,
          trackRef.current.scrollWidth - viewportRef.current.offsetWidth,
        ),
      );
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div ref={viewportRef} className="overflow-hidden">
      <motion.div
        ref={trackRef}
        drag="x"
        dragConstraints={{ left: -dragLimit, right: 0 }}
        dragElastic={0.08}
        dragTransition={{ power: 0.35, timeConstant: 220 }}
        className="flex w-max cursor-grab gap-4 px-4 active:cursor-grabbing sm:gap-6 sm:px-8"
      >
        {projects.map((project) => (
          <div key={project.name} className="w-[300px] shrink-0 sm:w-[420px]">
            <div className="overflow-hidden rounded-3xl">
              <Image
                src={`https://picsum.photos/seed/${project.stripSeed}/840/630`}
                alt={`${project.name} placeholder art`}
                width={840}
                height={630}
                draggable={false}
                priority={project.size === "full"}
                sizes="(max-width: 640px) 300px, 420px"
                className="pointer-events-none aspect-[4/3] w-full select-none object-cover"
              />
            </div>
            <p className="mt-3 text-sm font-medium">{project.name}</p>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
