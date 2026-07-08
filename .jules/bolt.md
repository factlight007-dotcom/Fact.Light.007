## 2025-05-14 - Optimized city growth food calculation
**Learning:** The 'updateCityGrowth' function in 'src/stores/useGameStore.ts' was iterating over all tiles for every city to calculate food yield. On an 80x80 map (6,400 tiles) with 10 cities, this meant 64,000 tile lookups every turn.
**Action:** Replaced the O(Tiles) loop with a localized O(1) search within the city's food-providing radius (axial distance < 3), drastically reducing turn processing time as the number of cities and tiles grows.
