## 2025-05-15 - Hex Grid Frustum Culling
**Learning:** Iterating over 6,400+ hex tiles every frame is O(N) and blocks the main thread during camera movement. Converting camera viewport bounds back to axial coordinate ranges (qMin, qMax, rMin, rMax) allows O(VisibleTiles) rendering, which is significantly more efficient for large maps.
**Action:** Always implement frustum culling for grid-based visualizations and use pre-calculated offsets for redundant geometry calculations.

## 2025-05-15 - Zoom-based Level of Detail (LOD)
**Learning:** Drawing strokes and text for every tile is expensive. When zoomed out, individual tile borders and icons become visual noise and waste GPU/CPU cycles.
**Action:** Implement zoom thresholds to skip expensive 'ctx.stroke()' and 'ctx.fillText()' calls when details are too small to be legible.
