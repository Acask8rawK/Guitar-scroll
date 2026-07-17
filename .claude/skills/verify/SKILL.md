---
name: verify
summary: Run and verify the Aster One scroll-sequence landing page in a real browser.
---

# Aster One Runtime Verification

1. Start the app on an unused port:
   `npm run dev -- --hostname 127.0.0.1 --port 3110`
2. Open the printed local URL in Playwright.
3. Desktop (`1440x900`): confirm hero fits one viewport, canvas begins at frame 1, the craft section pins, mid-scroll shows one narrative beat, the sequence reaches frame 240, the section releases, and feature cards reveal.
4. Mobile (`390x844`): confirm no horizontal overflow, 44px+ targets, full contained guitar, lower story overlay, and single-column features.
5. Increase the resource-timing buffer before reload and verify all 240 contiguous `/frames/guitar/frame-NNN.jpg` resources load.
6. Emulate `prefers-reduced-motion: reduce`: require no pin spacer, frame 240, all story beats/cards visible, and no animation transforms.
7. Use a JavaScript-disabled context: require the static three-article story, final fallback image, no overlap, and no body `<style>` element.
8. Abort one middle frame request and scroll across it: the canvas must remain opaque using a neighboring loaded frame without a page error.
9. Resize across the 768px breakpoint while pinned: `scrollY` and a non-1 sequence frame must survive.
10. Inspect console/network health, keyboard focus outlines, metadata, and `/opengraph-image` (`image/png`, `1200x630`).

The dev server may emit the known multiple-lockfile workspace-root warning. A Canvas2D `willReadFrequently` warning appears only if verification itself calls `getImageData` repeatedly.
