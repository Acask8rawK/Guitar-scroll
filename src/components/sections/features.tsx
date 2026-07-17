import Image from "next/image";
import { RevealGroup } from "@/components/motion/reveal-group";

const features = [
  {
    number: "01",
    title: "Solid spruce voice",
    copy: "A responsive top selected for clarity, warmth, and headroom.",
    layout:
      "bg-surface md:col-span-7 md:row-span-2 md:min-h-[34rem] md:p-9 lg:p-10",
    featured: true,
  },
  {
    number: "02",
    title: "Hand-tuned architecture",
    copy: "Every brace is voiced to move energy without excess weight.",
    layout: "bg-background md:col-span-5 md:min-h-[16.5rem]",
    featured: false,
  },
  {
    number: "03",
    title: "Built for balance",
    copy: "Neck, body, and bridge align as one continuous playing system.",
    layout: "bg-accent-soft md:col-span-5 md:min-h-[16.5rem]",
    featured: false,
  },
] as const;

export function Features() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="px-4 py-24 sm:px-6 md:px-10 md:py-40 lg:px-16"
    >
      <div className="mx-auto max-w-[1440px]">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-accent-ink">
          Designed as a whole
        </p>
        <h2
          id="features-heading"
          className="mt-5 max-w-4xl text-balance text-4xl font-medium tracking-[-0.045em] text-foreground sm:text-5xl md:text-6xl lg:text-7xl"
        >
          Nothing added without a reason. Nothing left unresolved.
        </h2>

        <RevealGroup className="mt-14 grid w-full grid-cols-1 gap-4 md:mt-24 md:grid-cols-12 md:auto-rows-fr">
          {features.map((feature) => (
            <article
              key={feature.number}
              data-reveal
              className={`flex min-h-64 w-full flex-col overflow-hidden rounded-[1.5rem] border border-line p-7 ${feature.layout}`}
            >
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">
                {feature.number}
              </p>

              {feature.featured && (
                <div className="relative mt-7 min-h-52 flex-1 overflow-hidden rounded-2xl border border-line bg-background sm:min-h-60 md:mt-8">
                  <Image
                    src="/frames/guitar/frame-064.jpg"
                    alt="Aster One acoustic guitar soundboard and internal bracing"
                    fill
                    sizes="(max-width: 767px) calc(100vw - 88px), 56vw"
                    className="object-contain"
                  />
                </div>
              )}

              <div className={feature.featured ? "mt-7" : "mt-auto pt-20"}>
                <h3 className="text-2xl font-medium tracking-[-0.035em] text-foreground md:text-[1.7rem]">
                  {feature.title}
                </h3>
                <p className="mt-4 max-w-sm text-sm leading-6 text-muted md:text-base">
                  {feature.copy}
                </p>
              </div>
            </article>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
