# Photometric Viewer Addon Module

This directory hosts drop-in canvas addons that extend the Photometric Viewer without modifying the core chart or UI styling. Each addon consumes the shared candela grid and renders inside its own 900×900 target canvas.

## Architecture Overview

```
public/js/
├── addons/
│   ├── index.js               # Bootstraps bundled addons
│   ├── sample-canvas-plugin.js# Reference implementation
│   └── README.md              # (this file)
└── modules/
    ├── globals.js             # Shared photometry state helpers
    └── dataDisplay.js         # Candela listener registry
```

* `globals.js` maintains a normalized luminaire snapshot, including a 2D candela grid and the default canvas dimensions `{ width: 900, height: 900 }`.
* `dataDisplay.js` exposes a listener registry. Addons register callbacks that fire whenever the active photometry changes.
* `addons/index.js` is the bootstrap surface—you register new addons here by importing their `initPlugin` function.

## Integration Contract

### Shared Helpers

```js
import {
  getActiveCandelaGrid,
  hasActiveCandelaGrid,
  getStateSnapshot
} from '../modules/globals.js';

import { registerCandelaListener } from '../modules/dataDisplay.js';
```

* `getActiveCandelaGrid()` → 2D array `grid[row][col]` of candela values.
* `state.verticalAngles[row]` and `state.horizontalAngles[col]` align with grid indices.
* `state.canvas` advertises the expected canvas footprint. Resize your surface to match (900×900) before drawing.
* Always guard operations with `hasActiveCandelaGrid()` to avoid rendering when no photometry data is loaded.

### Lifecycle

```js
let unsubscribe = null;

export function initPlugin() {
  unsubscribe = registerCandelaListener(onCandelaChange);
  if (hasActiveCandelaGrid()) {
    onCandelaChange(getActiveCandelaGrid(), getStateSnapshot());
  }
}

function onCandelaChange(grid, globalState) {
  if (!grid) return;
  const canvas = document.querySelector('[data-addon-canvas="my-addon"]');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { width, height } = globalState.canvas;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  // Render using grid[row][col] values here.
}

export function disposePlugin() {
  if (typeof unsubscribe === 'function') {
    unsubscribe();
    unsubscribe = null;
  }
}
```

The registry calls your listener after:

* Loading a CSV/IES/LDT file.
* Manual grid edits.
* Transformations that rewrite candela values.

Never mutate the supplied `grid` or the arrays inside `globalState`. Use `structuredClone` if you need your own copy.

### Wiring

1. Declare the addon inside `addons/index.js`:
   ```js
   import { initPlugin as initHeatmap } from './heatmap.js';

   const registeredAddons = [initHeatmap];
   export function initAddons() {
     registeredAddons.forEach(fn => fn?.());
   }
   ```
2. Provide the DOM surface (example):
   ```html
   <canvas data-addon-canvas="heatmap" class="addon-canvas"></canvas>
   ```
3. Optional CSS (e.g., `public/css/addons/heatmap.css`) can be included in the main stylesheet bundle. Styling for the core chart must remain untouched.

## Packaging Checklist for Third-Party Integrators

- [ ] README describing your addon purpose, dependencies, and required DOM hook.
- [ ] 900×900 canvas support (resize based on `state.canvas`).
- [ ] Error handling inside the listener so failures do not break other addons.
- [ ] Cleanup routine (`disposePlugin`) documented and exported if your module attaches additional listeners.
- [ ] No mutations to shared `grid`, angle arrays, or global state objects.

## Sample Addon

`sample-canvas-plugin.js` demonstrates the minimal pattern: it registers a listener, resizes the target canvas to 900×900, and renders summary text. Use it as a starting point for new integrations.

## Questions?

Open an issue or contact the maintainers if you need additional hooks. Contributions should include updated documentation in this README or the root `docs/plugin-integration-guide.md`.
