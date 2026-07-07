## 2025-05-14 - Side Effects in State Updaters
**Learning:** Scheduling side effects like `requestAnimationFrame` inside a React functional state updater (`setCamera(prev => ...)`) is an anti-pattern. In Strict Mode, React may run the updater multiple times, leading to an exponential explosion of scheduled frames and browser freezes.
**Action:** Use `useRef` for high-frequency state updates like camera positions and handle side effects in a dedicated loop or `useEffect` that reads from and writes to the ref.

## 2025-05-14 - Map Lookup vs. Array Iteration
**Learning:** Assuming a data structure (e.g., Map) when the store might provide an Array can lead to runtime crashes (`tiles.get is not a function`).
**Action:** Always include safety checks (`tiles instanceof Map`) and consider using `useMemo` to convert data structures locally if they aren't optimized for lookup in the store.
