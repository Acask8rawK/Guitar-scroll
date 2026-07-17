export function Hero() {
  return (
    <header className="relative isolate flex min-h-svh flex-col overflow-hidden px-4 pb-8 pt-5 sm:px-6 md:px-10 md:pb-12 md:pt-8 lg:px-16">
      <nav
        aria-label="Primary"
        className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4"
      >
        <a
          href="#top"
          className="inline-flex min-h-11 items-center whitespace-nowrap text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-foreground transition-colors hover:text-accent-ink active:text-muted sm:text-sm sm:tracking-[0.16em]"
        >
          Aster Instruments
        </a>
        <a
          href="#craft"
          className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-line-strong px-4 text-[0.65rem] font-medium uppercase tracking-[0.11em] text-foreground transition-[background-color,color,transform] duration-300 hover:bg-foreground hover:text-background active:translate-y-px sm:px-5 sm:text-xs sm:tracking-[0.14em]"
        >
          Explore the craft
        </a>
      </nav>

      <div className="relative z-10 mx-auto my-auto w-full max-w-[1440px] py-14 sm:py-16 md:py-20">
        <div className="max-w-[75rem] lg:ml-[7vw]">
          <p className="mb-6 text-xs font-medium uppercase tracking-[0.24em] text-accent-ink md:mb-7">
            The Aster One
          </p>
          <h1 className="max-w-[75rem] text-balance text-[clamp(3.45rem,7.7vw,7rem)] font-medium leading-[0.9] tracking-[-0.06em] text-foreground">
            Every note begins with what you can’t see.
          </h1>
          <p className="mt-7 max-w-xl text-pretty text-base leading-7 text-muted md:mt-8 md:text-lg md:leading-8">
            Aster One is shaped from the inside out—each brace, curve, and
            connection tuned to let the instrument speak as a whole.
          </p>
        </div>
      </div>

      <a
        href="#craft"
        className="relative z-10 mx-auto flex min-h-11 w-full max-w-[1440px] items-center gap-3 text-xs font-medium uppercase tracking-[0.16em] text-muted transition-colors hover:text-foreground active:text-accent-ink"
      >
        <span className="h-px w-10 bg-line-strong" aria-hidden="true" />
        Scroll to explore
      </a>
      <div className="hero-glow" aria-hidden="true" />
    </header>
  );
}
