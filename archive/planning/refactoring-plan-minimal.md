# Minimal Refactoring Plan for IES Tool

## 1. Summary of Codebase Review Findings

A review of the core JavaScript modules (`iesParser.js`, `calculations/*`, `globals.js`, `ui.js`, `dataDisplay.js`, `tableManager.js`, `fileOperations.js`, `main.js`) revealed the following key architectural points and areas for potential improvement:

*   **Global State:** Heavy reliance on a single, mutable global `state` object (`globals.js`), leading to tight coupling between modules and difficulty tracking data flow.
*   **DOM Coupling:** Extensive direct DOM manipulation for UI rendering and input reading, making the code verbose, tightly coupled to HTML structure, and potentially less performant.
*   **Performance:** Full UI rebuilds (especially the spec table in `tableManager.js` and candela table in `dataDisplay.js`) triggered on minor changes are inefficient.
*   **Data Duplication:** Significant duplication of IES data within the `state.specRows` array.
*   **Calculation Logic:**
    *   **LLI:** Currently uses a simple tilt adjustment (`verticalAngle + tiltAngle`) and finds the max intensity within that adjusted range. Needs update for azimuth-dependent tilt.
    *   **DGIP:** Correctly implements azimuth-dependent tilt (`gammaEff = gamma - T * cos(phi)`) for angle adjustment and projected area calculation. Uses closest-angle lookup for intensity (interpolation explicitly not requested).
    *   **UWLR:** Uses a simplified zonal flux calculation; accuracy under tilt or with non-uniform angles might be limited, but accepted as per standard formulas.
*   **File Operations:** Handles local file loading and backend storage (via API) of processed data in markdown files containing JSON.

## 2. Refactoring Goals (Minimalist Approach)

Based on the "less is more" principle and minimizing risk for AI implementation:

1.  **Update LLI Calculation:** Modify the LLI calculation to use an azimuth-dependent tilt adjustment (`gammaEff = gamma - T * cos(phi)`), consistent with the DGIP approach, to accurately find the maximum intensity within the 80-90° and at 90° ranges under tilt.
2.  **Decouple Calculation Inputs:** Modify calculation modules (`dgip.js`, `lli.js`, `uwlr.js`) to read necessary inputs (e.g., mounting height, application type, light source type, tilt angle) from the `state` object instead of directly from the DOM.
3.  **Centralize Input-to-State Logic:** Ensure UI event listeners (e.g., for dropdowns, tilt input) update the `state` object reliably, which will then be read by the calculation modules.

**Out of Scope (Minimalist Approach):**

*   Major state management overhaul (e.g., replacing `globals.js` entirely).
*   Complete replacement of direct DOM manipulation with a UI library/framework.
*   Significant performance optimization of table rendering (beyond what decoupling inputs might provide).
*   Addressing data duplication in `specRows`.
*   Adding DGIP intensity interpolation.
*   Changing UWLR calculation method.

## 3. Staged Implementation Plan

This plan breaks the work into small, verifiable stages.

**Stage 1: Decouple Calculation Inputs from DOM**

*   **Objective:** Make calculation modules read inputs from `state` instead of the DOM.
*   **Tasks:**
    1.  Identify all direct DOM reads (`document.getElementById(...)`) within `dgip.js`, `lli.js`, `uwlr.js` for inputs like mounting height, application type, light source type.
    2.  Ensure these values are reliably stored in the `state` object when they change (Update relevant event listeners in `ui.js` or `fileOperations.js` to write to `state`).
    3.  Modify `dgip.js`, `lli.js`, `uwlr.js` to read these values from `state` instead of the DOM.
    4.  Modify `rowCalculations.js` similarly if it reads inputs directly from DOM/row elements instead of passed parameters or row data.
*   **Files to Edit:** `calculations/dgip.js`, `calculations/lli.js`, `calculations/uwlr.js`, `ui.js`, `fileOperations.js`, potentially `rowCalculations.js`.
*   **Checkpoint:** Load an IES file, change dropdown values (Mounting Height, Application, Light Source), and verify that compliance results (DGIP, LLI, UWLR) update correctly, confirming they are using the values from the `state`.

**Stage 2: Update LLI Calculation Logic for Tilt**

*   **Objective:** Implement azimuth-dependent tilt adjustment in the LLI calculation.
*   **Tasks:**
    1.  Modify `calculateLLI` in `calculations/lli.js`.
    2.  Instead of using `state.adjustedVerticalAngles`, the core logic should iterate through *original* vertical angles (`state.verticalAngles`) from 80° up to and including 90°.
    3.  Inside the loop for vertical angles (`gamma`), add a loop for horizontal angles (`phi` from `state.horizontalAngles`).
    4.  For each `(gamma, phi)` pair, calculate the effective angle: `gammaEff = gamma - state.tiltAngle * Math.cos(phi * Math.PI / 180)`.
    5.  Find the intensity `I` corresponding to `gammaEff` and `phi` using the existing "closest angle" lookup method in `state.candelaValues`.
    6.  Track two maximum intensities:
        *   `max_I_80_90`: The maximum `I` found where the *original* `gamma` was >= 80° and < 90°.
        *   `max_I_90`: The maximum `I` found where the *original* `gamma` was closest to 90°.
    7.  Compare `max_I_80_90` and `max_I_90` against their respective allowed criteria (which already depend on flux/application).
    8.  Update the `state.complianceResults.LLI` and the corresponding UI elements.
    9.  Remove reliance on `getMaxCandelaInRange` and `getMaxCandelaAtAngle` if they are no longer suitable, or refactor them to incorporate the new logic.
*   **Files to Edit:** `calculations/lli.js`.
*   **Checkpoint:** Load an IES file, apply various tilt angles (e.g., 0°, 5°, 15°), and verify that the "Observed" LLI values change as expected. Compare results with manual calculations or known outcomes if possible. Ensure results at 0° tilt match the old method.

**Stage 3: Verify Tilt Angle State Handling**

*   **Objective:** Ensure `state.tiltAngle` is the single source of truth and updates propagate correctly.
*   **Tasks:**
    1.  Review the tilt input event listeners in `fileOperations.js` (`setupFileInputListener`). Confirm they update `state.tiltAngle` correctly.
    2.  Review `applyTilt` in `dataDisplay.js`. Ensure it reads `state.tiltAngle` and correctly updates `state.adjustedVerticalAngles` (used by display functions, but *not* by the updated LLI calculation).
    3.  Remove the `syncTiltAngleInputs` function in `fileOperations.js` if Stage 1 successfully decoupled calculations from direct DOM reads of the tilt inputs. The state update should be sufficient.
*   **Files to Edit:** `fileOperations.js`, `dataDisplay.js`.
*   **Checkpoint:** Change the tilt angle using one of the input fields. Verify the other tilt input field updates, the candela table highlighting adjusts (`fixTableHeaderHighlighting`), and the compliance calculations (LLI, DGIP - which now read tilt from `state`) produce updated results.

## 4. Risk Mitigation and AI Implementation Notes

*   **Staging:** Each stage is small and targets specific files/functionality. Test thoroughly after each stage.
*   **Targeted Edits:** Focus modifications primarily on `calculations/lli.js`, input reading logic in calculation modules, and state writing in event listeners. Avoid broad changes to `globals.js` or UI rendering logic unless strictly necessary for decoupling inputs.
*   **Testing:** Manual testing after each stage is crucial. Load IES files, change inputs (tilt, dropdowns), and observe results in the UI. Check browser console for errors.
*   **Backup:** Ensure version control (like Git) is used or backups are made before starting changes.
*   **Clarity for AI:** Use clear variable names and add comments explaining the changes, especially in the updated LLI logic.

## 5. Browser Access for Verification

The `browser_action` tool can be used in **ACT MODE** to:

1.  Launch the application at `http://localhost:3000`.
2.  Interact with the UI (e.g., load a file, change tilt angle, change dropdowns).
3.  Capture screenshots after actions to visually verify UI updates and results tables.
This can be valuable for checkpoint verification after completing stages in ACT MODE.
