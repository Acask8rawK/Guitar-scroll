"use client";

import Image from "next/image";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";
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
  const fallbackUrl = getFrameUrl(framesFolder, 0, frameCount);
  const [failedFallbackUrl, setFailedFallbackUrl] = useState<string | null>(
    null,
  );
  const fallbackImageFailed = failedFallbackUrl === fallbackUrl;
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
      {fallbackImageFailed ? (
        <div
          role="img"
          aria-label="Aster One acoustic guitar"
          className={`absolute inset-0 flex items-center justify-center bg-surface px-6 text-center transition-opacity duration-300 ${
            status.hasPainted ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="rounded-2xl border border-line bg-background px-8 py-7">
            <p className="text-xs font-medium tracking-[0.2em] text-accent-ink uppercase">
              Aster One
            </p>
            <p className="mt-3 text-sm text-muted">
              Instrument preview unavailable
            </p>
          </div>
        </div>
      ) : (
        <Image
          src={fallbackUrl}
          alt="Aster One acoustic guitar"
          fill
          preload
          unoptimized
          sizes="100vw"
          onError={() => setFailedFallbackUrl(fallbackUrl)}
          className={`object-contain transition-opacity duration-300 ${
            status.hasPainted ? "opacity-0" : "opacity-100"
          }`}
        />
      )}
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
          className="absolute bottom-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-background px-4 py-2 text-xs font-medium tracking-[0.12em] text-foreground uppercase"
        >
          Preparing the instrument · {percentage}%
        </p>
      )}
    </div>
  );
});
