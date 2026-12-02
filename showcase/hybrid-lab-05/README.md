# Rendering Lab 0.5 — two independent design studies

VERDANT (index.html) and NOCTURNE (orbit.html) use distinct first-screen compositions and art adapters. The shared runtime manages timing, visibility, pointer input, scroll progress, canvas size, manual quality, reduced motion and cleanup. Both current adapters use Canvas 2D; 0.3 WebGL is not yet integrated, and scroll progress is exposed but not used for a continuous scene transition in these demos.

No dependencies or raster images. Both are fictional concepts, not finished client sites. Browser tests used an in-memory inline bundle in Chromium at 1440×900 and 390×844: initialization, pause, quality toggle, horizontal overflow and uncaught page errors. No network/deployment or real mobile performance test.
