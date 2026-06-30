## 2025-05-14 - [Initial Performance Audit]
**Learning:** The hex grid rendering iterates over all 6400 tiles every frame, even those off-screen. Mathematical operations like `Math.cos` and `Math.sin` are performed 6 times per tile inside the render loop.
**Action:** Implement frustum culling by calculating visible axial coordinate ranges and pre-calculate hex corner offsets to eliminate redundant trigonometric calculations.
