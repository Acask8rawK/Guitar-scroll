"use client";

import { useRef, useSyncExternalStore } from "react";
import {
  ScrollSequence,
  type ScrollSequenceHandle,
} from "@/components/scroll-sequence/scroll-sequence";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { gsap, useGSAP } from "@/lib/gsap";

type GuitarExperienceProps = {
  framesFolder: string;
  frameCount: number;
};

const beats = [
  {
    eyebrow: "The soundboard",
    title: "Shaped for resonance.",
    copy: "Solid spruce turns the lightest touch into a voice with room to grow.",
    align: "left",
  },
  {
    eyebrow: "The architecture",
    title: "Balanced by hand.",
    copy: "Every brace is carved and voiced to move energy without carrying excess weight.",
    align: "right",
  },
  {
    eyebrow: "The whole",
    title: "Two hundred forty moments. One instrument.",
    copy: "Each part disappears into the response you feel beneath your hands.",
    align: "left",
  },
] as const;

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const subscribeToClientMount = () => () => undefined;
const getClientMountedSnapshot = () => true;
const getServerMountedSnapshot = () => false;

export function GuitarExperience({
  framesFolder,
  frameCount,
}: GuitarExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const sequenceRef = useRef<ScrollSequenceHandle>(null);
  const reducedMotion = useReducedMotion();
  const clientMounted = useSyncExternalStore(
    subscribeToClientMount,
    getClientMountedSnapshot,
    getServerMountedSnapshot,
  );

  useGSAP(
    () => {
      if (
        reducedMotion ||
        window.matchMedia(reducedMotionQuery).matches
      ) {
        sequenceRef.current?.setProgress(1);
        gsap.set("[data-story-beat]", { clearProps: "all" });
        return;
      }

      const getStoryEnd = () => {
        if (window.innerWidth >= 1024) return "+=500%";
        if (window.innerWidth >= 768) return "+=450%";
        return "+=400%";
      };

      const createStory = () => {
        const playhead = { progress: 0 };

        gsap.to(playhead, {
          progress: 1,
          ease: "none",
          onUpdate: () => sequenceRef.current?.setProgress(playhead.progress),
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: getStoryEnd,
            pin: true,
            scrub: 0.75,
            invalidateOnRefresh: true,
            onRefresh: ({ progress }) => {
              playhead.progress = progress;
              sequenceRef.current?.setProgress(progress);
            },
          },
        });

        const items = gsap.utils.toArray<HTMLElement>("[data-story-beat]");
        gsap.set(items, { autoAlpha: 0, y: 28 });
        const textTimeline = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: getStoryEnd,
            scrub: 0.75,
          },
        });

        const starts = [0.08, 0.38, 0.68];
        items.forEach((item, index) => {
          const start = starts[index];
          textTimeline
            .to(item, { autoAlpha: 1, duration: 0.07, y: 0 }, start)
            .to(
              item,
              { autoAlpha: 0, duration: 0.07, y: -20 },
              start + 0.18,
            );
        });
      };

      const media = gsap.matchMedia(sectionRef);
      media.add("(min-width: 0px)", createStory);

      return () => media.revert();
    },
    {
      scope: sectionRef,
      dependencies: [reducedMotion],
      revertOnUpdate: true,
    },
  );

  return (
    <>
      <section
        ref={sectionRef}
        id="craft"
        aria-labelledby="craft-heading"
        className={`relative bg-background ${
          reducedMotion ? "py-24" : "h-dvh overflow-hidden"
        }`}
      >
      <h2 id="craft-heading" className="sr-only">
        Inside the Aster One
      </h2>

      <ScrollSequence
        ref={sequenceRef}
        framesFolder={framesFolder}
        frameCount={frameCount}
      />

      <div
        data-story-container
        hidden={!clientMounted}
        className={`pointer-events-none inset-0 z-10 mx-auto w-full max-w-[1440px] px-6 md:px-10 lg:px-16 ${
          reducedMotion
            ? "relative mt-10 grid gap-12"
            : "absolute"
        }`}
      >
        {beats.map((beat) => (
          <article
            key={beat.title}
            data-story-beat
            className={`max-w-sm rounded-2xl bg-background/[0.82] p-5 backdrop-blur-sm md:bg-transparent md:p-0 md:backdrop-blur-none ${
              reducedMotion
                ? "relative opacity-100"
                : `absolute bottom-14 left-6 right-6 md:bottom-auto md:top-1/2 md:-translate-y-1/2 ${
                    beat.align === "right"
                      ? "md:left-auto md:right-10 lg:right-16"
                      : "md:left-10 md:right-auto lg:left-16"
                  }`
            }`}
          >
            <p className="mb-3 text-xs font-medium tracking-[0.22em] text-accent-ink uppercase">
              {beat.eyebrow}
            </p>
            <h3 className="text-balance text-3xl font-medium tracking-[-0.04em] text-foreground md:text-5xl">
              {beat.title}
            </h3>
            <p className="mt-4 max-w-xs text-sm leading-6 text-muted md:text-base">
              {beat.copy}
            </p>
          </article>
        ))}
      </div>
      </section>

      <noscript>
        <section
          data-noscript-story
          aria-labelledby="craft-static-heading"
          className="bg-background px-6 py-24 md:px-10 lg:px-16"
        >
          <div className="mx-auto max-w-[1440px]">
            <h2 id="craft-static-heading" className="sr-only">
              Inside the Aster One
            </h2>
            <div
              data-noscript-story-grid
              className="grid gap-12 md:grid-cols-3"
            >
              {beats.map((beat) => (
                <article
                  key={beat.title}
                  className="relative max-w-sm rounded-2xl bg-background/[0.82] p-5 md:max-w-none md:bg-transparent md:p-0"
                >
                  <p className="mb-3 text-xs font-medium tracking-[0.22em] text-accent-ink uppercase">
                    {beat.eyebrow}
                  </p>
                  <h3 className="text-balance text-3xl font-medium tracking-[-0.04em] text-foreground md:text-4xl">
                    {beat.title}
                  </h3>
                  <p className="mt-4 max-w-xs text-sm leading-6 text-muted md:text-base">
                    {beat.copy}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </noscript>
    </>
  );
}
