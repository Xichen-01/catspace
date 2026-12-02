# Rendering Lab 0.2 — Layered composition

Independent iteration; 0.1 is retained at ../hybrid-lab/.
Preview: https://xichen-01.github.io/catspace/showcase/hybrid-lab-02/

## What changed
- Independent transparent foreground SVG per preset, physically composited above the WebGL surface and rear typography.
- Foreground responds more strongly to pointer and scroll than background; no inferred depth map, no depth buffer shared with DOM, no full 3D scene.
- DOM near typography and functional labels above foreground.
- Five layer visibility checkboxes for A/B inspection.
- Garden uses a distinct asymmetric typographic arrangement; Orbit reuses the original V4 image.
- Static mode disables spatial transforms; reduced-motion disables continuous rendering and moving spatial transforms; chapter text still changes on scroll.
- Automatic quality mode can be reinitialized; asset load errors expose fallback status.
- Raw WebGL renderer retained from 0.1; no new dependencies.

## Layer contract
0 background (image, mobile source), 1 contrast tint, 2 rear title, 3 transparent real-time surface or CSS fallback, 4 foreground alpha artwork, 5 near title, 6 functional text.
SVG foreground dimensions: 1600×1000; transparent areas must remain transparent. A layer artist may replace these test assets with independently authored raster cutouts or other formats.
Layer order is explicit 2.5D compositing, not per-pixel geometric occlusion.

## Acceptance (browser execution not yet verified)
1. Toggle the foreground and inspect the occlusion boundary while scrolling.
2. Turn off image, back text, object, foreground and near text individually; controls stay readable.
3. Compare Orbit and Garden, desktop and mobile; inspect contrast and clipping.
4. Switch quality modes, pause, leave tab, and return.
5. Enable reduced motion, verify no continuous animation or camera displacement.
6. Verify failed image load and WebGL unavailable behavior.
7. Measure loading and FPS on actual devices; no performance target is claimed as achieved.

The art is a technical fixture, not a final client design. Occlusion depends on viewport/crop and position; mobile alignment and browser behavior still need visual verification.
