import { createRef, useLayoutEffect, useRef } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ScrollSequence,
  type ScrollSequenceHandle,
} from "@/components/scroll-sequence/scroll-sequence";

class MockImage {
  static instances: MockImage[] = [];
  static autoLoad = false;
  onload: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  naturalWidth = 1920;
  naturalHeight = 1080;
  decoding = "async";
  srcAssignments = 0;
  private value = "";

  removeAttribute = vi.fn((name: string) => {
    if (name === "src") this.value = "";
  });

  constructor() {
    MockImage.instances.push(this);
  }

  set src(value: string) {
    this.srcAssignments += 1;
    this.value = value;
    if (MockImage.autoLoad) queueMicrotask(() => this.load());
  }

  get src() {
    return this.value;
  }

  load() {
    this.onload?.(new Event("load"));
  }

  fail() {
    this.onerror?.(new Event("error"));
  }
}

const drawImage = vi.fn();
const clearRect = vi.fn();
const setTransform = vi.fn();
const disconnectObserver = vi.fn();
let resizeCallback: ResizeObserverCallback;
let rafId = 0;
const rafQueue = new Map<number, FrameRequestCallback>();

function flushRaf() {
  const entries = [...rafQueue.entries()];
  rafQueue.clear();
  entries.forEach(([, callback]) => callback(performance.now()));
}

describe("ScrollSequence", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    MockImage.instances = [];
    MockImage.autoLoad = false;
    drawImage.mockClear();
    clearRect.mockClear();
    setTransform.mockClear();
    disconnectObserver.mockClear();
    rafQueue.clear();
    rafId = 0;

    vi.stubGlobal("Image", MockImage);
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback: FrameRequestCallback) => {
        rafId += 1;
        rafQueue.set(rafId, callback);
        return rafId;
      }),
    );
    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id: number) => rafQueue.delete(id)),
    );
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          resizeCallback = callback;
        }
        observe() {}
        disconnect = disconnectObserver;
      },
    );

    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      value: 2,
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      clearRect,
      drawImage,
      setTransform,
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 1000,
      height: 600,
      top: 0,
      left: 0,
      right: 1000,
      bottom: 600,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
  });

  it("requests frame one first, draws it immediately, then preloads every frame", async () => {
    render(<ScrollSequence framesFolder="/frames/test" frameCount={3} />);

    expect(MockImage.instances).toHaveLength(1);
    expect(MockImage.instances[0].src).toBe("/frames/test/frame-001.jpg");

    act(() => {
      MockImage.instances[0].load();
      flushRaf();
    });

    expect(drawImage).toHaveBeenCalledWith(
      MockImage.instances[0],
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );
    expect(screen.getByAltText("Aster One acoustic guitar")).toHaveClass(
      "opacity-0",
    );

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(MockImage.instances.map((image) => image.src)).toEqual([
      "/frames/test/frame-001.jpg",
      "/frames/test/frame-002.jpg",
      "/frames/test/frame-003.jpg",
    ]);
  });

  it("renders loading status with AA text on a controlled background", () => {
    render(<ScrollSequence framesFolder="/frames/test" frameCount={2} />);

    const status = screen.getByRole("status");
    expect(status).toHaveClass("bg-background", "text-foreground");
    expect(status).not.toHaveClass("text-foreground/55");
  });

  it("keeps the image fallback visible when no canvas context can paint", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(<ScrollSequence framesFolder="/frames/test" frameCount={2} />);
    const fallback = screen.getByAltText("Aster One acoustic guitar");

    act(() => {
      MockImage.instances[0].load();
      flushRaf();
    });

    expect(fallback).toHaveClass("opacity-100");
    expect(fallback).not.toHaveClass("opacity-0");
  });

  it("shows a neutral text fallback when the fallback image fails", () => {
    render(<ScrollSequence framesFolder="/frames/test" frameCount={2} />);

    fireEvent.error(screen.getByAltText("Aster One acoustic guitar"));

    expect(
      screen.getByRole("img", { name: "Aster One acoustic guitar" }),
    ).toBeVisible();
    expect(screen.getByText("Instrument preview unavailable")).toBeVisible();
  });

  it("uses a 2x backing store and advances through intermediate frames", async () => {
    const ref = createRef<ScrollSequenceHandle>();
    const { container } = render(
      <ScrollSequence ref={ref} framesFolder="/frames/test" frameCount={3} />,
    );

    await act(async () => {
      await vi.runAllTimersAsync();
      MockImage.instances.forEach((image) => image.load());
      flushRaf();
    });

    const canvas = container.querySelector("canvas")!;
    expect(canvas.width).toBe(2000);
    expect(canvas.height).toBe(1200);

    act(() => {
      ref.current?.setFrame(2);
      flushRaf();
    });
    expect(canvas.dataset.frame).toBe("2");

    act(() => flushRaf());
    expect(canvas.dataset.frame).toBe("3");
  });

  it("redraws on resize and cancels pending work on unmount", () => {
    const ref = createRef<ScrollSequenceHandle>();
    const { unmount } = render(
      <ScrollSequence ref={ref} framesFolder="/frames/test" frameCount={2} />,
    );

    act(() => {
      MockImage.instances[0].load();
      flushRaf();
      resizeCallback([], {} as ResizeObserver);
      flushRaf();
    });

    expect(drawImage).toHaveBeenCalledTimes(2);
    act(() => ref.current?.redraw());
    unmount();
    expect(disconnectObserver).toHaveBeenCalledOnce();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it("draws a loaded fallback after the requested frame fails", async () => {
    render(<ScrollSequence framesFolder="/frames/test" frameCount={3} />);

    await act(async () => {
      await vi.runAllTimersAsync();
      MockImage.instances[0].fail();
      flushRaf();
    });
    expect(drawImage).not.toHaveBeenCalled();

    act(() => {
      MockImage.instances[1].load();
      flushRaf();
    });

    expect(drawImage).toHaveBeenCalledWith(
      MockImage.instances[1],
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );
  });

  it("does not schedule a frame when the target is unchanged", () => {
    const ref = createRef<ScrollSequenceHandle>();
    render(
      <ScrollSequence ref={ref} framesFolder="/frames/test" frameCount={3} />,
    );

    act(() => ref.current?.setFrame(0));

    expect(rafQueue.size).toBe(0);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "ignores non-finite frame input %s",
    (value) => {
      const ref = createRef<ScrollSequenceHandle>();
      render(
        <ScrollSequence ref={ref} framesFolder="/frames/test" frameCount={3} />,
      );

      act(() => ref.current?.setFrame(value));

      expect(rafQueue.size).toBe(0);
    },
  );

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "ignores non-finite progress input %s",
    (value) => {
      const ref = createRef<ScrollSequenceHandle>();
      render(
        <ScrollSequence ref={ref} framesFolder="/frames/test" frameCount={3} />,
      );

      act(() => ref.current?.setProgress(value));

      expect(rafQueue.size).toBe(0);
    },
  );

  it("preserves a target requested from a parent layout effect", async () => {
    function LayoutFrameRequester() {
      const ref = useRef<ScrollSequenceHandle>(null);

      useLayoutEffect(() => {
        ref.current?.setFrame(2);
      }, []);

      return (
        <ScrollSequence
          ref={ref}
          framesFolder="/frames/test"
          frameCount={3}
        />
      );
    }

    const { container } = render(<LayoutFrameRequester />);

    await act(async () => {
      await vi.runAllTimersAsync();
      MockImage.instances.forEach((image) => image.load());
      flushRaf();
    });
    act(() => flushRaf());

    expect(container.querySelector("canvas")?.dataset.frame).toBe("3");
  });

  it("finishes an unchanged in-flight target in one RAF when reduced motion turns on", async () => {
    let reducedMotion = false;
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        get matches() {
          return query === "(prefers-reduced-motion: reduce)" && reducedMotion;
        },
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    const ref = createRef<ScrollSequenceHandle>();
    const { container } = render(
      <ScrollSequence ref={ref} framesFolder="/frames/test" frameCount={5} />,
    );

    await act(async () => {
      await vi.runAllTimersAsync();
      MockImage.instances.forEach((image) => image.load());
      flushRaf();
    });

    act(() => {
      ref.current?.setFrame(4);
      flushRaf();
    });
    expect(container.querySelector("canvas")?.dataset.frame).toBe("2");
    expect(rafQueue.size).toBe(1);

    reducedMotion = true;
    act(() => ref.current?.setFrame(4));
    expect(rafQueue.size).toBe(1);

    act(() => flushRaf());

    expect(container.querySelector("canvas")?.dataset.frame).toBe("5");
    expect(rafQueue.size).toBe(0);
  });

  it("does not paint an earlier fallback before the reduced-motion final frame", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    function ReducedMotionFinalFrame() {
      const ref = useRef<ScrollSequenceHandle>(null);

      useLayoutEffect(() => {
        ref.current?.setProgress(1);
      }, []);

      return (
        <ScrollSequence
          ref={ref}
          framesFolder="/frames/test"
          frameCount={240}
        />
      );
    }

    const { container } = render(<ReducedMotionFinalFrame />);
    expect(MockImage.instances[0].src).toBe("/frames/test/frame-240.jpg");

    await act(async () => {
      await vi.runAllTimersAsync();
    });
    const firstFrame = MockImage.instances.find(
      (image) => image.src === "/frames/test/frame-001.jpg",
    );
    expect(firstFrame).toBeDefined();

    act(() => {
      firstFrame?.load();
      resizeCallback([], {} as ResizeObserver);
      flushRaf();
    });
    expect(container.querySelector("canvas")?.dataset.frame).toBeUndefined();
    expect(screen.getByAltText("Aster One acoustic guitar")).toHaveClass(
      "opacity-100",
    );

    act(() => {
      MockImage.instances[0].load();
      flushRaf();
    });
    expect(container.querySelector("canvas")?.dataset.frame).toBe("240");
  });

  it("paints frame 240 in one RAF when reduced motion is live", async () => {
    MockImage.autoLoad = true;
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    function ReducedMotionFinalFrame() {
      const ref = useRef<ScrollSequenceHandle>(null);

      useLayoutEffect(() => {
        ref.current?.setProgress(1);
      }, []);

      return (
        <ScrollSequence
          ref={ref}
          framesFolder="/frames/test"
          frameCount={240}
        />
      );
    }

    const { container } = render(<ReducedMotionFinalFrame />);

    expect(MockImage.instances[0].src).toBe("/frames/test/frame-240.jpg");

    await act(async () => {
      await vi.runAllTimersAsync();
    });
    expect(MockImage.instances).toHaveLength(240);
    expect(container.querySelector("canvas")?.dataset.frame).toBeUndefined();

    act(() => flushRaf());

    expect(container.querySelector("canvas")?.dataset.frame).toBe("240");
  });

  it("clears the previous bitmap before loading changed sequence props", () => {
    const { container, rerender } = render(
      <ScrollSequence framesFolder="/frames/first" frameCount={2} />,
    );

    act(() => {
      MockImage.instances[0].load();
      flushRaf();
    });
    clearRect.mockClear();

    rerender(<ScrollSequence framesFolder="/frames/second" frameCount={2} />);

    expect(clearRect).toHaveBeenCalledOnce();
    expect(container.querySelector("canvas")?.dataset.frame).toBeUndefined();
    expect(MockImage.instances.at(-1)?.src).toBe(
      "/frames/second/frame-001.jpg",
    );
  });

  it("releases started image requests without assigning a new source", async () => {
    const { unmount } = render(
      <ScrollSequence framesFolder="/frames/test" frameCount={3} />,
    );
    await act(async () => {
      await vi.runAllTimersAsync();
    });
    const requests = [...MockImage.instances];

    unmount();

    requests.forEach((image) => {
      expect(image.onload).toBeNull();
      expect(image.onerror).toBeNull();
      expect(image.removeAttribute).toHaveBeenCalledWith("src");
      expect(image.srcAssignments).toBe(1);
    });
  });

  it("coalesces redraw and resize work and updates the DPR backing store", () => {
    const ref = createRef<ScrollSequenceHandle>();
    const { container } = render(
      <ScrollSequence ref={ref} framesFolder="/frames/test" frameCount={2} />,
    );

    act(() => {
      MockImage.instances[0].load();
      flushRaf();
    });
    drawImage.mockClear();
    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      value: 1.5,
    });

    act(() => {
      ref.current?.redraw();
      resizeCallback([], {} as ResizeObserver);
      window.dispatchEvent(new Event("resize"));
    });
    expect(rafQueue.size).toBe(1);

    act(() => flushRaf());

    const canvas = container.querySelector("canvas")!;
    expect(drawImage).toHaveBeenCalledOnce();
    expect(canvas.width).toBe(1500);
    expect(canvas.height).toBe(900);
  });

  it("waits for each preload batch to settle before starting the next", async () => {
    render(<ScrollSequence framesFolder="/frames/test" frameCount={25} />);

    await act(async () => {
      await vi.runAllTimersAsync();
    });
    expect(MockImage.instances).toHaveLength(13);

    await act(async () => {
      MockImage.instances.slice(1, 13).forEach((image) => image.load());
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(MockImage.instances).toHaveLength(25);
  });
});
