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
