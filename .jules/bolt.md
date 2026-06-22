## 2025-05-15 - Optimize GameCanvas Rendering Pipeline

**Learning:** React state updates for high-frequency animations (like camera movement) cause significant overhead due to component re-renders and virtual DOM reconciliation. For canvas-based rendering, manual control using `useRef` and a direct `requestAnimationFrame` loop is much more efficient. Additionally, iterating over and drawing thousands of objects every frame is a bottleneck that can be mitigated with simple spatial partitioning or frustum culling.

**Action:** Prefer `useRef` for animation state and implement frustum culling for large-scale canvas scenes. Avoid React state for camera coordinates or any property that changes 60 times per second.
