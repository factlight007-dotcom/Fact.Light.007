## 2025-05-15 - [Optimization] City Growth Yield Calculation
**Learning:** The `updateCityGrowth` function was scanning all tiles (O(Tiles)) to find those within a small radius of each city. This resulted in O(Cities * Tiles) complexity, which is inefficient for large maps (e.g., 80x80 = 6400 tiles).
**Action:** Use localized bounding box lookups for radius-based tile searches to achieve O(1) performance per city. Also used squared distance comparison (`distSq < 9`) to avoid unnecessary `Math.sqrt` calls.
