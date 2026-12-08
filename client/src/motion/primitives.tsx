/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MOTION } from "./tokens";

gsap.registerPlugin(useGSAP);

export function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(ref.current, {
          opacity: 0,
          y: MOTION.distance,
          duration: MOTION.dur.md,
          delay,
          ease: MOTION.ease.enter,
          clearProps: "transform,opacity",
        });
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function Stagger({
  children,
  className = "",
  triggerKey,
}: {
  children: React.ReactNode;
  className?: string;
  triggerKey?: string | number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const items = ref.current?.children;
        if (!items || items.length === 0) return;
        gsap.from(Array.from(items).slice(0, 20), {
          opacity: 0,
          y: MOTION.distance,
          duration: MOTION.dur.md,
          stagger: MOTION.stagger,
          ease: MOTION.ease.snap,
          clearProps: "transform,opacity",
        });
      });
    },
    { scope: ref, dependencies: [triggerKey] }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
