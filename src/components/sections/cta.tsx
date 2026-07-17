export function CTA() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="px-4 pb-8 pt-16 sm:px-6 md:px-10 md:pt-28 lg:px-16"
    >
      <div className="mx-auto max-w-[1440px] rounded-[2rem] bg-foreground px-6 py-20 text-background md:px-14 md:py-28 lg:px-20">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-background/70">
          Aster One
        </p>
        <h2
          id="cta-heading"
          className="mt-6 max-w-4xl text-balance text-5xl font-medium leading-[0.95] tracking-[-0.055em] md:text-7xl lg:text-8xl"
        >
          Hear the whole instrument.
        </h2>
        <div className="mt-12 flex flex-col gap-4 sm:flex-row">
          <a
            href="#features"
            className="inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-full bg-background px-7 text-sm font-medium text-foreground transition-transform duration-300 hover:-translate-y-0.5 active:translate-y-px"
          >
            Discover Aster One
          </a>
          <a
            href="#craft"
            className="inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-full border border-background/40 px-7 text-sm font-medium text-background transition-[background-color,transform] duration-300 hover:bg-background/10 active:translate-y-px"
          >
            Explore the craft
          </a>
        </div>
      </div>

      <footer className="mx-auto flex max-w-[1440px] flex-col gap-3 px-1 pb-2 pt-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 Aster Instruments</p>
        <p>Designed around resonance.</p>
      </footer>
    </section>
  );
}
