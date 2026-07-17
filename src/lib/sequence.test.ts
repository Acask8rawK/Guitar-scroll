import { describe, expect, it } from "vitest";
import {
  clamp,
  findNearestLoadedFrame,
  getContainRect,
  getFrameUrl,
  progressToFrameIndex,
  stepToward,
} from "@/lib/sequence";

describe("sequence utilities", () => {
  it("clamps finite values", () => {
    expect(clamp(-1, 0, 1)).toBe(0);
    expect(clamp(0.4, 0, 1)).toBe(0.4);
    expect(clamp(2, 0, 1)).toBe(1);
  });

  it("builds one-based normalized frame URLs", () => {
    expect(getFrameUrl("/frames/guitar/", 0, 240)).toBe(
      "/frames/guitar/frame-001.jpg",
    );
    expect(getFrameUrl("/frames/guitar", 239, 240)).toBe(
      "/frames/guitar/frame-240.jpg",
    );
    expect(getFrameUrl("/frames/large", 999, 1200)).toBe(
      "/frames/large/frame-1000.jpg",
    );
  });

  it("maps clamped progress to a zero-based frame index", () => {
    expect(progressToFrameIndex(-0.2, 240)).toBe(0);
    expect(progressToFrameIndex(0.5, 240)).toBe(120);
    expect(progressToFrameIndex(1.2, 240)).toBe(239);
  });

  it("moves exactly one frame toward a target", () => {
    expect(stepToward(4, 8)).toBe(5);
    expect(stepToward(8, 4)).toBe(7);
    expect(stepToward(6, 6)).toBe(6);
  });

  it("selects the closest loaded fallback before considering direction", () => {
    const loaded = [false, true, false, false, false, true];

    expect(findNearestLoadedFrame(2, loaded, 1)).toBe(1);
    expect(findNearestLoadedFrame(4, loaded, -1)).toBe(5);
  });

  it("uses direction only to break equal-distance fallback ties", () => {
    const loaded = [false, true, false, true, false];

    expect(findNearestLoadedFrame(2, loaded, 1)).toBe(3);
    expect(findNearestLoadedFrame(2, loaded, -1)).toBe(1);
    expect(findNearestLoadedFrame(1, [false, false], 1)).toBeNull();
  });

  it("calculates centered contain geometry", () => {
    expect(getContainRect(1920, 1080, 390, 844)).toEqual({
      x: 0,
      y: 312.3125,
      width: 390,
      height: 219.375,
    });
    expect(getContainRect(1920, 1080, 1440, 900)).toEqual({
      x: 0,
      y: 45,
      width: 1440,
      height: 810,
    });
  });
});
