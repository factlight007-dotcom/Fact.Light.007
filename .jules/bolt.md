## 2025-05-15 - Optimized GameCanvas Rendering

**Learning:** High-frequency updates in React components (like camera movement at 60fps) cause excessive reconciliation overhead when using `useState`. Moving these values to `useRef` and using a manual `requestAnimationFrame` loop bypasses React's virtual DOM and significantly improves performance. However, care must be taken to manually trigger a re-render (e.g., via a "dirty" flag or setting a ref) when external data dependencies (Zustand store) change, otherwise the canvas becomes stale.

**Action:** Always prefer `useRef` for high-frequency animation state and implement a robust "dirty" flag system that reacts to both internal movement and external prop/store changes. Use frustum culling for large grids to keep draw calls proportional to the viewport size rather than total data size.
