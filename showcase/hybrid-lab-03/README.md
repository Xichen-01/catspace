# Rendering Lab 0.3 / AUREL
A new independent optical-instrument concept, not an incremental recolor of 0.2. Fictional product; no real client or personal information.

- Procedural indexed triangle meshes: three ring assemblies, merged tick marks, small connectors, ellipsoid optical core and lathed support.
- Native WebGL with depth testing, vertex normals, direct lighting, Fresnel-style edge tint, view-dependent reflections and an ordinary V4 image sampled as an approximate environment. Not HDR/PBR or physically correct transmission.
- Drag and arrow-key rotation, exploded separation, part emphasis, two palettes, optional rotation, reduced-motion support, manual low-resolution mode.
- Background reuses repository art; actual foreground object is not an image.
- Shared geometry building and shading are separate from document styling, but this version is an independent experiment, not yet merged into the 0.2 runtime.

Verification: JS parsed with Function constructor before commit. Browser execution, shader compilation on actual devices, mobile layout, mesh visual quality and FPS remain unverified. No claim of production readiness. WebGL failure shows text fallback.
