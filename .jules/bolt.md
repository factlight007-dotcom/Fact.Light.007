## 2026-06-26 - [Frustum Culling and Pre-calculation]
**Learning:** Iterating over thousands of tiles every frame is the primary bottleneck in hex-grid games. Frustum culling using axial coordinate bounding boxes reduces rendering work from O(N_total) to O(N_visible). Pre-calculating constants and offsets further reduces per-tile overhead.
**Action:** Always implement frustum culling and constant hoisting for any collection-based canvas rendering.
