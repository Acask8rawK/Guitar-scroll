import { act, render } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  constructLenis: vi.fn(),
  destroy: vi.fn(),
  off: vi.fn(),
  on: vi.fn(),
  raf: vi.fn(),
  refresh: vi.fn(),
  reducedMotion: false,
  tickerAdd: vi.fn(),
  tickerRemove: vi.fn(),
  update: vi.fn(),
}));

let resolveFontsReady: () => void;
let fontsReady: Promise<void>;
const originalFonts = Object.getOwnPropertyDescriptor(document, "fonts");

vi.mock("lenis", () => ({
  default: vi.fn(function () {
    mocks.constructLenis();
    return {
      destroy: mocks.destroy,
      off: mocks.off,
      on: mocks.on,
      raf: mocks.raf,
    };
  }),
}));

vi.mock("@/lib/gsap", () => ({
  gsap: {
    ticker: {
      add: mocks.tickerAdd,
      lagSmoothing: vi.fn(),
      remove: mocks.tickerRemove,
    },
  },
  ScrollTrigger: { refresh: mocks.refresh, update: mocks.update },
}));

vi.mock("@/hooks/use-reduced-motion", () => ({
  useReducedMotion: () => mocks.reducedMotion,
}));

import { SmoothScrollProvider } from "@/components/providers/smooth-scroll-provider";

function setFontsReady() {
  fontsReady = new Promise((resolve) => {
    resolveFontsReady = resolve;
  });
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: fontsReady },
  });
}

describe("SmoothScrollProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.reducedMotion = false;
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    setFontsReady();
  });

  afterEach(async () => {
    resolveFontsReady();
    await fontsReady;
    vi.unstubAllGlobals();

    if (originalFonts) {
      Object.defineProperty(document, "fonts", originalFonts);
    } else {
      Reflect.deleteProperty(document, "fonts");
    }
  });

  afterAll(() => {
    vi.doUnmock("lenis");
    vi.doUnmock("@/lib/gsap");
    vi.doUnmock("@/hooks/use-reduced-motion");
    vi.resetModules();
  });

  it("does not initialize smoothing when reduced motion is active", () => {
    mocks.reducedMotion = true;

    render(<SmoothScrollProvider>content</SmoothScrollProvider>);

    expect(mocks.constructLenis).not.toHaveBeenCalled();
    expect(mocks.on).not.toHaveBeenCalled();
    expect(mocks.tickerAdd).not.toHaveBeenCalled();
  });

  it("does not initialize Lenis while hydrating a reduced-motion client", async () => {
    const matchMedia = vi.fn(() => ({ matches: true }));
    vi.stubGlobal("matchMedia", matchMedia);
    const content = (
      <SmoothScrollProvider>
        <main>content</main>
      </SmoothScrollProvider>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(content);
    document.body.append(container);
    const onRecoverableError = vi.fn();
    let root: ReturnType<typeof hydrateRoot> | undefined;

    try {
      await act(async () => {
        root = hydrateRoot(container, content, { onRecoverableError });
      });

      expect(mocks.constructLenis).not.toHaveBeenCalled();
      expect(matchMedia).toHaveBeenCalledWith(
        "(prefers-reduced-motion: reduce)",
      );
      expect(onRecoverableError).not.toHaveBeenCalled();
    } finally {
      await act(async () => root?.unmount());
      container.remove();
    }
  });

  it("tears down smoothing when reduced motion becomes active", () => {
    const { rerender, unmount } = render(
      <SmoothScrollProvider>content</SmoothScrollProvider>,
    );
    const tick = mocks.tickerAdd.mock.calls[0][0] as (time: number) => void;

    try {
      mocks.reducedMotion = true;
      rerender(<SmoothScrollProvider>content</SmoothScrollProvider>);

      expect(mocks.off).toHaveBeenCalledWith("scroll", mocks.update);
      expect(mocks.tickerRemove).toHaveBeenCalledWith(tick);
      expect(mocks.destroy).toHaveBeenCalledOnce();
    } finally {
      unmount();
    }
  });

  it("refreshes ScrollTrigger after document fonts load", async () => {
    render(<SmoothScrollProvider>content</SmoothScrollProvider>);

    resolveFontsReady();
    await fontsReady;

    expect(mocks.refresh).toHaveBeenCalledOnce();
  });

  it("synchronizes Lenis and cleans up on unmount", async () => {
    const { unmount } = render(
      <SmoothScrollProvider>
        <main>content</main>
      </SmoothScrollProvider>,
    );

    expect(mocks.on).toHaveBeenCalledWith("scroll", mocks.update);
    expect(mocks.tickerAdd).toHaveBeenCalledOnce();

    const tick = mocks.tickerAdd.mock.calls[0][0] as (time: number) => void;
    tick(1.5);
    expect(mocks.raf).toHaveBeenCalledWith(1500);

    unmount();
    expect(mocks.off).toHaveBeenCalledWith("scroll", mocks.update);
    expect(mocks.tickerRemove).toHaveBeenCalledWith(tick);
    expect(mocks.destroy).toHaveBeenCalledOnce();

    resolveFontsReady();
    await fontsReady;
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
