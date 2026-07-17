"use client";

import { useRef, type PropsWithChildren } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { gsap, useGSAP } from "@/lib/gsap";

type RevealGroupProps = PropsWithChildren<{ className?: string }>;

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

export function RevealGroup({ children, className = "" }: RevealGroupProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (
        reducedMotion ||
        window.matchMedia(reducedMotionQuery).matches
      ) {
        return;
      }

      gsap.fromTo(
        "[data-reveal]",
        { autoAlpha: 0, y: 28 },
        {
          autoAlpha: 1,
          duration: 0.8,
          ease: "power2.out",
          stagger: 0.12,
          y: 0,
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top 78%",
            once: true,
          },
        },
      );
    },
    {
      scope: rootRef,
      dependencies: [reducedMotion],
      revertOnUpdate: true,
    },
  );

  return (
    <div ref={rootRef} className={className}>
      {children}
    </div>
  );
}
