## 2026-07-02 - [O(Cities * Tiles) Bottleneck in City Growth]
**Learning:** The 'updateCityGrowth' function was iterating over the entire tiles Map (6,400+ tiles) for every city on every turn. This created an O(Cities * Tiles) complexity which scales poorly as the game progresses and more cities are founded.
**Action:** Use a localized coordinate-based lookup (Map.get) within a small radius (e.g., +/- 3) around the city to reduce the search space to a constant number of tiles (approx. 25-37) per city.
