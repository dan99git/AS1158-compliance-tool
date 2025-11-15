# Modular Plugin Process Guide

This playbook documents the standard workflow for adding any new plugin module to the application. Future agents should follow these steps to keep integrations consistent and maintainable.

## 1. Clarify Requirements
- Capture the feature goal, data inputs, and UI surface required for the plugin.
- Confirm whether the plugin reads from existing shared state (`public/js/modules/globals.js`) or needs new APIs.
- Identify any external assets (images, stylesheets, worker scripts) needed by the module.

## 2. Prepare the Workspace
- Create a scoped folder under `public/js/addons/<plugin-name>/` for JavaScript.
- Place companion styles in `public/css/addons/<plugin-name>.css` (optional).
- Add docs for the plugin inside `plugins/<plugin-name>/README.md` outlining usage, dependencies, and DOM requirements.

## 3. Consume Shared State Safely
- Import only the published helpers from `public/js/modules/globals.js` (e.g., `getActiveCandelaGrid`, `state.verticalAngles`).
- Treat returned objects/arrays as read-only snapshots; request mutations through existing services (tilt, table editor, etc.).
- Use `hasActiveCandelaGrid()` guards (or equivalent) before rendering.

## 4. Register for Lifecycle Events
- Subscribe to the candela update registry via `registerCandelaListener` in `public/js/modules/dataDisplay.js`.
- Perform an initial render immediately after registration so the plugin populates even without a fresh update event.
- If the plugin requires cleanup, return an unsubscribe function and expose a `disposePlugin()` method.

## 5. Integrate with the Host App
- Import and initialize the plugin from `public/js/main.js` (or the relevant feature module) after global state setup.
- Wire the plugin into existing refresh functions (e.g., `updatePolarChart()`) so it redraws automatically with the rest of the UI.
- Avoid altering shared styling; scope any new CSS using dedicated class names.

## 6. Document the Integration
- Update `plugins/README.md` with a brief summary of the new plugin and any special considerations.
- Record detailed steps, host API expectations, and validation notes in `plugins/<plugin-name>/INTEGRATION.md`.
- Add a checklist for QA: rendering, responsiveness, teardown, and interaction with other plugins.

## 7. Validate Before Shipping
- Run the relevant unit/integration tests (if any) and perform manual smoke tests in the UI.
- Verify the plugin respects existing theming and does not regress layout across breakpoints.
- Confirm the plugin can be removed cleanly by undoing its import and initialization call.

Following this process ensures every future module integrates smoothly, remains decoupled from core code, and stays well-documented for the next agent.
