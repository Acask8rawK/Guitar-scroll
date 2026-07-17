"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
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

const useClientLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

type SequenceStatus = {
  loaded: number;
  failed: number;
  total: number;
  firstFrameLoaded: boolean;
  hasPainted: boolean;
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
  const hasPaintedRef = useRef(false);
  const frameRafRef = useRef<number | null>(null);
  const statusRafRef = useRef<number | null>(null);
  const [status, setStatus] = useState<SequenceStatus>({
    loaded: 0,
    failed: 0,
    total: frameCount,
    firstFrameLoaded: false,
    hasPainted: false,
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
        hasPainted: hasPaintedRef.current,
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

      const prefersReducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia(reducedMotionQuery).matches;
      if (prefersReducedMotion && !loadedRef.current[requestedIndex]) return;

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
      if (!hasPaintedRef.current) {
        hasPaintedRef.current = true;
        setStatus((current) => ({ ...current, hasPainted: true }));
      }
    },
    [canvasRef],
  );

  const tick = useCallback(
    function runTick() {
      frameRafRef.current = null;
      const target = targetRef.current;
      const current = currentRef.current;

      if (!Number.isFinite(target) || !Number.isFinite(current)) {
        currentRef.current = 0;
        targetRef.current = 0;
        return;
      }

      if (current !== target) {
        directionRef.current = target > current ? 1 : -1;
        currentRef.current = stepToward(current, target);
      }

      draw(currentRef.current);

      if (currentRef.current !== targetRef.current) {
        frameRafRef.current = requestAnimationFrame(runTick);
      }
    },
    [draw],
  );

  const scheduleTick = useCallback(() => {
    if (frameRafRef.current === null) {
      frameRafRef.current = requestAnimationFrame(tick);
    }
  }, [tick]);

  const setFrame = useCallback(
    (frameIndex: number) => {
      if (!Number.isFinite(frameIndex)) return;

      const next = clamp(Math.round(frameIndex), 0, frameCount - 1);
      const prefersReducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia(reducedMotionQuery).matches;

      if (prefersReducedMotion) {
        if (next !== currentRef.current) {
          directionRef.current = next > currentRef.current ? 1 : -1;
        }
        currentRef.current = next;
        targetRef.current = next;

        if (frameRafRef.current !== null) {
          cancelAnimationFrame(frameRafRef.current);
          frameRafRef.current = null;
        }
        if (loadedRef.current[next]) scheduleTick();
        return;
      }

      if (next === targetRef.current) return;

      directionRef.current = next > currentRef.current ? 1 : -1;
      targetRef.current = next;
      scheduleTick();
    },
    [frameCount, scheduleTick],
  );

  const setProgress = useCallback(
    (progress: number) => {
      if (!Number.isFinite(progress)) return;
      setFrame(progressToFrameIndex(progress, frameCount));
    },
    [frameCount, setFrame],
  );

  const redraw = useCallback(() => {
    scheduleTick();
  }, [scheduleTick]);

  useClientLayoutEffect(() => {
    let active = true;
    let preloadTimer: ReturnType<typeof setTimeout> | null = null;
    const pendingSettlers = new Set<() => void>();
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia(reducedMotionQuery).matches;
    const priorityIndex = prefersReducedMotion ? frameCount - 1 : 0;
    const preloadIndexes = Array.from(
      { length: frameCount },
      (_, index) => index,
    ).filter((index) => index !== priorityIndex);

    imagesRef.current = Array.from({ length: frameCount }, () => null);
    loadedRef.current = Array.from({ length: frameCount }, () => false);
    failedRef.current = Array.from({ length: frameCount }, () => false);
    currentRef.current = priorityIndex;
    targetRef.current = priorityIndex;
    hasPaintedRef.current = false;
    setStatus({
      loaded: 0,
      failed: 0,
      total: frameCount,
      firstFrameLoaded: false,
      hasPainted: false,
      ready: false,
    });

    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      delete canvas.dataset.frame;
    }

    const loadFrame = (index: number) =>
      new Promise<void>((resolve) => {
        const image = new Image();
        let settled = false;
        const settle = () => {
          if (settled) return;
          settled = true;
          pendingSettlers.delete(settle);
          resolve();
        };

        pendingSettlers.add(settle);
        image.decoding = "async";
        imagesRef.current[index] = image;
        image.onload = () => {
          if (settled) return;

          if (active) {
            loadedRef.current[index] = true;
            publishStatus();
            if (
              index === priorityIndex ||
              index === currentRef.current ||
              (!prefersReducedMotion &&
                !loadedRef.current[currentRef.current])
            ) {
              scheduleTick();
            }
          }
          settle();
        };
        image.onerror = () => {
          if (settled) return;

          if (active) {
            failedRef.current[index] = true;
            publishStatus();
            if (index === currentRef.current) scheduleTick();
          }
          settle();
        };
        image.src = getFrameUrl(framesFolder, index, frameCount);
      });

    void loadFrame(priorityIndex);

    const loadBatches = async () => {
      let start = 0;

      while (active && start < preloadIndexes.length) {
        const end = Math.min(start + 12, preloadIndexes.length);
        const batch = preloadIndexes
          .slice(start, end)
          .map((index) => loadFrame(index));
        await Promise.all(batch);
        start = end;
      }
    };

    preloadTimer = setTimeout(() => {
      preloadTimer = null;
      void loadBatches();
    }, 0);

    const handleResize = () => scheduleTick();
    const observer = new ResizeObserver(handleResize);
    if (canvas) observer.observe(canvas);
    window.addEventListener("resize", handleResize);

    return () => {
      active = false;
      if (preloadTimer !== null) clearTimeout(preloadTimer);
      observer.disconnect();
      window.removeEventListener("resize", handleResize);

      imagesRef.current.forEach((image) => {
        if (!image) return;
        image.onload = null;
        image.onerror = null;
        image.removeAttribute("src");
      });
      pendingSettlers.forEach((settle) => settle());
      pendingSettlers.clear();
      imagesRef.current = [];
      loadedRef.current = [];
      failedRef.current = [];

      [frameRafRef, statusRafRef].forEach((ref) => {
        if (ref.current !== null) cancelAnimationFrame(ref.current);
        ref.current = null;
      });
    };
  }, [canvasRef, frameCount, framesFolder, publishStatus, scheduleTick]);

  return { redraw, setFrame, setProgress, status };
}
