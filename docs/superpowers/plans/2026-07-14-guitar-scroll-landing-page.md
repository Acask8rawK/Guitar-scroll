# Guitar Scroll Landing Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the responsive Aster One landing page with a reusable high-DPI canvas sequence, all 240 guitar frames, pinned GSAP ScrollTrigger choreography, Lenis smooth scrolling, accessible fallbacks, complete SEO metadata, and production verification.

**Architecture:** Keep the page shell and semantic sections server-rendered. Isolate browser work in a Lenis provider, a reusable imperative `ScrollSequence`, a scoped `GuitarExperience` controller, and a small reveal wrapper; scroll updates mutate refs rather than React state. Pure frame/path/geometry logic lives in `src/lib/sequence.ts` and is developed test-first.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript 5.9, Tailwind CSS v4, GSAP 3.15, `@gsap/react`, ScrollTrigger, Lenis 1.3, Canvas 2D, Vitest 4, jsdom, React Testing Library.

## Global Constraints

- Retain Next.js 16 and React 19; do not downgrade to Next.js 15.
- Preserve the existing uncommitted `package.json` and `package-lock.json` changes that added GSAP and Lenis.
- Use all 240 supplied frames in ascending order, assembled (`001`) to exploded (`240`).
- Normalize public assets to `/frames/guitar/frame-001.jpg` through `/frames/guitar/frame-240.jpg`.
- `ScrollSequence` must require `framesFolder` and `frameCount`, preload every frame, draw frame 1 immediately, use RAF-coalesced updates, and render at high DPI.
- Center and contain the complete 16:9 sequence on every viewport; never crop the guitar to cover portrait screens.
- Use GSAP ScrollTrigger with pinning, `scrub: 0.75`, scoped GSAP context cleanup, and responsive distances of `+=500%`, `+=450%`, and `+=400%`.
- Use Lenis with `autoRaf: false`, drive it through GSAP's requestAnimationFrame-backed ticker, update ScrollTrigger on Lenis scroll, and clean up every callback/listener.
- Disable pinning, smoothing, and non-essential animation when `prefers-reduced-motion: reduce` is active.
- Do not add Three.js or Framer Motion.
- Do not remove, conceal, or modify the visible Veo watermark in the supplied frames.
- Do not invent a canonical production URL or `metadataBase`.
- Do not run `git commit` or `git push` unless the user separately authorizes it. Each task ends with a review checkpoint and suggested commit boundary only.

---

## File Responsibility Map

### Create

- `vitest.config.ts` — jsdom test configuration and `@` path alias.
- `src/test/setup.ts` — Testing Library cleanup and DOM matcher setup.
- `src/lib/sequence.ts` — frame URL, clamping, progress mapping, stepping, fallback selection, and contain geometry.
- `src/lib/sequence.test.ts` — deterministic tests for all sequence math.
- `scripts/import-frames.mjs` — validate and copy the external source sequence to normalized public names without silent overwrite.
- `public/frames/guitar/frame-001.jpg` … `frame-240.jpg` — deployable source frames.
- `src/hooks/use-image-sequence.ts` — image preload lifecycle, RAF renderer, high-DPI resize, and fallback logic.
- `src/components/scroll-sequence/scroll-sequence.tsx` — reusable canvas UI and imperative API.
- `src/components/scroll-sequence/scroll-sequence.test.tsx` — browser API mocks and canvas lifecycle tests.
- `src/hooks/use-reduced-motion.ts` — reactive media-query subscription.
- `src/hooks/use-reduced-motion.test.tsx` — reduced-motion subscription tests.
- `src/lib/gsap.ts` — one client-only GSAP/ScrollTrigger/useGSAP registration point.
- `src/components/providers/smooth-scroll-provider.tsx` — Lenis/ticker integration.
- `src/components/providers/smooth-scroll-provider.test.tsx` — initialization and cleanup tests.
- `src/components/sections/guitar-experience.tsx` — pinned story and independent text timelines.
- `src/components/sections/guitar-experience.test.tsx` — reduced-motion semantic story test.
- `src/components/motion/reveal-group.tsx` — feature-card reveal wrapper.
- `src/components/sections/hero.tsx` — semantic hero.
- `src/components/sections/features.tsx` — three feature cards.
- `src/components/sections/cta.tsx` — closing CTA and footer.
- `src/app/opengraph-image.tsx` — generated 1200×630 social image.

### Modify

- `package.json` — add `@gsap/react`, test dependencies, `test`, `test:watch`, and `typecheck` scripts while preserving GSAP/Lenis.
- `package-lock.json` — npm-generated dependency lock changes.
- `src/app/layout.tsx` — production metadata, viewport export, font/body setup, and Lenis provider.
- `src/app/page.tsx` — compose the landing-page sections.
- `src/app/globals.css` — Tailwind v4 tokens, base styles, reduced-motion safeguards, and design-system utilities.

---

### Task 1: Add the Test Harness and Sequence Math

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/lib/sequence.test.ts`
- Create: `src/lib/sequence.ts`

**Interfaces:**
- Consumes: `@/* -> ./src/*` from `tsconfig.json`.
- Produces:
  - `clamp(value: number, min: number, max: number): number`
  - `getFrameUrl(framesFolder: string, zeroBasedIndex: number, frameCount: number): string`
  - `progressToFrameIndex(progress: number, frameCount: number): number`
  - `stepToward(current: number, target: number): number`
  - `findNearestLoadedFrame(target: number, loaded: readonly boolean[], direction: -1 | 1): number | null`
  - `getContainRect(imageWidth: number, imageHeight: number, canvasWidth: number, canvasHeight: number): DrawRect`

- [ ] **Step 1: Install the React GSAP adapter and test dependencies**

Run:

```bash
npm install @gsap/react
npm install --save-dev vitest@^4.1.6 jsdom @testing-library/react @testing-library/jest-dom
```

Expected: npm succeeds; `package.json` still contains both `gsap` and `lenis`, and `package-lock.json` updates without deleting their entries.

- [ ] **Step 2: Add exact package scripts without replacing existing scripts**

Add to `package.json`'s `scripts` object:

```json
{
  "test": "vitest run",
  "test:watch": "vitest",
  "typecheck": "tsc --noEmit"
}
```

Keep `dev`, `build`, `start`, and `lint` unchanged.

- [ ] **Step 3: Configure Vitest and test setup**

Create `vitest.config.ts`:

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    clearMocks: true,
    restoreMocks: true,
  },
});
```

Create `src/test/setup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
});
```

- [ ] **Step 4: Write the failing sequence utility tests**

Create `src/lib/sequence.test.ts`:

```ts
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

  it("prefers the requested direction when selecting a loaded fallback", () => {
    const loaded = [true, false, false, true, false];
    expect(findNearestLoadedFrame(2, loaded, 1)).toBe(3);
    expect(findNearestLoadedFrame(2, loaded, -1)).toBe(0);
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
```

- [ ] **Step 5: Run the test and confirm the intended failure**

Run:

```bash
npm test -- src/lib/sequence.test.ts
```

Expected: FAIL because `@/lib/sequence` does not exist or does not export the tested functions.

- [ ] **Step 6: Implement the sequence utilities**

Create `src/lib/sequence.ts`:

```ts
export type DrawRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function assertFrameCount(frameCount: number) {
  if (!Number.isInteger(frameCount) || frameCount < 1) {
    throw new RangeError("frameCount must be a positive integer");
  }
}

export function getFrameUrl(
  framesFolder: string,
  zeroBasedIndex: number,
  frameCount: number,
) {
  assertFrameCount(frameCount);
  const index = clamp(Math.round(zeroBasedIndex), 0, frameCount - 1);
  const digits = Math.max(3, String(frameCount).length);
  const frameNumber = String(index + 1).padStart(digits, "0");
  const folder = framesFolder.replace(/\/+$/, "");

  return `${folder}/frame-${frameNumber}.jpg`;
}

export function progressToFrameIndex(progress: number, frameCount: number) {
  assertFrameCount(frameCount);
  return Math.round(clamp(progress, 0, 1) * (frameCount - 1));
}

export function stepToward(current: number, target: number) {
  if (current === target) return current;
  return current + Math.sign(target - current);
}

export function findNearestLoadedFrame(
  target: number,
  loaded: readonly boolean[],
  direction: -1 | 1,
) {
  if (loaded[target]) return target;

  for (let distance = 1; distance < loaded.length; distance += 1) {
    const preferred = target + distance * direction;
    const alternate = target - distance * direction;

    if (preferred >= 0 && preferred < loaded.length && loaded[preferred]) {
      return preferred;
    }
    if (alternate >= 0 && alternate < loaded.length && loaded[alternate]) {
      return alternate;
    }
  }

  return null;
}

export function getContainRect(
  imageWidth: number,
  imageHeight: number,
  canvasWidth: number,
  canvasHeight: number,
): DrawRect {
  if (
    imageWidth <= 0 ||
    imageHeight <= 0 ||
    canvasWidth <= 0 ||
    canvasHeight <= 0
  ) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const scale = Math.min(
    canvasWidth / imageWidth,
    canvasHeight / imageHeight,
  );
  const width = imageWidth * scale;
  const height = imageHeight * scale;

  return {
    x: (canvasWidth - width) / 2,
    y: (canvasHeight - height) / 2,
    width,
    height,
  };
}
```

- [ ] **Step 7: Run focused tests and type checking**

Run:

```bash
npm test -- src/lib/sequence.test.ts
npm run typecheck
```

Expected: all six utility tests PASS; TypeScript exits with code 0.

- [ ] **Step 8: Review the task boundary**

Run:

```bash
git diff -- package.json package-lock.json vitest.config.ts src/test/setup.ts src/lib/sequence.ts src/lib/sequence.test.ts
```

Expected: only test infrastructure, dependency additions, and sequence utilities. Suggested commit message if the user later authorizes commits: `test: add sequence math foundation`.

---

### Task 2: Import and Validate All 240 Public Frames

**Files:**
- Create: `scripts/import-frames.mjs`
- Create: `public/frames/guitar/frame-001.jpg` … `frame-240.jpg`

**Interfaces:**
- Consumes: external files `ezgif-frame-NNN.jpg` and the path contract from `getFrameUrl()`.
- Produces: exactly 240 public JPEGs addressable through `/frames/guitar/frame-NNN.jpg`.

- [ ] **Step 1: Confirm the destination does not contain unexpected assets**

Run:

```bash
ls -la public
```

Expected: only starter public assets; `public/frames/guitar` is absent. If that directory exists with files not created for this task, stop and surface the conflict instead of overwriting.

- [ ] **Step 2: Create a validating, non-silent import script**

Create `scripts/import-frames.mjs`:

```js
import { constants } from "node:fs";
import { access, copyFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";

const [, , sourceArg, targetArg, countArg = "240"] = process.argv;
const frameCount = Number(countArg);

if (!sourceArg || !targetArg || !Number.isInteger(frameCount) || frameCount < 1) {
  console.error(
    "Usage: node scripts/import-frames.mjs <source> <target> [frameCount]",
  );
  process.exit(1);
}

const source = path.resolve(sourceArg);
const target = path.resolve(targetArg);
const digits = Math.max(3, String(frameCount).length);
const expectedSources = Array.from({ length: frameCount }, (_, index) =>
  `ezgif-frame-${String(index + 1).padStart(digits, "0")}.jpg`,
);
const sourceFiles = new Set(await readdir(source));
const missing = expectedSources.filter((file) => !sourceFiles.has(file));

if (missing.length > 0) {
  console.error(`Missing source frames: ${missing.join(", ")}`);
  process.exit(1);
}

await mkdir(target, { recursive: true });

for (let index = 0; index < frameCount; index += 1) {
  const number = String(index + 1).padStart(digits, "0");
  const from = path.join(source, `ezgif-frame-${number}.jpg`);
  const to = path.join(target, `frame-${number}.jpg`);

  try {
    await access(to, constants.F_OK);
    console.error(`Refusing to overwrite existing frame: ${to}`);
    process.exit(1);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  await copyFile(from, to, constants.COPYFILE_EXCL);
}

console.log(`Imported ${frameCount} frames into ${target}`);
```

- [ ] **Step 3: Run the import against the supplied source**

Run:

```bash
node scripts/import-frames.mjs 'C:/Users/acask8rawk/Documents/JSC STUFF/Coba-Animate/guitar-frames' public/frames/guitar 240
```

Expected: `Imported 240 frames into .../public/frames/guitar`.

- [ ] **Step 4: Verify count, continuity, and aggregate size**

Run:

```bash
node --input-type=module -e "import { readdir, stat } from 'node:fs/promises'; const dir='public/frames/guitar'; const files=(await readdir(dir)).sort(); const expected=Array.from({length:240},(_,i)=>'frame-'+String(i+1).padStart(3,'0')+'.jpg'); if (JSON.stringify(files)!==JSON.stringify(expected)) throw new Error('Frame names are not contiguous'); const sizes=await Promise.all(files.map((file)=>stat(dir+'/'+file))); console.log({count:files.length,bytes:sizes.reduce((sum,item)=>sum+item.size,0),first:files[0],last:files.at(-1)});"
```

Expected: `{ count: 240, bytes: 9392069, first: 'frame-001.jpg', last: 'frame-240.jpg' }`.

- [ ] **Step 5: Review the task boundary**

Run:

```bash
git status --short scripts public/frames/guitar
```

Expected: one import script and exactly 240 new frame assets. Suggested commit message if authorized later: `chore: import normalized guitar frames`.

---

### Task 3: Build the Reusable High-DPI ScrollSequence Test-First

**Files:**
- Create: `src/hooks/use-image-sequence.ts`
- Create: `src/components/scroll-sequence/scroll-sequence.tsx`
- Create: `src/components/scroll-sequence/scroll-sequence.test.tsx`

**Interfaces:**
- Consumes: all functions from `src/lib/sequence.ts` and normalized public frame URLs.
- Produces:

```ts
export type ScrollSequenceProps = {
  framesFolder: string;
  frameCount: number;
  className?: string;
};

export type ScrollSequenceHandle = {
  setFrame(frameIndex: number): void;
  setProgress(progress: number): void;
  redraw(): void;
};
```

- [ ] **Step 1: Write browser API mocks and failing lifecycle tests**

Create `src/components/scroll-sequence/scroll-sequence.test.tsx`:

```tsx
import { createRef } from "react";
import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ScrollSequence,
  type ScrollSequenceHandle,
} from "@/components/scroll-sequence/scroll-sequence";

class MockImage {
  static instances: MockImage[] = [];
  onload: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  naturalWidth = 1920;
  naturalHeight = 1080;
  decoding = "async";
  private value = "";

  constructor() {
    MockImage.instances.push(this);
  }

  set src(value: string) {
    this.value = value;
  }

  get src() {
    return this.value;
  }

  load() {
    this.onload?.(new Event("load"));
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
    drawImage.mockClear();
    clearRect.mockClear();
    setTransform.mockClear();
    disconnectObserver.mockClear();
    rafQueue.clear();

    vi.stubGlobal("Image", MockImage);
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

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(MockImage.instances.map((image) => image.src)).toEqual([
      "/frames/test/frame-001.jpg",
      "/frames/test/frame-002.jpg",
      "/frames/test/frame-003.jpg",
    ]);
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

  it("redraws on resize and disconnects observers on unmount", () => {
    const { unmount } = render(
      <ScrollSequence framesFolder="/frames/test" frameCount={2} />,
    );

    act(() => {
      MockImage.instances[0].load();
      flushRaf();
      resizeCallback([], {} as ResizeObserver);
      flushRaf();
    });

    expect(drawImage).toHaveBeenCalledTimes(2);
    unmount();
    expect(disconnectObserver).toHaveBeenCalledOnce();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run the tests and confirm the intended failure**

Run:

```bash
npm test -- src/components/scroll-sequence/scroll-sequence.test.tsx
```

Expected: FAIL because `ScrollSequence` and `useImageSequence` do not exist.

- [ ] **Step 3: Implement the image-sequence hook**

Create `src/hooks/use-image-sequence.ts` with this public shape and behavior:

```ts
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  clamp,
  findNearestLoadedFrame,
  getContainRect,
  getFrameUrl,
  progressToFrameIndex,
  stepToward,
} from "@/lib/sequence";

type SequenceStatus = {
  loaded: number;
  failed: number;
  total: number;
  firstFrameLoaded: boolean;
  ready: boolean;
};

type UseImageSequenceOptions = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  framesFolder: string;
  frameCount: number;
};

export function useImageSequence({
  canvasRef,
  framesFolder,
  frameCount,
}: UseImageSequenceOptions) {
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const loadedRef = useRef<boolean[]>([]);
  const failedRef = useRef<boolean[]>([]);
  const currentRef = useRef(0);
  const targetRef = useRef(0);
  const directionRef = useRef<1 | -1>(1);
  const frameRafRef = useRef<number | null>(null);
  const statusRafRef = useRef<number | null>(null);
  const resizeRafRef = useRef<number | null>(null);
  const drawRef = useRef<(index: number) => void>(() => undefined);
  const tickRef = useRef<FrameRequestCallback>(() => undefined);
  const [status, setStatus] = useState<SequenceStatus>({
    loaded: 0,
    failed: 0,
    total: frameCount,
    firstFrameLoaded: false,
    ready: false,
  });

  const publishStatus = useCallback(() => {
    if (statusRafRef.current !== null) return;
    statusRafRef.current = requestAnimationFrame(() => {
      statusRafRef.current = null;
      const loaded = loadedRef.current.filter(Boolean).length;
      const failed = failedRef.current.filter(Boolean).length;
      setStatus({
        loaded,
        failed,
        total: frameCount,
        firstFrameLoaded: loadedRef.current[0] === true,
        ready: loaded + failed === frameCount,
      });
    });
  }, [frameCount]);

  const draw = useCallback(
    (requestedIndex: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const context = canvas.getContext("2d");
      if (!context) return;

      const drawIndex = findNearestLoadedFrame(
        requestedIndex,
        loadedRef.current,
        directionRef.current,
      );
      if (drawIndex === null) return;

      const image = imagesRef.current[drawIndex];
      if (!image) return;

      const bounds = canvas.getBoundingClientRect();
      const width = Math.max(1, bounds.width);
      const height = Math.max(1, bounds.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const backingWidth = Math.round(width * dpr);
      const backingHeight = Math.round(height * dpr);

      if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
        canvas.width = backingWidth;
        canvas.height = backingHeight;
      }

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      const rect = getContainRect(
        image.naturalWidth,
        image.naturalHeight,
        width,
        height,
      );
      context.drawImage(image, rect.x, rect.y, rect.width, rect.height);
      canvas.dataset.frame = String(drawIndex + 1);
    },
    [canvasRef],
  );

  drawRef.current = draw;

  const scheduleTick = useCallback(() => {
    if (frameRafRef.current === null) {
      frameRafRef.current = requestAnimationFrame(tickRef.current);
    }
  }, []);

  tickRef.current = () => {
    frameRafRef.current = null;
    const target = targetRef.current;
    const current = currentRef.current;

    if (current !== target) {
      directionRef.current = target > current ? 1 : -1;
      currentRef.current = stepToward(current, target);
    }

    drawRef.current(currentRef.current);

    if (currentRef.current !== targetRef.current) {
      frameRafRef.current = requestAnimationFrame(tickRef.current);
    }
  };

  const setFrame = useCallback(
    (frameIndex: number) => {
      const next = clamp(Math.round(frameIndex), 0, frameCount - 1);
      directionRef.current = next >= currentRef.current ? 1 : -1;
      targetRef.current = next;
      scheduleTick();
    },
    [frameCount, scheduleTick],
  );

  const setProgress = useCallback(
    (progress: number) => setFrame(progressToFrameIndex(progress, frameCount)),
    [frameCount, setFrame],
  );

  const redraw = useCallback(() => {
    scheduleTick();
  }, [scheduleTick]);

  useEffect(() => {
    let active = true;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    imagesRef.current = Array.from({ length: frameCount }, () => null);
    loadedRef.current = Array.from({ length: frameCount }, () => false);
    failedRef.current = Array.from({ length: frameCount }, () => false);
    currentRef.current = 0;
    targetRef.current = 0;
    setStatus({
      loaded: 0,
      failed: 0,
      total: frameCount,
      firstFrameLoaded: false,
      ready: false,
    });

    const loadFrame = (index: number) => {
      const image = new Image();
      image.decoding = "async";
      imagesRef.current[index] = image;
      image.onload = () => {
        if (!active) return;
        loadedRef.current[index] = true;
        publishStatus();
        if (index === 0 || index === currentRef.current) scheduleTick();
      };
      image.onerror = () => {
        if (!active) return;
        failedRef.current[index] = true;
        publishStatus();
        if (index === currentRef.current) scheduleTick();
      };
      image.src = getFrameUrl(framesFolder, index, frameCount);
    };

    loadFrame(0);

    const loadBatch = (start: number) => {
      if (!active || start >= frameCount) return;
      const end = Math.min(start + 12, frameCount);
      for (let index = start; index < end; index += 1) loadFrame(index);
      if (end < frameCount) {
        const timer = setTimeout(() => {
          timers.delete(timer);
          loadBatch(end);
        }, 0);
        timers.add(timer);
      }
    };

    const initialTimer = setTimeout(() => {
      timers.delete(initialTimer);
      loadBatch(1);
    }, 0);
    timers.add(initialTimer);

    const canvas = canvasRef.current;
    const observer = new ResizeObserver(() => {
      if (resizeRafRef.current !== null) {
        cancelAnimationFrame(resizeRafRef.current);
      }
      resizeRafRef.current = requestAnimationFrame(() => {
        resizeRafRef.current = null;
        drawRef.current(currentRef.current);
      });
    });
    if (canvas) observer.observe(canvas);

    return () => {
      active = false;
      timers.forEach(clearTimeout);
      observer.disconnect();
      imagesRef.current.forEach((image) => {
        if (!image) return;
        image.onload = null;
        image.onerror = null;
      });
      [frameRafRef, statusRafRef, resizeRafRef].forEach((ref) => {
        if (ref.current !== null) cancelAnimationFrame(ref.current);
        ref.current = null;
      });
    };
  }, [canvasRef, frameCount, framesFolder, publishStatus, scheduleTick]);

  return { redraw, setFrame, setProgress, status };
}
```

- [ ] **Step 4: Implement the reusable component and fallback**

Create `src/components/scroll-sequence/scroll-sequence.tsx`:

```tsx
"use client";

import Image from "next/image";
import {
  forwardRef,
  useImperativeHandle,
  useRef,
} from "react";
import { useImageSequence } from "@/hooks/use-image-sequence";
import { getFrameUrl } from "@/lib/sequence";

export type ScrollSequenceProps = {
  framesFolder: string;
  frameCount: number;
  className?: string;
};

export type ScrollSequenceHandle = {
  setFrame(frameIndex: number): void;
  setProgress(progress: number): void;
  redraw(): void;
};

export const ScrollSequence = forwardRef<
  ScrollSequenceHandle,
  ScrollSequenceProps
>(function ScrollSequence(
  { framesFolder, frameCount, className = "" },
  forwardedRef,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { redraw, setFrame, setProgress, status } = useImageSequence({
    canvasRef,
    framesFolder,
    frameCount,
  });

  useImperativeHandle(
    forwardedRef,
    () => ({ redraw, setFrame, setProgress }),
    [redraw, setFrame, setProgress],
  );

  const percentage = Math.round(
    ((status.loaded + status.failed) / status.total) * 100,
  );

  return (
    <div className={`relative h-dvh w-full overflow-hidden ${className}`}>
      <Image
        src={getFrameUrl(framesFolder, 0, frameCount)}
        alt="Aster One acoustic guitar"
        fill
        preload
        unoptimized
        sizes="100vw"
        className={`object-contain transition-opacity duration-300 ${
          status.firstFrameLoaded ? "opacity-0" : "opacity-100"
        }`}
      />
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={getFrameUrl(framesFolder, frameCount - 1, frameCount)}
          alt="Exploded view of the Aster One acoustic guitar"
          style={{
            height: "100%",
            inset: 0,
            objectFit: "contain",
            position: "absolute",
            width: "100%",
            zIndex: 2,
          }}
        />
      </noscript>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-dvh w-full"
      />
      {!status.ready && (
        <p
          role="status"
          aria-live="polite"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 text-xs tracking-[0.18em] text-foreground/55 uppercase"
        >
          Preparing the instrument · {percentage}%
        </p>
      )}
    </div>
  );
});
```

- [ ] **Step 5: Run the component tests and correct only observed failures**

Run:

```bash
npm test -- src/components/scroll-sequence/scroll-sequence.test.tsx
npm run typecheck
```

Expected: all ScrollSequence tests PASS; TypeScript exits 0. If React 19 reports `forwardRef` typing changes, retain the exported interface exactly and correct only the ref declaration.

- [ ] **Step 6: Run the complete test suite**

Run:

```bash
npm test
```

Expected: all utility and component tests PASS.

- [ ] **Step 7: Review the task boundary**

Run:

```bash
git diff -- src/hooks/use-image-sequence.ts src/components/scroll-sequence
```

Expected: reusable canvas/preload behavior only; no GSAP or product section code. Suggested commit message if authorized later: `feat: add reusable canvas scroll sequence`.

---

### Task 4: Add Reduced-Motion and Lenis/GSAP Infrastructure

**Files:**
- Create: `src/hooks/use-reduced-motion.ts`
- Create: `src/hooks/use-reduced-motion.test.tsx`
- Create: `src/lib/gsap.ts`
- Create: `src/components/providers/smooth-scroll-provider.tsx`
- Create: `src/components/providers/smooth-scroll-provider.test.tsx`

**Interfaces:**
- Produces `useReducedMotion(): boolean`.
- Produces `SmoothScrollProvider({ children }: PropsWithChildren): ReactNode`.
- Re-exports `gsap`, `ScrollTrigger`, and `useGSAP` from `src/lib/gsap.ts`.

- [ ] **Step 1: Write the failing reduced-motion test**

Create `src/hooks/use-reduced-motion.test.tsx`:

```tsx
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

let matches = false;
let listener: (() => void) | undefined;

describe("useReducedMotion", () => {
  beforeEach(() => {
    matches = false;
    listener = undefined;
    vi.stubGlobal("matchMedia", () => ({
      get matches() {
        return matches;
      },
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addEventListener: (_type: string, callback: () => void) => {
        listener = callback;
      },
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  it("reacts to reduced-motion preference changes", () => {
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);

    act(() => {
      matches = true;
      listener?.();
    });

    expect(result.current).toBe(true);
  });
});
```

- [ ] **Step 2: Confirm the test fails, then implement the hook**

Run:

```bash
npm test -- src/hooks/use-reduced-motion.test.tsx
```

Expected: FAIL because the hook does not exist.

Create `src/hooks/use-reduced-motion.ts`:

```ts
"use client";

import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

function subscribe(callback: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getSnapshot() {
  return window.matchMedia(query).matches;
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
```

Run the focused test again. Expected: PASS.

- [ ] **Step 3: Add one GSAP registration module**

Create `src/lib/gsap.ts`:

```ts
"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export { gsap, ScrollTrigger, useGSAP };
```

No component may import ScrollTrigger from a second path; this prevents duplicate registration patterns.

- [ ] **Step 4: Write the failing provider lifecycle test**

Create `src/components/providers/smooth-scroll-provider.test.tsx` with module mocks before importing the provider:

```tsx
import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const destroy = vi.fn();
const on = vi.fn();
const off = vi.fn();
const raf = vi.fn();
const tickerAdd = vi.fn();
const tickerRemove = vi.fn();
const update = vi.fn();
let reducedMotion = false;

vi.mock("lenis", () => ({
  default: vi.fn(() => ({ destroy, off, on, raf })),
}));

vi.mock("@/lib/gsap", () => ({
  gsap: {
    ticker: {
      add: tickerAdd,
      lagSmoothing: vi.fn(),
      remove: tickerRemove,
    },
  },
  ScrollTrigger: { refresh: vi.fn(), update },
}));

vi.mock("@/hooks/use-reduced-motion", () => ({
  useReducedMotion: () => reducedMotion,
}));

import { SmoothScrollProvider } from "@/components/providers/smooth-scroll-provider";

describe("SmoothScrollProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reducedMotion = false;
  });

  it("does not initialize smoothing when reduced motion is active", () => {
    reducedMotion = true;
    render(<SmoothScrollProvider>content</SmoothScrollProvider>);
    expect(on).not.toHaveBeenCalled();
    expect(tickerAdd).not.toHaveBeenCalled();
  });

  it("synchronizes Lenis and cleans up on unmount", () => {
    const { unmount } = render(
      <SmoothScrollProvider>
        <main>content</main>
      </SmoothScrollProvider>,
    );

    expect(on).toHaveBeenCalledWith("scroll", update);
    expect(tickerAdd).toHaveBeenCalledOnce();

    const tick = tickerAdd.mock.calls[0][0] as (time: number) => void;
    tick(1.5);
    expect(raf).toHaveBeenCalledWith(1500);

    unmount();
    expect(off).toHaveBeenCalledWith("scroll", update);
    expect(tickerRemove).toHaveBeenCalledWith(tick);
    expect(destroy).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 5: Confirm the provider test fails, then implement it**

Run:

```bash
npm test -- src/components/providers/smooth-scroll-provider.test.tsx
```

Expected: FAIL because the provider does not exist.

Create `src/components/providers/smooth-scroll-provider.tsx`:

```tsx
"use client";

import Lenis from "lenis";
import { useEffect, type PropsWithChildren } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function SmoothScrollProvider({ children }: PropsWithChildren) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    const lenis = new Lenis({
      autoRaf: false,
      smoothWheel: true,
      syncTouch: false,
    });
    const update = (time: number) => lenis.raf(time * 1000);

    let active = true;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    void fontsReady.then(() => {
      if (active) ScrollTrigger.refresh();
    });

    return () => {
      active = false;
      lenis.off("scroll", ScrollTrigger.update);
      gsap.ticker.remove(update);
      lenis.destroy();
    };
  }, [reducedMotion]);

  return children;
}
```

- [ ] **Step 6: Run infrastructure tests and type checking**

Run:

```bash
npm test -- src/hooks/use-reduced-motion.test.tsx src/components/providers/smooth-scroll-provider.test.tsx
npm run typecheck
```

Expected: all tests PASS and TypeScript exits 0.

- [ ] **Step 7: Review the task boundary**

Run:

```bash
git diff -- src/hooks/use-reduced-motion.ts src/hooks/use-reduced-motion.test.tsx src/lib/gsap.ts src/components/providers
```

Expected: lifecycle infrastructure only. Suggested commit message if authorized later: `feat: synchronize lenis with gsap`.

---

### Task 5: Implement the Pinned Guitar Scroll Story

**Files:**
- Create: `src/components/sections/guitar-experience.tsx`
- Create: `src/components/sections/guitar-experience.test.tsx`

**Interfaces:**
- Consumes: `ScrollSequenceHandle`, `ScrollSequence`, `useReducedMotion`, `gsap`, and `useGSAP`.
- Produces: `GuitarExperience({ framesFolder, frameCount }): JSX.Element` with section ID `craft`.

- [ ] **Step 1: Create the story component with scoped timelines**

Create `src/components/sections/guitar-experience.tsx`:

```tsx
"use client";

import { useRef } from "react";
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

export function GuitarExperience({
  framesFolder,
  frameCount,
}: GuitarExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const sequenceRef = useRef<ScrollSequenceHandle>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) {
        sequenceRef.current?.setProgress(1);
        gsap.set("[data-story-beat]", { clearProps: "all" });
        return;
      }

      const createStory = (end: string) => {
        const playhead = { progress: 0 };

        gsap.to(playhead, {
          progress: 1,
          ease: "none",
          onUpdate: () => sequenceRef.current?.setProgress(playhead.progress),
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end,
            pin: true,
            scrub: 0.75,
            invalidateOnRefresh: true,
          },
        });

        const items = gsap.utils.toArray<HTMLElement>("[data-story-beat]");
        gsap.set(items, { autoAlpha: 0, y: 28 });
        const textTimeline = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end,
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

      const media = gsap.matchMedia();
      media.add("(min-width: 1024px)", () => createStory("+=500%"));
      media.add(
        "(min-width: 768px) and (max-width: 1023px)",
        () => createStory("+=450%"),
      );
      media.add("(max-width: 767px)", () => createStory("+=400%"));

      return () => media.revert();
    },
    {
      scope: sectionRef,
      dependencies: [reducedMotion],
      revertOnUpdate: true,
    },
  );

  return (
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
            <p className="mb-3 text-xs font-medium tracking-[0.22em] text-accent uppercase">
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
  );
}
```

- [ ] **Step 2: Run type checking before styling around the component**

Run:

```bash
npm run typecheck
```

Expected: TypeScript exits 0. Resolve GSAP callback/type issues without changing public component props or responsive values.

- [ ] **Step 3: Add a focused static test for copy and reduced-motion semantics**

Create `src/components/sections/guitar-experience.test.tsx` that mocks `ScrollSequence`, `useGSAP`, and `useReducedMotion`, renders the component with reduced motion enabled, and asserts all three headings are present and the section does not use `overflow-hidden`:

```tsx
import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

vi.mock("@/components/scroll-sequence/scroll-sequence", () => ({
  ScrollSequence: () => <div data-testid="sequence" />,
}));
vi.mock("@/hooks/use-reduced-motion", () => ({
  useReducedMotion: () => true,
}));
vi.mock("@/lib/gsap", () => ({
  gsap: { set: vi.fn(), matchMedia: vi.fn() },
  useGSAP: (callback: () => void) => callback(),
}));

import { GuitarExperience } from "@/components/sections/guitar-experience";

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
});
```

- [ ] **Step 4: Run the focused test and complete suite**

Run:

```bash
npm test -- src/components/sections/guitar-experience.test.tsx
npm test
```

Expected: all tests PASS.

- [ ] **Step 5: Review the task boundary**

Run:

```bash
git diff -- src/components/sections/guitar-experience.tsx src/components/sections/guitar-experience.test.tsx
```

Expected: the pinned story and its semantic test only. Suggested commit message if authorized later: `feat: add pinned guitar scroll story`.

---

### Task 6: Build the Premium Server-Rendered Page and Feature Reveal

**Files:**
- Create: `src/components/motion/reveal-group.tsx`
- Create: `src/components/sections/hero.tsx`
- Create: `src/components/sections/features.tsx`
- Create: `src/components/sections/cta.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: `GuitarExperience`, `gsap`, `useGSAP`, and `useReducedMotion`.
- Produces: section IDs `craft` and `features`, and working CTA anchors to those IDs.

- [ ] **Step 1: Add the progressive feature reveal wrapper**

Create `src/components/motion/reveal-group.tsx`:

```tsx
"use client";

import { useRef, type PropsWithChildren } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { gsap, useGSAP } from "@/lib/gsap";

type RevealGroupProps = PropsWithChildren<{ className?: string }>;

export function RevealGroup({ children, className = "" }: RevealGroupProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) return;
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
```

Do not add CSS that hides `[data-reveal]` before JavaScript; content must remain visible without JS.

- [ ] **Step 2: Create the semantic hero**

Create `src/components/sections/hero.tsx`:

```tsx
export function Hero() {
  return (
    <header className="relative flex min-h-svh flex-col overflow-hidden px-6 pb-12 pt-8 md:px-10 lg:px-16">
      <nav aria-label="Primary" className="relative z-10 flex items-center justify-between">
        <a
          href="#top"
          className="text-sm font-semibold tracking-[0.16em] text-foreground uppercase"
        >
          Aster Instruments
        </a>
        <a
          href="#craft"
          className="rounded-full border border-line px-5 py-3 text-xs font-medium tracking-[0.14em] text-foreground uppercase transition-colors hover:bg-foreground hover:text-background"
        >
          Explore the craft
        </a>
      </nav>

      <div className="relative z-10 my-auto max-w-5xl py-20">
        <p className="mb-7 text-xs font-medium tracking-[0.24em] text-accent uppercase">
          The Aster One
        </p>
        <h1 className="max-w-5xl text-balance text-[clamp(3.5rem,9vw,8.5rem)] font-medium leading-[0.88] tracking-[-0.065em] text-foreground">
          Every note begins with what you can’t see.
        </h1>
        <p className="mt-8 max-w-xl text-pretty text-base leading-7 text-muted md:text-lg md:leading-8">
          Aster One is shaped from the inside out—each brace, curve, and
          connection tuned to let the instrument speak as a whole.
        </p>
      </div>

      <a
        href="#craft"
        className="relative z-10 flex min-h-11 w-fit items-center gap-3 text-xs font-medium tracking-[0.16em] text-muted uppercase"
      >
        <span className="h-px w-10 bg-line" />
        Scroll to explore
      </a>
      <div className="hero-glow" aria-hidden="true" />
    </header>
  );
}
```

- [ ] **Step 3: Create the feature section**

Create `src/components/sections/features.tsx`:

```tsx
import { RevealGroup } from "@/components/motion/reveal-group";

const features = [
  {
    number: "01",
    title: "Solid spruce voice",
    copy: "A responsive top selected for clarity, warmth, and headroom.",
  },
  {
    number: "02",
    title: "Hand-tuned architecture",
    copy: "Every brace is voiced to move energy without excess weight.",
  },
  {
    number: "03",
    title: "Built for balance",
    copy: "Neck, body, and bridge align as one continuous playing system.",
  },
] as const;

export function Features() {
  return (
    <section id="features" aria-labelledby="features-heading" className="px-6 py-28 md:px-10 md:py-40 lg:px-16">
      <div className="mx-auto max-w-[1440px]">
        <p className="text-xs font-medium tracking-[0.22em] text-accent uppercase">
          Designed as a whole
        </p>
        <h2 id="features-heading" className="mt-5 max-w-3xl text-balance text-4xl font-medium tracking-[-0.045em] text-foreground md:text-6xl lg:text-7xl">
          Nothing added without a reason. Nothing left unresolved.
        </h2>

        <RevealGroup className="mt-16 grid gap-4 md:mt-24 md:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.number} data-reveal className="min-h-72 rounded-[1.75rem] border border-line bg-surface p-7 md:min-h-80 md:p-8">
              <p className="text-xs tracking-[0.18em] text-muted uppercase">
                {feature.number}
              </p>
              <div className="mt-28 md:mt-32">
                <h3 className="text-2xl font-medium tracking-[-0.035em] text-foreground">
                  {feature.title}
                </h3>
                <p className="mt-4 max-w-xs text-sm leading-6 text-muted md:text-base">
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
```

- [ ] **Step 4: Create the CTA and footer**

Create `src/components/sections/cta.tsx`:

```tsx
export function CTA() {
  return (
    <section className="px-6 pb-8 pt-20 md:px-10 md:pt-28 lg:px-16">
      <div className="mx-auto max-w-[1440px] rounded-[2rem] bg-foreground px-6 py-20 text-background md:px-14 md:py-28 lg:px-20">
        <p className="text-xs font-medium tracking-[0.22em] text-background/55 uppercase">
          Aster One
        </p>
        <h2 className="mt-6 max-w-4xl text-balance text-5xl font-medium leading-[0.95] tracking-[-0.055em] md:text-7xl lg:text-8xl">
          Hear the whole instrument.
        </h2>
        <div className="mt-12 flex flex-col gap-4 sm:flex-row">
          <a href="#features" className="inline-flex min-h-12 items-center justify-center rounded-full bg-background px-7 text-sm font-medium text-foreground transition-transform hover:-translate-y-0.5">
            Discover Aster One
          </a>
          <a href="#craft" className="inline-flex min-h-12 items-center justify-center rounded-full border border-background/25 px-7 text-sm font-medium text-background transition-colors hover:bg-background/10">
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
```

- [ ] **Step 5: Replace the starter page composition**

Replace `src/app/page.tsx` with:

```tsx
import { CTA } from "@/components/sections/cta";
import { Features } from "@/components/sections/features";
import { GuitarExperience } from "@/components/sections/guitar-experience";
import { Hero } from "@/components/sections/hero";

export default function Home() {
  return (
    <main id="top" className="overflow-clip bg-background">
      <Hero />
      <GuitarExperience framesFolder="/frames/guitar" frameCount={240} />
      <Features />
      <CTA />
    </main>
  );
}
```

- [ ] **Step 6: Replace starter CSS with Tailwind v4 tokens and base rules**

Replace `src/app/globals.css` with:

```css
@import "tailwindcss";

:root {
  --background: #f4f2ed;
  --surface: #e9e6df;
  --foreground: #181816;
  --muted: #625f58;
  --accent: #92754a;
  --line: rgba(24, 24, 22, 0.12);
}

@theme inline {
  --color-background: var(--background);
  --color-surface: var(--surface);
  --color-foreground: var(--foreground);
  --color-muted: var(--muted);
  --color-accent: var(--accent);
  --color-line: var(--line);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

* {
  box-sizing: border-box;
}

html {
  background: var(--background);
}

body {
  margin: 0;
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-geist-sans), Arial, Helvetica, sans-serif;
  text-rendering: optimizeLegibility;
}

::selection {
  background: rgba(146, 117, 74, 0.22);
}

a:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 4px;
}

.hero-glow {
  position: absolute;
  right: -12rem;
  bottom: -18rem;
  width: min(48rem, 78vw);
  aspect-ratio: 1;
  border-radius: 999px;
  background: radial-gradient(circle, rgba(146, 117, 74, 0.14), transparent 68%);
  filter: blur(18px);
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

The starter layout already exposes `--font-geist-sans`; Task 7 keeps that variable when replacing the layout.

- [ ] **Step 7: Run tests, lint, and type checking**

Run:

```bash
npm test
npm run lint
npm run typecheck
```

Expected: all tests PASS; ESLint and TypeScript exit 0. Correct formatter/style complaints without changing approved copy or animation values.

- [ ] **Step 8: Review the task boundary**

Run:

```bash
git diff -- src/app/page.tsx src/app/globals.css src/components/motion src/components/sections
```

Expected: premium page composition and reveal behavior; no metadata changes yet. Suggested commit message if authorized later: `feat: build aster one landing page`.

---

### Task 7: Complete Metadata, Social Image, and Root Layout

**Files:**
- Modify: `src/app/layout.tsx`
- Create: `src/app/opengraph-image.tsx`

**Interfaces:**
- Consumes: `SmoothScrollProvider` and existing Geist font exports.
- Produces: semantic English root document, complete metadata without invented origin, typed viewport settings, and a generated social card.

- [ ] **Step 1: Replace starter metadata and wire the provider**

Replace `src/app/layout.tsx` with:

```tsx
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SmoothScrollProvider } from "@/components/providers/smooth-scroll-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Aster One — Every note begins within",
    template: "%s · Aster Instruments",
  },
  description:
    "Explore the Aster One acoustic guitar from the inside out—240 moments revealing an instrument shaped for resonance.",
  applicationName: "Aster Instruments",
  keywords: [
    "acoustic guitar",
    "guitar craftsmanship",
    "Aster One",
    "luthiery",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "Aster One — Every note begins within",
    description:
      "A 240-frame exploration of an acoustic guitar shaped from the inside out.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aster One — Every note begins within",
    description:
      "A 240-frame exploration of an acoustic guitar shaped from the inside out.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f4f2ed",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 2: Add a generated Open Graph image**

Create `src/app/opengraph-image.tsx`:

```tsx
import { ImageResponse } from "next/og";

export const alt = "Aster One acoustic guitar — shaped from the inside out";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "stretch",
        background: "#f4f2ed",
        color: "#181816",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        justifyContent: "space-between",
        padding: "64px 72px",
        width: "100%",
      }}
    >
      <div style={{ fontSize: 24, letterSpacing: "0.16em", textTransform: "uppercase" }}>
        Aster Instruments
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        <div style={{ color: "#92754a", fontSize: 22, letterSpacing: "0.2em", textTransform: "uppercase" }}>
          The Aster One
        </div>
        <div style={{ fontSize: 76, fontWeight: 500, letterSpacing: "-0.055em", lineHeight: 0.95, maxWidth: 950 }}>
          Every note begins with what you can’t see.
        </div>
      </div>
    </div>,
    size,
  );
}
```

- [ ] **Step 3: Run static verification and production build**

Run:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Expected: all commands exit 0; Next.js reports `/` and `/opengraph-image` without build errors. Do not add `metadataBase` merely to silence a warning; no production origin is known.

- [ ] **Step 4: Review the task boundary**

Run:

```bash
git diff -- src/app/layout.tsx src/app/opengraph-image.tsx src/app/globals.css
```

Expected: SEO/root-shell changes only. Suggested commit message if authorized later: `feat: add production metadata and social card`.

---

### Task 8: Run Real Browser Verification and Fix Observed Regressions

**Files:**
- Modify only files implicated by an observed verification failure.
- Create: none.

**Interfaces:**
- Consumes: the complete application.
- Produces: evidence that the real runtime meets desktop, mobile, scrolling, fallback, accessibility, and network requirements.

- [ ] **Step 1: Run the complete automated gate**

Run:

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

Expected: every command exits 0. Do not continue to browser verification with a failing gate.

- [ ] **Step 2: Start the actual app and wait for readiness**

Run `npm run dev` as a background process. Wait for both success and failure signals; readiness is the Next.js `Ready` message, while terminal errors, uncaught exceptions, address conflicts, or process exit are failures.

Expected: the app serves at the URL printed by Next.js, normally `http://localhost:3000`.

- [ ] **Step 3: Verify the desktop flow at 1440×900**

Using the browser automation tools:

1. Resize to `1440 × 900`.
2. Navigate to `/`.
3. Confirm the H1, hero copy, and both hero links are present before scrolling.
4. Confirm the canvas is `1440 × 900` in CSS pixels and its backing store is at most `2880 × 1800`.
5. Confirm `canvas.dataset.frame` begins at `1` once frame 1 loads.
6. Scroll through the pinned section in increments; verify the canvas remains centered, text beats animate independently, and frame numbers increase.
7. At the bottom of the pinned distance, confirm `canvas.dataset.frame` reaches `240` after the catch-up RAF completes.
8. Confirm the section releases and all three feature cards plus the CTA are reachable.

Expected: no abrupt blank frame, no horizontal overflow, no unexpected page jump at pin entry/release.

- [ ] **Step 4: Verify network and console health**

Inspect browser network requests filtered to `/frames/guitar/` and console messages.

Expected:

- Exactly the normalized range `frame-001.jpg` through `frame-240.jpg` is requested.
- No frame request returns 404/500.
- No hydration, GSAP target, ResizeObserver, Canvas, or Lenis errors appear.
- The source watermark remains visible and unmodified.

- [ ] **Step 5: Verify mobile behavior at 390×844**

1. Resize to `390 × 844`.
2. Reload the page.
3. Confirm no horizontal scroll.
4. Confirm the entire 16:9 guitar remains visible with neutral space above and below.
5. Confirm story copy uses the lower tonal overlay and remains readable.
6. Confirm touch-sized links are at least 44 CSS pixels high.
7. Scroll through the `+=400%` story distance and confirm pin release before features.
8. Simulate an orientation resize and confirm the current frame redraws without resetting to frame 1.

Expected: centered contain behavior, stable `100dvh`, and no cropped instrument.

- [ ] **Step 6: Verify reduced motion in the real browser**

Use Playwright media emulation with `reducedMotion: "reduce"`, then reload.

Expected:

- No Lenis smooth-scroll instance is active.
- The craft section is not pinned and has normal document height.
- The canvas settles on frame 240.
- All three narrative articles and feature cards are visible without opacity animation.
- Keyboard Tab navigation reaches the primary links with a visible focus outline.

- [ ] **Step 7: Exercise failure fallback**

Temporarily block one middle frame request in browser automation, reload, and scroll across that target. Do not rename or delete the actual asset.

Expected: the canvas retains/draws the nearest loaded frame; no blank canvas and no uncaught exception. Remove the browser route block after the check.

- [ ] **Step 8: Re-run the automated gate after any browser-found fixes**

Run:

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

Expected: all commands exit 0 after the final code state.

- [ ] **Step 9: Inspect the complete working tree without committing**

Run:

```bash
git status --short
git diff --stat
git diff --check
```

Expected:

- Pre-existing package changes remain present and now include only intentional dependency/script additions.
- New source, tests, design docs, plan, import script, and 240 frame files are listed.
- `git diff --check` reports no whitespace errors.

Suggested final commit message if the user later explicitly authorizes a commit: `feat: build aster one scroll sequence landing page`.
