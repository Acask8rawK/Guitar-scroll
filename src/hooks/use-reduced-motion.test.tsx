import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

let matches = false;

function createMediaQueryList() {
  return {
    get matches() {
      return matches;
    },
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };
}

type MediaQueryListMock = ReturnType<typeof createMediaQueryList>;
let mediaQueryLists: MediaQueryListMock[] = [];

function getSubscribedMediaQueryList() {
  const media = mediaQueryLists.find(
    (candidate) => candidate.addEventListener.mock.calls.length > 0,
  );

  if (!media) throw new Error("Expected a subscribed MediaQueryList");
  return media;
}

describe("useReducedMotion", () => {
  beforeEach(() => {
    matches = false;
    mediaQueryLists = [];
    vi.stubGlobal("matchMedia", () => {
      const media = createMediaQueryList();
      mediaQueryLists.push(media);
      return media;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reacts to reduced-motion preference changes", () => {
    const { result } = renderHook(() => useReducedMotion());
    const subscribedMedia = getSubscribedMediaQueryList();
    const listener = subscribedMedia.addEventListener.mock.calls[0][1];
    expect(result.current).toBe(false);

    act(() => {
      matches = true;
      listener();
    });

    expect(result.current).toBe(true);
  });

  it("removes the listener from the exact subscribed media query on unmount", () => {
    const { unmount } = renderHook(() => useReducedMotion());
    const subscribedMedia = getSubscribedMediaQueryList();
    const listener = subscribedMedia.addEventListener.mock.calls[0][1];
    const snapshotMedia = mediaQueryLists.filter(
      (media) => media !== subscribedMedia,
    );
    expect(snapshotMedia.length).toBeGreaterThan(0);

    unmount();

    expect(subscribedMedia.removeEventListener).toHaveBeenCalledWith(
      "change",
      listener,
    );
    for (const media of snapshotMedia) {
      expect(media.removeEventListener).not.toHaveBeenCalled();
    }
  });
});
