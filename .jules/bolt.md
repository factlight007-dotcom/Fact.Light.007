## 2026-06-28 - [Canvas Rendering Optimization]
**Learning:** Iterating over thousands of tiles every frame for a 2D canvas is a significant bottleneck. Frustum culling via axial range calculations and pre-calculating hex corner offsets drastically reduces draw calls and trigonometric overhead.
**Action:** Always implement frustum culling for large-scale grid rendering and cache recurring mathematical constants/offsets.
