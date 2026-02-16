# Expanded Refactoring Plan for IES Tool

## 1. Summary of Codebase Review Findings

A review of the core JavaScript modules (`iesParser.js`, `calculations/*`, `globals.js`, `ui.js`, `dataDisplay.js`, `tableManager.js`, `fileOperations.js`, `main.js`) revealed the following key architectural points and areas for potential improvement:

*   **Global State:** Heavy reliance on a single, mutable global `state` object (`globals.js`), leading to tight coupling between modules and difficulty tracking data flow.
*   **DOM Coupling:** Extensive direct DOM manipulation for UI rendering and input reading, making the code verbose, tightly coupled to HTML structure, and potentially less performant.
*   **Performance:** Full UI rebuilds (especially the spec table in `tableManager.js` and candela table in `dataDisplay.js`) triggered on minor changes are inefficient.
*   **Data Duplication:** Significant duplication of IES data (luminaireData, keywords, angles, candelaValues) within each object in the `state.specRows` array.
*   **Calculation Logic:**
    *   **LLI:** Calculation logic needs updating for azimuth-dependent tilt. *(Addressed in Stage 2)*.
    *   **DGIP:** Correctly implements azimuth-dependent tilt. Uses closest-angle lookup for intensity.
    *   **UWLR:** Uses a simplified zonal flux calculation.
*   **File Operations:** Handles local file loading and backend storage (via API) of processed data in markdown files containing JSON.

## 2. Refactoring Goals

1.  **Update LLI Calculation:** Modify the LLI calculation to use an azimuth-dependent tilt adjustment (`gammaEff = gamma - T * cos(phi)`), consistent with the DGIP approach. *(Covered in Stage 2)*
2.  **Decouple Calculation Inputs:** Modify calculation modules (`dgip.js`, `lli.js`, `uwlr.js`) to read necessary global inputs (e.g., mounting height, application type, light source type, tilt angle) from the `state` object instead of directly from the DOM. *(Covered in Stage 1)*
3.  **Centralize Input-to-State Logic:** Ensure UI event listeners update the `state` object reliably. *(Covered in Stage 1)*
4.  **Address `specRows` Data Duplication:** Modify how luminaire data is associated with specification table rows to avoid storing full copies of IES data within each `state.specRows` object. *(Covered in Stage 4)*

**Out of Scope:**

*   Major state management overhaul (e.g., replacing `globals.js` entirely).
*   Complete replacement of direct DOM manipulation with a UI library/framework.
*   Significant performance optimization of table rendering (beyond what decoupling inputs might provide).
*   Adding DGIP intensity interpolation.
*   Changing UWLR calculation method.

## 3. Staged Implementation Plan

This plan breaks the work into small, verifiable stages.

**Stage 1: Decouple Calculation Inputs from DOM**

*   **Objective:** Make global calculation modules read inputs from `state` instead of the DOM.
*   **Tasks:**
    1.  Identify direct DOM reads (`document.getElementById(...)`) within `dgip.js`, `lli.js`, `uwlr.js` for global inputs (mounting height, application, light source type).
    2.  Ensure these values are reliably stored in `state` when they change (Update event listeners in `ui.js`).
    3.  Modify `dgip.js`, `lli.js`, `uwlr.js` to read these values from `state`.
*   **Files Edited:** `calculations/dgip.js`, `calculations/lli.js`, `calculations/uwlr.js`, `ui.js`.
*   **Checkpoint:** Load an IES file, change dropdown values, verify compliance results update correctly using state values. *(Completed)*

**Stage 2: Update LLI Calculation Logic for Tilt**

*   **Objective:** Implement azimuth-dependent tilt adjustment in the LLI calculation.
*   **Tasks:**
    1.  Modify `calculateLLI` in `calculations/lli.js` to iterate through original vertical and horizontal angles, calculate `gammaEff`, find intensity `I` using closest angle lookup, and track `max_I_80_90` and `max_I_90` based on original gamma.
    2.  Remove old helper functions (`getMaxCandelaInRange`, `getMaxCandelaAtAngle`).
*   **Files Edited:** `calculations/lli.js`.
*   **Checkpoint:** Load an IES file, apply various tilt angles, verify LLI "Observed" values change as expected. *(Completed)*

**Stage 3: Verify Tilt Angle State Handling**

*   **Objective:** Ensure `state.tiltAngle` is the single source of truth and updates propagate correctly.
*   **Tasks:**
    1.  Review tilt input event listeners in `fileOperations.js` (`setupFileInputListener`) confirm they update `state.tiltAngle`.
    2.  Review `applyTilt` in `dataDisplay.js` ensures it reads `state.tiltAngle` and updates `state.adjustedVerticalAngles`.
    3.  Confirm `syncTiltAngleInputs` is necessary for UI sync and triggering updates.
*   **Files Edited:** (Review only, potentially minor tweaks if issues found).
*   **Checkpoint:** Change tilt angle, verify other tilt input updates, candela table highlighting adjusts, and calculations (LLI, DGIP) use the new tilt from `state`. *(Completed)*

**Stage 4: Address `specRows` Data Duplication**

*   **Objective:** Avoid storing full IES datasets within each `state.specRows` object. Store only row-specific settings and a reference (filename) to the full dataset.
*   **Approach:**
    *   Introduce a new top-level state property, e.g., `state.loadedIESData = {}`, to store the full data for each loaded IES file, keyed by filename.
    *   Modify `state.specRows` objects to only contain row-specific fields: `symbol`, `quant`, `tilt`, `luminaireFile` (the key/reference), `category`, `mountingHeight`, and `complianceResults`. Remove the duplicated fields (`luminaireData`, `keywords`, `verticalAngles`, `horizontalAngles`, `candelaValues`).
*   **Tasks:**
    1.  **Modify `globals.js`:**
        *   Add `state.loadedIESData = {};`.
        *   Update the structure within `initializeSpecRows` to reflect the new, leaner row object structure (remove duplicated fields).
    2.  **Modify `fileOperations.js` (`loadStoredFile`):**
        *   When parsing JSON from a stored `.md` file, store the full dataset (`savedData.luminaireData`, `savedData.keywords`, etc.) into `state.loadedIESData[filename]`.
        *   *Do not* copy these full datasets into `state.specRows`.
    3.  **Modify `tableManager.js` (`loadStoredFileIntoRow`):**
        *   Fetch the stored file content.
        *   Parse the embedded JSON (`savedData`).
        *   Store the full dataset into `state.loadedIESData[filename]`.
        *   Update the target `state.specRows[rowIndex]` object: set `luminaireFile` to `filename`, update `category` and `mountingHeight` if needed from `savedData`, but *do not* copy the large datasets. Ensure `complianceResults` is cleared/reset.
    4.  **Modify `rowCalculations.js`:**
        *   Inside `calculateRowCompliance`, retrieve the `row` object (`state.specRows[rowIndex]`).
        *   Get the `luminaireFile` reference from the `row`.
        *   Access the required full IES dataset from `state.loadedIESData[row.luminaireFile]`.
        *   Update all parts of the function that previously read `row.luminaireData`, `row.keywords`, `row.verticalAngles`, `row.horizontalAngles`, `row.candelaValues` to now read from `state.loadedIESData[row.luminaireFile].luminaireData`, etc.
    5.  **Modify `tableManager.js` (`populateSpecTable`):**
        *   When reading data to display in the table (e.g., for Luminous Flux, LR, LP columns), access the full dataset via `state.loadedIESData[row.luminaireFile]` if `row.luminaireFile` is set.
*   **Files to Edit:** `globals.js`, `fileOperations.js`, `tableManager.js`, `rowCalculations.js`.
*   **Checkpoint:**
    *   Load multiple different stored IES files into different rows of the specification table.
    *   Verify that each row displays the correct calculated compliance results based on its specific settings (Tilt, Height, Category) and the referenced IES data.
    *   Change the Tilt, Height, or Category for a specific row and verify only that row's compliance results are recalculated and updated in the table.
    *   Select the *same* IES file for multiple rows and confirm results are calculated correctly for each row based on its individual settings.

## 4. Risk Mitigation and AI Implementation Notes (Renumbered)

*   **Staging:** Each stage is small and targets specific files/functionality. Test thoroughly after each stage.
*   **Targeted Edits:** Focus modifications on the files listed for each stage. Stage 4 requires careful changes to how data is accessed in `rowCalculations.js` and `tableManager.js`.
*   **Testing:** Manual testing after each stage is crucial. Use the browser tool in ACT MODE for verification where appropriate. Check browser console for errors.
*   **Backup:** Ensure version control (like Git) is used or backups are made before starting changes.
*   **Clarity for AI:** Use clear variable names and add comments explaining the changes, especially for Stage 4 data access modifications.

## 5. Browser Access for Verification (Renumbered)

The `browser_action` tool can be used in **ACT MODE** for checkpoint verification after completing stages.
