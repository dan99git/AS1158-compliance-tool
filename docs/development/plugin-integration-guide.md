# Canvas Plugin Integration Guide

This guide standardizes how third-party modules plug into the application using the existing dynamic candela grid.

## 1. Candela Data Contract
- Import shared helpers from `public/js/modules/globals.js`:
  ```js
  import { getActiveCandelaGrid, hasActiveCandelaGrid, state } from '../public/js/modules/globals.js';
  ```
- `getActiveCandelaGrid()` returns a 2D array `grid[row][col]`:
  - `row` indexes `state.verticalAngles[row]` (γ / vertical angles, degrees).
  - `col` indexes `state.horizontalAngles[col]` (C-plane angles, degrees).
  - Values are candela readings (numbers). Treat the returned grid as **read-only**.
- Call `hasActiveCandelaGrid()` before rendering; abort if `false`.
- Angle arrays are always aligned with grid dimensions; do not cache them separately.

## 2. Candela Update Lifecycle
- Register for updates via the listener registry exposed by `public/js/modules/dataDisplay.js`:
  ```js
  import { registerCandelaListener } from '../public/js/modules/dataDisplay.js';
  registerCandelaListener(onCandelaChange);
  ```
- `onCandelaChange(grid, globalState)` fires immediately after any photometry mutation:
  - IES file load or reset.
  - Manual table edit.
  - Tilt / photometric transforms.
  - Other services that rewrite the grid.
- Listeners receive the latest `grid` and the full `state` snapshot. Avoid mutating either value.

## 3. Plugin Template
Create your module under `public/js/addons/<plugin-name>.js`:
```js
import { registerCandelaListener } from '../public/js/modules/dataDisplay.js';
import { getActiveCandelaGrid, state, hasActiveCandelaGrid } from '../public/js/modules/globals.js';

export function initPlugin() {
  registerCandelaListener(onCandelaChange);
  if (hasActiveCandelaGrid()) {
    onCandelaChange(getActiveCandelaGrid(), state);
  }
}

function onCandelaChange(grid, globalState) {
  if (!grid) return;
  // 1. Read angles using indices:
  //    const gamma = globalState.verticalAngles[row];
  //    const cPlane = globalState.horizontalAngles[col];
  // 2. Render to your canvas element here.
}
```
- If you need snapshots, clone with `structuredClone(grid)`.
- Never write back into the grid or angle arrays from a plugin.

## 4. Wiring the Plugin into the App
1. Import and initialize once in `public/js/main.js`:
   ```js
   import { initPlugin as initMyCanvas } from './addons/my-canvas.js';
   // after globals and core modules are initialized
   initMyCanvas();
   ```
2. Add any required DOM container (e.g., `<canvas id="my-canvas"></canvas>`) to the relevant HTML.
3. Place optional styling in `public/css/addons/<plugin-name>.css` and include it via the main stylesheet bundle or an explicit `<link>`.

## 5. Documentation for Plugin Authors
When distributing a plugin, include:
- Purpose and expected canvas target (DOM id/class).
- Dependencies (e.g., external libs).
- Expected cadence of updates (on every grid change, or throttled internally).
- Cleanup routine if the plugin attaches additional listeners outside the candela registry.

## 6. Quality Checklist Before Shipping
- [ ] `hasActiveCandelaGrid()` guard in place.
- [ ] No mutations to shared state.
- [ ] Canvas resizes gracefully (handle different data ranges).
- [ ] Errors handled without breaking other listeners.
- [ ] README for the plugin referencing this contract.

Following these steps ensures drop-in modules stay compatible as the core application evolves while leveraging the shared candela data pipeline.
