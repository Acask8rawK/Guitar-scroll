# Guitar Scroll Landing Page Design

**Date:** 2026-07-14  
**Status:** Approved for implementation planning

## 1. Goal

Build a production-ready, responsive landing page for a fictional premium acoustic guitar called **Aster One**. The experience uses a centered canvas image sequence controlled by a pinned GSAP ScrollTrigger, with Lenis smooth scrolling and independently animated narrative text.

The implementation must:

- Use the existing Next.js App Router, TypeScript, Tailwind CSS v4, GSAP, ScrollTrigger, and Lenis stack.
- Keep the initialized **Next.js 16** version, as approved by the user, rather than downgrading to Next.js 15.
- Use all **240** provided JPEG frames in ascending order.
- Preserve semantic, SEO-friendly server-rendered content around narrow client-side animation boundaries.
- Avoid Three.js and Framer Motion.
- Remain usable on mobile, with reduced motion, with JavaScript disabled, and when individual frames fail.

## 2. Confirmed Decisions

- Framework: retain Next.js 16.2.x and React 19.
- Source structure: retain the existing `src/` convention.
- Sequence range: frames `001` through `240`.
- Sequence direction: assembled guitar to exploded view.
- Mobile image fit: center and contain the complete 16:9 image; do not crop the guitar to cover a portrait viewport.
- Content: use complete fictional Aster One brand and product copy.
- Architecture: server-rendered page shell plus an isolated client animation engine.
- Source frames: retain the supplied watermarked images for this implementation, while documenting that they must be replaced before a public production launch.

## 3. Existing Project Constraints

The repository is an almost-unmodified Create Next App project using:

- Next.js 16.2.10
- React 19.2.4
- TypeScript 5.9
- Tailwind CSS 4.3
- GSAP 3.15
- Lenis 1.3

`package.json` and `package-lock.json` contain pre-existing, uncommitted GSAP and Lenis changes. Implementation must preserve these changes rather than reset or overwrite them.

The external frame source is:

`C:\Users\acask8rawk\Documents\JSC STUFF\Coba-Animate\guitar-frames`

It contains 240 contiguous 1920×1080 JPEG files named `ezgif-frame-001.jpg` through `ezgif-frame-240.jpg`, totaling approximately 9 MiB. The frames visibly contain a Veo watermark.

## 4. Source and Folder Structure

The implementation will use:

```text
src/
  app/
    globals.css
    layout.tsx
    page.tsx
  components/
    motion/
      reveal-group.tsx
    providers/
      smooth-scroll-provider.tsx
    scroll-sequence/
      scroll-sequence.tsx
    sections/
      hero.tsx
      guitar-experience.tsx
      features.tsx
      cta.tsx
  hooks/
    use-image-sequence.ts
  lib/
    gsap.ts
    sequence.ts
    sequence.test.ts
public/
  frames/
    guitar/
      frame-001.jpg
      ...
      frame-240.jpg
```

The external images will be copied into `public/frames/guitar/` and normalized to `frame-NNN.jpg`. Runtime code will never depend on an absolute local filesystem path.

## 5. Component Architecture

### 5.1 Root layout

`src/app/layout.tsx` remains a Server Component. It will:

- Load the existing Geist font through `next/font`.
- Export complete production `metadata`.
- Export a separate typed `viewport` value for theme color and viewport settings, following the App Router API.
- Set the document language.
- Wrap page content with `SmoothScrollProvider`.

### 5.2 Page composition

`src/app/page.tsx` remains a Server Component and composes:

1. `Hero`
2. `GuitarExperience`
3. `Features`
4. `CTA`

Static page copy remains present in the initial HTML for SEO, accessibility, and resilience.

### 5.3 SmoothScrollProvider

`src/components/providers/smooth-scroll-provider.tsx` is a client-only provider with no visual wrapper semantics. It will:

- Register ScrollTrigger once through the centralized GSAP module.
- Create one Lenis instance with `autoRaf: false`.
- Keep native touch behavior rather than forcing desktop-style smoothing on touch input.
- Send Lenis scroll events to `ScrollTrigger.update()`.
- Call `lenis.raf(time * 1000)` from the GSAP ticker. GSAP's ticker is backed by `requestAnimationFrame`; this is Lenis's documented GSAP synchronization pattern.
- Disable GSAP lag smoothing for direct scroll synchronization.
- On unmount, remove the ticker callback and scroll listener, then destroy Lenis.
- Skip smooth scrolling entirely when `prefers-reduced-motion: reduce` is active.

### 5.4 ScrollSequence

`src/components/scroll-sequence/scroll-sequence.tsx` is a reusable client component. Its required props are:

```ts
type ScrollSequenceProps = {
  framesFolder: string;
  frameCount: number;
};
```

The component also supports `className?: string` for placement without adding product-specific behavior.

The component exposes an imperative handle so animation code can update frames without causing React renders:

```ts
type ScrollSequenceHandle = {
  setFrame(frameIndex: number): void;
  setProgress(progress: number): void;
  redraw(): void;
};
```

`setProgress(0)` maps to frame 1; `setProgress(1)` maps to frame 240. Input values are clamped.

The component renders:

- A viewport-sized decorative canvas.
- A small, accessible loading status outside the canvas while preloading is in progress.
- A static-image fallback for unavailable canvas/JavaScript scenarios.

### 5.5 useImageSequence

`src/hooks/use-image-sequence.ts` owns the canvas engine:

- Build normalized frame URLs from `framesFolder`, `frameCount`, and one-based frame indices.
- Load frame 1 first and draw it as soon as its image is available.
- Preload all remaining images in batches of 12, yielding between batches so hydration and user input are not monopolized.
- Retain the image objects so loaded frames remain reusable, while avoiding an explicit eager `decode()` of all 240 full-HD images at once.
- Track successfully loaded and failed frames.
- Coalesce canvas renders and resize work through `requestAnimationFrame`.
- Draw only when the frame or viewport size changes.
- Advance toward the latest target frame one intermediate index at a time so normal scrubbed scrolling does not jump over sequence frames.
- If a frame failed, select the closest successfully loaded frame in the requested direction.
- Cancel scheduled RAF work and detach observers/listeners on unmount.

### 5.6 GuitarExperience

`src/components/sections/guitar-experience.tsx` is the only product-specific scroll-story controller. It will:

- Render the pinned stage, `ScrollSequence`, narrative overlays, and loading presentation.
- Use the official GSAP React integration with a scope ref. It creates a scoped `gsap.context()` and reverts that context during cleanup.
- Use `gsap.matchMedia()` to create a ScrollTrigger with:
  - `start: "top top"`
  - `end: "+=500%"` above 1024 px, `end: "+=450%"` from 768–1023 px, and `end: "+=400%"` below 768 px
  - `pin: true`
  - `scrub: 0.75`
  - `invalidateOnRefresh: true`
- Map ScrollTrigger progress directly to the sequence handle.
- Animate text on separate timeline tracks so copy can enter and leave without changing canvas layout or positioning.
- Refresh ScrollTrigger after fonts and initial stage geometry are stable, not after each frame load.
- Revert all GSAP context work on unmount.

### 5.7 RevealGroup and static sections

`src/components/motion/reveal-group.tsx` is a small client wrapper that receives server-rendered children. It will:

- Scope its selectors to its own root.
- Fade and raise descendants marked with `data-reveal` when the feature grid enters the viewport.
- Apply a short restrained stagger through a scoped GSAP context.
- Render children fully visible when reduced motion is active or JavaScript does not run.
- Revert its context and ScrollTrigger on unmount.

`Hero`, `Features`, and `CTA` remain focused on semantic content and layout. `Features` passes its three server-rendered cards through `RevealGroup`, keeping animation mechanics out of the section component.

## 6. Visual Design

### 6.1 Design language

The page uses a warm premium editorial palette exposed as CSS theme tokens:

- Warm ivory background: `#f4f2ed`
- Soft stone secondary surfaces: `#e9e6df`
- Near-black charcoal typography: `#181816`
- Muted body copy: `#625f58`
- Restrained muted-brass details: `#92754a`
- Hairline border: `rgba(24, 24, 22, 0.12)`

The design favors large type, tight display tracking, narrow body-copy measure, thin borders, and substantial whitespace. Depth comes from gentle gradients and tonal contrast rather than heavy shadows or glassmorphism.

The design should feel inspired by Apple's restraint and pacing without copying Apple-specific branding or layouts.

### 6.2 Hero

The hero uses `min-height: 100svh` and includes:

- `Aster Instruments` wordmark
- Eyebrow: `The Aster One`
- H1: `Every note begins with what you can’t see.`
- Supporting copy: `Aster One is shaped from the inside out—each brace, curve, and connection tuned to let the instrument speak as a whole.`
- A restrained `Scroll to explore` cue

The hero prioritizes typography and whitespace so the sequence reveal feels deliberate.

### 6.3 Pinned sequence

The canvas fills the viewport and remains centered throughout pinning. The guitar uses contain geometry at every viewport size.

Narrative beats:

1. `Shaped for resonance.`
2. `Balanced by hand.`
3. `Two hundred forty moments. One instrument.`

Desktop text can alternate between safe left and right regions. Mobile text uses a lower overlay with enough tonal backing or gradient contrast to remain legible. Text movement never resizes or repositions the canvas.

The final exploded frame holds briefly before the pinned stage releases.

### 6.4 Features

After the sequence releases, three cards fade upward with restrained stagger:

- **Solid spruce voice** — `A responsive top selected for clarity, warmth, and headroom.`
- **Hand-tuned architecture** — `Every brace is voiced to move energy without excess weight.`
- **Built for balance** — `Neck, body, and bridge align as one continuous playing system.`

Cards use soft tonal surfaces, thin borders, modest corner radii, and no heavy shadows.

### 6.5 CTA

The closing section contains:

- Headline: `Hear the whole instrument.`
- Primary CTA: `Discover Aster One`
- Secondary action: `Explore the craft`
- A quiet minimal footer treatment

Links must use real anchors and visible keyboard focus styles. Until product routes exist, the primary CTA targets `#features` and the secondary action targets `#craft`; both IDs must resolve on the page.

## 7. Canvas Rendering Specification

### 7.1 Sizing

- CSS canvas dimensions: `100vw × 100dvh` within the pinned viewport.
- Backing-store dimensions: CSS pixel dimensions multiplied by `min(devicePixelRatio, 2)`.
- Reset the canvas transform before applying the current DPR scale on every resize.
- Resize preserves and redraws the current frame; it never resets to frame 1.

### 7.2 Contain geometry

For image size `(imageWidth, imageHeight)` and viewport `(canvasWidth, canvasHeight)`:

```text
scale = min(canvasWidth / imageWidth, canvasHeight / imageHeight)
drawWidth = imageWidth × scale
drawHeight = imageHeight × scale
x = (canvasWidth - drawWidth) / 2
y = (canvasHeight - drawHeight) / 2
```

Clear the full viewport before drawing each frame.

### 7.3 Frame path convention

For `framesFolder="/frames/guitar"` and `frameCount=240`:

```text
/frames/guitar/frame-001.jpg
...
/frames/guitar/frame-240.jpg
```

Padding width is at least three digits and increases when `frameCount` requires it. The first public frame is one-based; internal arrays are zero-based.

### 7.4 Progress mapping

```text
targetIndex = round(clamp(progress, 0, 1) × (frameCount - 1))
```

The RAF renderer moves the displayed index toward `targetIndex` in sequence. ScrollTrigger scrub damping and Lenis smoothing prevent large normal-input discontinuities. A large programmatic jump may require a brief visual catch-up rather than dropping intermediate indexes.

## 8. Loading and Failure States

- Frame 1 is a priority request and paints immediately when available.
- Remaining frames begin preloading after hydration without blocking the hero's server-rendered content.
- Loading progress is visually quiet and announced with a polite status region.
- The pinned interaction can begin before all images complete, but unavailable targets use the closest loaded frame until their source is ready.
- A failed frame never clears the canvas or throws during scroll.
- If every sequence image fails, show the static fallback and keep all HTML narrative content readable.
- Network/image errors are contained locally; there is no retry loop that can create uncontrolled traffic.

## 9. Responsive Behavior

### Desktop

- Use the `+=500%` ScrollTrigger distance above 1024 px.
- Narrative copy alternates sides while respecting a centered sequence safe area.
- Large display typography and generous page gutters.

### Tablet

- Use the `+=450%` ScrollTrigger distance from 768–1023 px.
- Reduce text sizes and gutters.
- Keep the canvas contained and centered.

### Mobile

- Use the `+=400%` ScrollTrigger distance below 768 px.
- Use `100dvh` to account for browser chrome.
- Preserve native touch behavior.
- Keep the full 16:9 frame visible with neutral space above and below.
- Place narrative copy in a lower safe overlay rather than beside the guitar.
- Keep controls and links at least 44 CSS pixels high where applicable.
- Avoid hover-only information or interactions.

## 10. Reduced Motion

When `prefers-reduced-motion: reduce` is active:

- Do not initialize Lenis smoothing.
- Do not pin or scrub the sequence.
- Render a static final composition.
- Place all narrative copy in normal document flow.
- Disable non-essential fades, staggers, and parallax-like movement.

The page must retain complete meaning and navigation in this mode.

## 11. Accessibility

- Exactly one H1, followed by logical H2/H3 hierarchy.
- Canvas is decorative and marked `aria-hidden="true"`.
- Equivalent product meaning exists in text, not only in pixels or motion.
- Loading status uses non-disruptive live-region semantics.
- Text and UI meet WCAG AA contrast targets.
- Focus indicators are clearly visible and not removed.
- Links use descriptive labels.
- Reduced-motion handling applies to JavaScript and CSS animation.

## 12. SEO and Metadata

The root layout will replace starter metadata with:

- Product-specific title and title template
- Clear description
- Metadata base when an actual production origin is available; avoid inventing a deployment URL
- Open Graph and Twitter card data
- Robots indexing settings
- A separate App Router `viewport` export containing theme color and viewport settings
- Canonical URL only when a real production URL exists

The page's primary heading, feature copy, and CTA content are server-rendered. The canvas does not carry essential indexable content.

## 13. Performance Requirements

- Do not store current frame in React state during scrolling.
- Do not allocate images, canvases, or large arrays inside the scroll callback.
- Draw at most once per browser paint.
- Cap canvas DPR at 2.
- Keep static sections outside the client animation boundary.
- Use the existing optimized local font integration.
- Avoid continuous observers or timers when the experience is unmounted.
- Run ScrollTrigger refresh only for real geometry changes.
- Start sequence loading after critical hero rendering so 240 image requests do not unnecessarily compete with initial text/font work.

The compressed sequence is approximately 9 MiB. Full preloading is retained because it is an explicit requirement. The implementation must avoid eager full-set decoding that could multiply memory usage on mobile.

## 14. Testing and Verification

### Automated tests

Add Vitest with a jsdom environment and Testing Library where component rendering is required. Cover:

- One-based normalized path generation and padding
- Progress clamping and progress-to-frame mapping
- Centered contain geometry
- Nearest-loaded-frame fallback
- Frame stepping toward forward and reverse targets

With mocked `Image`, canvas, `ResizeObserver`, and RAF APIs, cover:

- First-frame draw after load
- Requests issued for all configured frames
- Current-frame redraw after resize
- RAF and listener cleanup on unmount

### Static verification

Run:

- ESLint
- TypeScript checking
- Automated tests
- Next.js production build

### End-to-end browser verification

Run the actual development or production server and verify:

- Desktop and mobile viewport layouts
- Initial first-frame rendering
- All 240 frame requests and absence of unexpected 404s
- Scroll direction from frame 1 to frame 240
- Smooth pin entry and release
- Independent text timing
- Resize/orientation changes
- Reduced-motion behavior
- Keyboard navigation and focus visibility
- Browser console errors and failed network requests

## 15. Asset Caveat

The supplied frames visibly include a Veo watermark. The implementation must preserve the provided assets and must not attempt to remove or obscure the watermark. Before public production launch, replace the sequence with properly licensed, watermark-free assets using the same normalized file convention.

## 16. Out of Scope

- Three.js or other WebGL scene rendering
- Framer Motion
- CMS integration
- Ecommerce or checkout flows
- Authentication
- Analytics or consent tooling
- Backend APIs
- Asset watermark removal
- New deployment infrastructure
