# IES Tool - Functional Guide (Based on Code Review & Browser Interaction)

## 1. Overall Purpose

The application evaluates IES photometric files for compliance with specific requirements of the AS/NZS 1158.3.1:2020 Category P lighting standard, focusing on:
*   Discomfort Glare Index for Pedestrians (DGIP)
*   Limitation of Luminous Intensity (LLI)
*   Upward Waste Light Ratio (UWLR)
It also includes features for managing Category P subcategory requirements.

## 2. Core Workflow & Data Flow

The primary workflow involves these steps:

1.  **Load IES Data:**
    *   The user selects an IES file using the "Choose File" button OR selects a previously processed and saved file (as a `.md` file containing JSON) from the "Select Saved File" dropdown.
    *   **Local File:** If a local `.ies` file is chosen, `fileOperations.js` reads it, and `iesParser.js` parses its content (keywords, lamp data, angles, candela values).
    *   **Stored File:** If a stored `.md` file is selected, `fileOperations.js` fetches it from the backend API (`/api/file/:filename`), extracts the embedded JSON, and parses it.
    *   **State Update:** In both cases, the parsed data (keywords, luminaireData, verticalAngles, horizontalAngles, candelaValues, tiltAngle etc.) is stored in the central `state` object defined in `globals.js`. `state.currentFileName` is also updated.

2.  **Set Global Parameters:**
    *   The user interacts with input elements primarily on the "IES File Compliance Checker" tab:
        *   **Tilt Angle:** Input fields (`#ies-viewer-tilt-angle`, `#compliance-tilt-angle`) allow setting the tilt. Event listeners in `fileOperations.js` (via `syncTiltAngleInputs`) update `state.tiltAngle` and synchronize the input fields.
        *   **Mounting Height:** Dropdown (`#mounting-height`).
        *   **Luminaire Application:** Dropdown (`#luminaire-application`).
        *   **Light Source Type:** Dropdown (`#light-source-type`).
    *   **State Update:** Event listeners in `ui.js` update corresponding properties in the `state` object (`state.mountingHeightOption`, `state.luminaireApplication`, `state.lightSourceType`) when these dropdowns change.

3.  **Calculate Compliance:**
    *   Changes to Tilt Angle, Mounting Height, Application, or Light Source Type trigger the `calculateCompliance` function in `calculations/index.js`. Loading a file also triggers this.
    *   `calculateCompliance` calls individual calculation functions:
        *   `calculateDGIP` (`dgip.js`): Reads necessary inputs (`tiltAngle`, `mountingHeightOption`, `luminaireApplication`) and IES data from `state`. Performs azimuth-dependent tilt calculation (`gammaEff = gamma - T * cos(phi)`) and stores results in `state.complianceResults.DGIP`.
        *   `calculateLLI` (`lli.js`): Reads necessary inputs (`tiltAngle`, `luminaireApplication`) and IES data from `state`. Performs azimuth-dependent tilt calculation (`gammaEff = gamma - T * cos(phi)`) to find max intensities. Stores results in `state.complianceResults.LLI`. *(This reflects the recent Stage 2 update)*.
        *   `calculateUWLR` (`uwlr.js`): Reads necessary inputs (`luminaireApplication`, `lightSourceType`) and IES data from `state`. Uses a zonal method based on `state.adjustedVerticalAngles`. Stores results in `state.complianceResults.UWLR`.
    *   **State Update:** Calculation results are stored within `state.complianceResults`.

4.  **Display Data & Results:**
    *   Various functions in `dataDisplay.js` read data from `state` to populate UI elements:
        *   `displayLuminaireData`: Populates the editable form in the "IES File Viewer" tab.
        *   `displayCandelaTable`: Generates the candela table, highlighting max values and tilt effects. Uses `state.adjustedVerticalAngles` for display purposes.
        *   `displayComplianceIESData`: Populates the read-only IES data section in the "IES File Compliance Checker" tab.
    *   Calculation functions (`dgip.js`, `lli.js`, `uwlr.js`) directly update specific result fields in the UI (e.g., `#dgip-value`, `#lli-80-90-observed`) using `document.getElementById`.

5.  **Save Changes:**
    *   The "Save Changes" button triggers `saveLuminaireData` (updates `state` from the editable form in "IES File Viewer") and then `saveToMarkdown` (`fileOperations.js`).
    *   `saveToMarkdown` generates markdown with embedded JSON representing the current `state` (IES data, keywords, results, tilt) and POSTs it to the backend API (`/api/file`). It includes a check for zero LR/LP values and a first-save verification modal.

## 3. Tab Functionality Overview

*   **IES File Viewer:** Primary view for loading files, viewing/editing IES keywords and data, viewing the candela table, and setting the global tilt angle.
*   **IES File Compliance Checker:** Main dashboard showing read-only IES data summary, global inputs (Tilt, Mounting Height, Application, Light Source), primary compliance results (DGIP, LLI, UWLR), and tilt visualization graphics.
*   **Control of Glare & UWL LTP's:** Intended for multi-row project specifications. Currently shows a table structure but displays a warning modal indicating it's incomplete. Uses `rowCalculations.js` for row-specific compliance.
*   **Category P LTP's:** Allows selection of Category P subcategories and displays corresponding requirements and compliance status (likely based on user input and potentially calculated values, handled by `categoryP.js`).
*   **Methodology:** Contains static explanatory content about the different calculation methods (DGIP, LLI, UWLR, Luminous Area) organized in nested tabs.>> this may need to be updated to refelct forrcet updated methologies

## 4. Key Dependencies & Interactions

*   **`state` Object (`globals.js`):** The central hub for almost all application data. Most modules read from and/or write to it.
*   **`ui.js`:** Handles tab switching and main UI event listeners (dropdowns, buttons), often triggering actions in other modules and updating `state`.
*   **`fileOperations.js`:** Manages file loading (local/stored), saving, deleting, and tilt input synchronization. Interacts heavily with `state`, `iesParser.js`, `dataDisplay.js`, and `calculations/index.js`.
*   **`dataDisplay.js`:** Responsible for rendering data from `state` into the main viewer and compliance tabs, including the complex candela table.
*   **`calculations/index.js`:** Orchestrates the calling of individual compliance calculation modules.
*   **Calculation Modules (`dgip.js`, `lli.js`, `uwlr.js`):** Perform core compliance logic, reading inputs and data from `state`, and writing results back to `state`. They also directly update some UI elements.
*   **`tableManager.js`:** Builds the multi-row specification table based on `state.specRows`, handling row-specific inputs and triggering `rowCalculations.js`.

This guide reflects the current state after the minimal refactoring (Stages 1 & 2). It aims to clarify the intended data flow and component responsibilities to guide future work and prevent accidental removal of necessary logic, even if some parts (like direct UI updates from calculation modules or the extensive table rebuilds) might seem redundant from a purely architectural perspective but are currently integral to the application's functioning.
