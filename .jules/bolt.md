## 2025-05-15 - [GameCanvas Rendering Optimization]
**Learning:** React state updates for high-frequency animations (like camera panning/zooming) cause significant overhead due to reconciliation and tree diffing. For canvas-based rendering, using `useRef` to store camera state and manual `requestAnimationFrame` loops provides much smoother performance (60+ FPS). Additionally, iterating over all tiles (6,400+ for an 80x80 map) on every frame is a major bottleneck that can be solved with frustum culling.

**Action:** Prefer `useRef` for high-frequency UI state in components that manage their own rendering (Canvas/WebGL). Always implement frustum culling for grid-based world maps to maintain O(Viewport) instead of O(World) complexity in the render loop.

## 2025-05-15 - [Hex Grid Math Bottlenecks]
**Learning:** Redundant trigonometric and square root calculations (like `Math.sqrt(3)`) inside nested loops for hex grid rendering add significant per-frame overhead. Axial coordinate to pixel conversion involves several multiplications that can be partially pre-calculated or inlined.

**Action:** Pre-calculate hex corner offsets and mathematical constants outside the render loop. Inline pixel conversion logic and pull q-dependent calculations out of the inner r-loop in the grid iterator.
