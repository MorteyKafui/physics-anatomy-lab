# Landing pictures

`hero-pendulum.webp` is the still layer of the simple pendulum's Anatomy figure
(`PendulumBench` from `@pa/apparatus`, `layer="still"`, `length` 0.8, cropped to
`PENDULUM_CARD_VIEWBOX`), on a transparent ground at 1.3x. The hero lays the figure's moving
layer over it (`_landing/hero-pendulum.tsx`). To remake it after the figure changes: render that
component to static markup with `react-dom/server`, put it in a page with `packages/ui/src/tokens.css`,
`packages/apparatus/kit/iso.css` and `packages/apparatus/src/figure.css` inside
`<div data-figure="paper">`, and capture the `svg` box as WebP with a transparent background
(Chrome DevTools Protocol `Page.captureScreenshot`, after `Emulation.setDefaultBackgroundColorOverride`
with alpha 0).
