import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const sequenceHandle = {
    redraw: vi.fn(),
    setFrame: vi.fn(),
    setProgress: vi.fn(),
  };
  const textTimeline = {
    to: vi.fn(),
  };
  const media = {
    add: vi.fn(),
    revert: vi.fn(),
  };

  return {
    activeQuery: "(min-width: 1024px)",
    gsapSet: vi.fn(),
    gsapTimeline: vi.fn(),
    gsapTo: vi.fn(),
    liveReducedMotion: false,
    matchMedia: vi.fn(),
    media,
    reducedMotion: true,
    sequenceHandle,
    textTimeline,
  };
});

vi.mock("@/components/scroll-sequence/scroll-sequence", async () => {
  const React = await import("react");

  type SequenceHandle = typeof mocks.sequenceHandle;

  return {
    ScrollSequence: React.forwardRef<
      SequenceHandle,
      { frameCount: number; framesFolder: string }
    >(function ScrollSequenceMock(_props, ref) {
      React.useImperativeHandle(ref, () => mocks.sequenceHandle, []);
      return React.createElement("div", { "data-testid": "sequence" });
    }),
  };
});

vi.mock("@/hooks/use-reduced-motion", () => ({
  useReducedMotion: () => mocks.reducedMotion,
}));

vi.mock("@/lib/gsap", async () => {
  const React = await import("react");

  return {
    gsap: {
      matchMedia: mocks.matchMedia,
      set: mocks.gsapSet,
      timeline: mocks.gsapTimeline,
      to: mocks.gsapTo,
      utils: {
        toArray: <T extends Element>(selector: string) =>
          Array.from(document.querySelectorAll(selector)) as T[],
      },
    },
    useGSAP: (
      callback: () => void | (() => void),
      config?: { dependencies?: React.DependencyList },
    ) => {
      // The test double must use the dependency list supplied to useGSAP.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      React.useLayoutEffect(() => callback(), config?.dependencies ?? []);
    },
  };
});

import { GuitarExperience } from "@/components/sections/guitar-experience";

type StoryDriver = {
  onUpdate: () => void;
  scrollTrigger: {
    end: string | (() => string);
    invalidateOnRefresh: boolean;
    onRefresh?: (trigger: { progress: number }) => void;
    pin: boolean;
    scrub: number;
    start: string;
    trigger: HTMLElement | null;
  };
};

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    value: 1280,
  });
  mocks.activeQuery = "(min-width: 1024px)";
  mocks.liveReducedMotion = false;
  mocks.reducedMotion = true;
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches:
        query === "(prefers-reduced-motion: reduce)" &&
        mocks.liveReducedMotion,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
  mocks.matchMedia.mockReturnValue(mocks.media);
  mocks.media.add.mockImplementation((query: string, callback: () => void) => {
    if (query === "(min-width: 0px)" || query === mocks.activeQuery) callback();
  });
  mocks.gsapTimeline.mockReturnValue(mocks.textTimeline);
  mocks.textTimeline.to.mockReturnValue(mocks.textTimeline);
});

it("keeps the animated story hidden through hydration and reveals it after mount", async () => {
  const content = (
    <GuitarExperience framesFolder="/frames/guitar" frameCount={240} />
  );
  const container = document.createElement("div");
  container.innerHTML = renderToString(content);
  document.body.append(container);
  const story = container.querySelector<HTMLElement>("[data-story-container]");
  const onRecoverableError = vi.fn();
  let root: ReturnType<typeof hydrateRoot> | undefined;

  try {
    expect(story).toHaveAttribute("hidden");

    await act(async () => {
      root = hydrateRoot(container, content, { onRecoverableError });
    });

    expect(story).not.toHaveAttribute("hidden");
    expect(onRecoverableError).not.toHaveBeenCalled();
  } finally {
    await act(async () => root?.unmount());
    container.remove();
  }
});

it("renders a valid semantic noscript story grid without style elements", () => {
  const markup = renderToString(
    <GuitarExperience framesFolder="/frames/guitar" frameCount={240} />,
  );
  const parsed = new DOMParser().parseFromString(markup, "text/html");
  const noScript = parsed.querySelector("noscript");
  const staticStory = noScript?.firstElementChild;
  const grid = staticStory?.querySelector("[data-noscript-story-grid]");
  const articles = Array.from(grid?.querySelectorAll(":scope > article") ?? []);

  expect(noScript).not.toBeNull();
  expect(noScript?.querySelector("style")).toBeNull();
  expect(staticStory?.tagName).toBe("SECTION");
  expect(staticStory?.hasAttribute("data-noscript-story")).toBe(true);
  expect(grid?.classList.contains("grid")).toBe(true);
  expect(grid?.classList.contains("gap-12")).toBe(true);
  expect(articles).toHaveLength(3);
  articles.forEach((article) =>
    expect(article.classList.contains("absolute")).toBe(false),
  );

  [
    "The soundboard",
    "Shaped for resonance.",
    "Solid spruce turns the lightest touch into a voice with room to grow.",
    "The architecture",
    "Balanced by hand.",
    "Every brace is carved and voiced to move energy without carrying excess weight.",
    "The whole",
    "Two hundred forty moments. One instrument.",
    "Each part disappears into the response you feel beneath your hands.",
  ].forEach((copy) => expect(staticStory?.textContent).toContain(copy));
});

it("uses the accessible accent ink token for every story eyebrow", () => {
  render(<GuitarExperience framesFolder="/frames/guitar" frameCount={240} />);

  ["The soundboard", "The architecture", "The whole"].forEach((eyebrow) => {
    expect(screen.getByText(eyebrow)).toHaveClass("text-accent-ink");
    expect(screen.getByText(eyebrow)).not.toHaveClass("text-accent");
  });
});

it("keeps the complete story readable in reduced-motion mode", () => {
  render(<GuitarExperience framesFolder="/frames/guitar" frameCount={240} />);

  expect(screen.getByText("Shaped for resonance.")).toBeVisible();
  expect(screen.getByText("Balanced by hand.")).toBeVisible();
  expect(
    screen.getByText("Two hundred forty moments. One instrument."),
  ).toBeVisible();
  expect(
    screen.getByRole("region", { name: "Inside the Aster One" }),
  ).not.toHaveClass("overflow-hidden");
  expect(mocks.sequenceHandle.setProgress).toHaveBeenCalledWith(1);
  expect(mocks.gsapSet).toHaveBeenCalledWith("[data-story-beat]", {
    clearProps: "all",
  });
});

it("does not install pinning when the hook snapshot is false but live reduced motion is true", () => {
  mocks.reducedMotion = false;
  mocks.liveReducedMotion = true;

  render(<GuitarExperience framesFolder="/frames/guitar" frameCount={240} />);

  expect(window.matchMedia).toHaveBeenCalledWith(
    "(prefers-reduced-motion: reduce)",
  );
  expect(mocks.sequenceHandle.setProgress).toHaveBeenCalledWith(1);
  expect(mocks.gsapSet).toHaveBeenCalledWith("[data-story-beat]", {
    clearProps: "all",
  });
  expect(mocks.matchMedia).not.toHaveBeenCalled();
  expect(mocks.gsapTo).not.toHaveBeenCalled();
  expect(mocks.gsapTimeline).not.toHaveBeenCalled();
});

it("pins the desktop sequence, synchronizes its playhead, and reverts responsive resources", () => {
  mocks.reducedMotion = false;
  const { unmount } = render(
    <GuitarExperience framesFolder="/frames/guitar" frameCount={240} />,
  );

  expect(mocks.media.add).toHaveBeenCalledOnce();
  expect(mocks.media.add).toHaveBeenCalledWith(
    "(min-width: 0px)",
    expect.any(Function),
  );

  const [playhead, driver] = mocks.gsapTo.mock.calls[0] as [
    { progress: number },
    StoryDriver,
  ];
  expect(driver.scrollTrigger).toMatchObject({
    end: expect.any(Function),
    invalidateOnRefresh: true,
    pin: true,
    scrub: 0.75,
    start: "top top",
    trigger: expect.any(HTMLElement),
  });
  expect((driver.scrollTrigger.end as () => string)()).toBe("+=500%");

  playhead.progress = 0.42;
  driver.onUpdate();
  expect(mocks.sequenceHandle.setProgress).toHaveBeenCalledWith(0.42);

  expect(mocks.gsapTimeline).toHaveBeenCalledWith({
    scrollTrigger: {
      end: driver.scrollTrigger.end,
      scrub: 0.75,
      start: "top top",
      trigger: expect.any(HTMLElement),
    },
  });
  const initialTextSet = mocks.gsapSet.mock.calls.find(([items]) =>
    Array.isArray(items),
  );
  expect(initialTextSet?.[0]).toHaveLength(3);
  expect(mocks.textTimeline.to).toHaveBeenCalledTimes(6);

  unmount();
  expect(mocks.media.revert).toHaveBeenCalledOnce();
});

it("keeps one story trigger while responsive end values change across breakpoints", () => {
  mocks.reducedMotion = false;
  const { unmount } = render(
    <GuitarExperience framesFolder="/frames/guitar" frameCount={240} />,
  );

  expect(mocks.media.add).toHaveBeenCalledTimes(1);
  expect(mocks.gsapTo).toHaveBeenCalledTimes(1);
  expect(mocks.gsapTimeline).toHaveBeenCalledTimes(1);

  const driver = mocks.gsapTo.mock.calls[0]?.[1] as StoryDriver;
  const textDriver = mocks.gsapTimeline.mock.calls[0]?.[0] as {
    scrollTrigger: { end: string | (() => string) };
  };
  expect(driver.scrollTrigger.end).toEqual(expect.any(Function));
  expect(textDriver.scrollTrigger.end).toBe(driver.scrollTrigger.end);

  const responsiveEnd = driver.scrollTrigger.end as () => string;
  expect(responsiveEnd()).toBe("+=500%");

  Object.defineProperty(window, "innerWidth", { value: 844 });
  expect(responsiveEnd()).toBe("+=450%");

  Object.defineProperty(window, "innerWidth", { value: 390 });
  expect(responsiveEnd()).toBe("+=400%");
  expect(mocks.gsapTo).toHaveBeenCalledTimes(1);
  expect(mocks.gsapTimeline).toHaveBeenCalledTimes(1);
  expect(mocks.media.revert).not.toHaveBeenCalled();

  unmount();
  expect(mocks.media.revert).toHaveBeenCalledOnce();
});

it("redraws the sequence from current scroll progress after a refresh", () => {
  mocks.reducedMotion = false;
  render(<GuitarExperience framesFolder="/frames/guitar" frameCount={240} />);

  const [playhead, driver] = mocks.gsapTo.mock.calls[0] as [
    { progress: number },
    StoryDriver,
  ];
  expect(driver.scrollTrigger.onRefresh).toEqual(expect.any(Function));

  driver.scrollTrigger.onRefresh?.({ progress: 0.72 });

  expect(playhead.progress).toBe(0.72);
  expect(mocks.sequenceHandle.setProgress).toHaveBeenCalledWith(0.72);
});
