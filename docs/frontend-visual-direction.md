# BhramGuard frontend visual direction

First website increment implemented: responsive navbar, hero, and footer in `dashboard/`.
The hero includes pointer-driven lens tilt, scroll parallax, a cursor halo, and an
interactive illustrative warning-sign preview. Motion respects reduced-motion settings.
The mobile navigation supports closing with Escape. Remaining sections below describe
future increments, not currently implemented features.

## Concept

See through deception. An optical scanning lens examines layered digital content.
Use this lens as the one memorable visual; keep navigation, copy, and controls quiet.
The website introduces the extension, explains its intended workflow, and later links to its web store listing.

## Visual system

- Midnight navy: #071522, primary background.
- Deep blue: #123044, surface depth.
- Frost: #EDF5F7, main text.
- Slate: #A9BCC6, secondary text.
- Teal: #55D6CA, interactive emphasis and optical highlights.
- Amber: #FFB454, suspicious-signal examples.
- Typography direction: Sora for display, Source Sans 3 for body, with system sans-serif fallbacks.
- Large left-aligned headline; short body copy with line lengths below 70 characters.
- Spacious editorial sections rather than repeating identical feature cards.

## Generated assets

| File in dashboard/public/images | Use | Accessibility |
| --- | --- | --- |
| bhramguard-scan-lens-v1.png | Transparent foreground hero illustration, also reusable in the closing section | Empty alt when adjacent copy supplies meaning |
| bhramguard-signal-field-v1.png | Atmospheric background behind hero and closing section | Decorative CSS background or empty alt |

Generated using the built-in image generation tool. Preserve PNG alpha on the lens.
These are raster 3D renders, not meshes or independently separable internal layers.
Animate each image as a whole. Build browser panels, text, icons, and risk indicators
as HTML/CSS/SVG so they remain sharp, accessible, and independently animatable.
Do not present the generated abstract content as a screenshot of the actual extension.

## Page and motion choreography

1. Hero: headline on the left, lens on the right. One entrance sequence reveals copy,
   then the lens. Restrained pointer-driven tilt and background parallax add depth.
2. Threat walkthrough: a sticky browser preview shows a clearly labeled example.
   Native scrolling progresses through message, link, and webpage analysis examples.
   Panels separate in CSS perspective and settle into the result state.
3. How it works: open extension, scan content, review the result. Keep this sequence
   readable without animation and describe unavailable features as planned.
4. Features and FAQ: quieter sections with only useful interaction feedback.
5. Closing: reuse the optical atmosphere; show Extension coming soon until a real
   store URL exists. Keep See how it works as a functioning page anchor.

Desktop composition:

    Brand                         Features   How it works   FAQ
    Headline and short copy       Floating lens
    See how it works              Optical background
    Extension coming soon

    Sticky illustrative browser   Scroll-led explanation
    Three-step workflow
    Features / FAQ
    Release status and footer

Mobile: stack copy above imagery; avoid long pinned sequences and horizontal overflow.

## Cursor and accessibility

- Keep the system cursor visible. Add a small trailing halo on fine-pointer devices.
- Use a low-opacity spotlight only within the hero; do not place it behind body text.
- Decorative cursor elements must use pointer-events: none and aria-hidden.
- Disable tracking on touch/coarse pointers and when prefers-reduced-motion is set.
- Reduced motion: static hero, no parallax, no sticky animation dependency, all content visible.
- Keep ordinary native scrolling; no scroll hijacking.
- Keyboard focus, anchor navigation, FAQ controls, and text remain usable without motion.

## Build constraints

Use CSS transforms and opacity for motion, requestAnimationFrame for pointer updates,
and IntersectionObserver or supported scroll animation primitives for section timing.
Choose any animation dependency during implementation after checking the installed
Next.js guidance. No dependency was added during the asset phase.

Use next/image for the foreground with explicit dimensions and responsive sizes.
Prioritize only the above-the-fold hero image; defer lower-page imagery.
Create optimized web delivery variants during integration while preserving transparency.
Measure actual page performance and inspect desktop/mobile renders before calling the
website complete. Current PNGs are source assets, not a validated performance budget.

Keep example scores labeled as illustrative. Do not claim tested accuracy, actual
LLM explanations, or privacy guarantees that the implementation has not established.
Store the future web store URL in one configuration value.

## Generation prompts

### scan-lens

Transparent background: true

Use case: stylized-concept. Asset type: isolated transparent website hero illustration for BhramGuard, a phishing detection browser extension. Create one beautifully art-directed 3D optical scanning lens: a thick circular clear glass lens with a brushed titanium outer rim, subtle teal edge light, in three-quarter perspective, floating in front of three slightly separated translucent glass rectangular browser-content planes. The planes have only abstract horizontal lines and a few tiny amber warning accents, absolutely no words or logos, no fake readable interface. Lens conveys seeing through deceptive digital content. Sophisticated realistic glass refraction, finely machined metal, soft studio illumination, navy reflections, restrained teal and amber. Center entire object with generous clear margins, square composition. Entire subject isolated on actual transparent alpha background, no floor, no backdrop, no surrounding particles, no cast shadow beyond subject. All object edges fully within frame. Premium editorial 3D render, crisp silhouette suitable for compositing and mild parallax. No shield, padlock, robot, letters, watermark, or extra objects.

### signal-field

Transparent background: false

Use case: stylized-concept. Asset type: wide atmospheric background for an immersive BhramGuard phishing detection extension website. Create a cinematic ultra-wide 3D optical signal field, approximately 16:9 composition: deep midnight navy environment with three very fine translucent curved glass ribbons sweeping in depth from lower right into distant upper right, lit by restrained teal edge highlights and sparse tiny amber signal points. Left half and central upper area remain very dark, quiet, clean negative space for HTML headline text; no bright center, no dense stars, no text. Physical glass materials, believable soft reflections, subtle volumetric depth, elegant precise art direction. Most visual detail confined to right third and bottom edge. No lens, no shield, padlock, globe, robot, HUD, text, numbers, logo or watermark. Background edge color close to #071522 for seamless website compositing. Beautiful high-end restrained render; atmosphere supports foreground content.

