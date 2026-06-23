## 2025-05-15 - [GameCanvas Rendering Performance]
**Learning:** High-frequency updates (camera movement) using React state in `GameCanvas.tsx` causes unnecessary reconciliation overhead. Additionally, rendering all tiles in an 80x80 map (6400 tiles) every frame is inefficient when most are off-screen.
**Action:** Use `useRef` for camera state to bypass React re-renders and implement frustum culling to only draw visible tiles.
