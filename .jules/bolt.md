## 2025-06-21 - Camera Animation Performance
**Learning:** Using React state for high-frequency animations (like camera panning/zooming) causes excessive re-renders and can lead to broken animation loops if state updaters are not handled carefully with requestAnimationFrame. Bypassing React state with `useRef` for camera coordinates and manually triggering canvas renders significantly reduces CPU usage and ensures smoother movement.
**Action:** Prefer `useRef` for frequently changing rendering parameters and use an explicit `animate` loop that halts when stationary to save resources.
