# IES Tool Architecture Resource Document

## Overview
The IES Tool is a multi-page web application for photometric compliance evaluation per AS/NZS 1158.3.1:2020 (Category P lighting). Built with HTML5, ES6 modules (public/js/modules/), CSS, and Node.js/Express backend (server.js, NeDB for /api/files). No tabs post-refactor—instead 5 static HTML pages (nav via hamburger menu in ui.js). Index.html redirects to ies-viewer.html. Focus: IES parsing, Candela display, tilt simulation, compliance calcs (DGIP/LLI/UWLR).

### High-Level Components
- **Backend (server.js)**: Express serves public/ static; API endpoints (/api/files GET list .md files; /api/file/:filename GET/POST/DELETE for stored_files/ NeDB data). No server-side calcs—client-only.
- **Frontend Structure**:
  - **Pages (HTML)**: index.html (redirect); ies-viewer.html (upload/tile input/Candela table #candela-table in #IESViewer); compliance.html (compliance tables #dgip-result etc.); luminaire-specs.html (spec table #spec-table in #Compliance? Wait, #spec-table for glare/UWL); category-p.html (P table #catp-table in #Compliance? Wait, #Compliance is compliance.html; #LuminaireSpecs for specs, #CategoryP for P); methodology.html (static content, nested tabs #MethodDGIP etc.).
  - **Shared UI**: Hamburger nav (ui.js openNestedTab, but legacy—now links); modals (lr-lp-verification, user-guide, licence in all pages); dark mode toggle (#menu-toggle-dark, ui.js toggleDarkMode).
  - **Data Flow**: Upload (file-input, fileOperations.js) → parseIES (iesParser.js, updates globals.state: luminaireData, keywords, vertical/horizontalAngles, candelaValues) → display (dataDisplay.js: #luminaire-data form, #candela-table via displayCandelaTable(interpAtGamma)) → calcs on tilt/app change (compute.js via rowCalculations.calculateRowCompliance → populate tables via tableManager.js; compliance.html #dgip/lli/uwlr-result) → save (fileOperations.saveToMarkdown, JSON in .md to API).
- **State Management**: globals.js state object (shared across pages: currentFileName, loadedIESData {filename: {luminaireData, keywords, angles, candelaValues}}, tiltAngle, complianceResults, specRows, categoryPRows). initGlobals loads from localStorage/tempParsedData; fileOps persists loadedIESDataStore.
- **Modules (ES6, type="module" src=js/main.js, which imports all)**:
  - **Core Data**: iesParser (parseIESFile → state, calls displayCandelaTable/calculateCompliance/populateSpecTable); globals (state init/load); fileOperations (load/save API, setup listeners for #file-input/#save-changes).
  - **Display/UI**: dataDisplay (displayLuminaireData form, displayCandelaTable 1° interp/banding, applyTilt gamma shift); tableManager (populateSpecTable multi-row #spec-table, updateLuminaireSelect #luminaire-selects); ui (hamburger toggle, openNestedTab legacy nav, dark mode, modals); warnings (showWarningModal for incomplete, extend for flux err).
  - **Calcs**: rowCalculations (getMaxCandelaInRange/AtAngle via loop interp, calculateRowCompliance aggregating DGIP/LLI/UWLR); calculations/ (compute.js: computeDGIP/LLI/UWLR with rotations/interp from interpolation.js bilinear); methodology/*.js (populate static HTML: dgip/lli/uwlrMethodology → #Method* tabs in methodology.html; luminousArea for LR/LP guide).
  - **Other**: categoryP (populateCategoryPTable #catp-table inputs, updateSubcategory/compliance logic); tiltVisualization (drawAngleCurve canvas #angle-curve in compliance.html, updateDirectionFactorDisplay #direction-factor-display; uses state.tiltAngle/yaw/roll from globals).
- **CSS**: styles.css (body/dark-mode, .container/.header-section, button/action-button, .table-container); tables.css (table/th/td general); compliance-table.css (.compliance-table for #dgip/lli/uwlr-result); spec-table-*/css (page-specific #spec-table/#catp-table); modals.css (modals for guide/licence); warnings.css (warning/info/caution boxes); tilt-visualization.css (.canvas-container #angle-curve, #direction-factor-display colors).

### Detailed Architecture Graph
Use diagram-like text for connections:

1. **User Interaction Entry** (all pages):
   - Hamburger button → ui.js safeAddEventListenerAll('.hamburger-button', 'click', toggleMenu)—opens sidebar #sidebar-menu (links to pages).
   - Dark toggle (#menu-toggle-dark) → ui.js toggleDarkMode (body.dark-mode, swap .light-mode-image/.dark-mode-image (images/DGI*-dark/light.png); .logo-container images.
   - User Guide/Licence buttons → ui.js openModal (#user-guide-modal/#licence-modal).

2. **File Handling Flow** (fileOperations.js):
   - #file-input change → fileOperations.setupFileInputListener: readAsText → parseIESFile (iesParser: validate IES, update state.luminaireData/keywords/angles/candelaValues/originalCandelaGrid, tempParsedData localStorage) → displayLuminaireData (dataDisplay: #luminaire-data form editable) + displayCandelaTable (dataDisplay: #candela-table from state.candelaValues interpAtGamma) + calculateCompliance (calculations/index → computeDGIP/LLI/UWLR using rowCalculations.getMaxCandelaInRange/AtAngle loops over angles/interp) → populateSpecTable (tableManager: #spec-table rows from state.specRows, updateLuminaireSelect #luminaire-selects) + populateCategoryPTable (categoryP: #catp-table inputs from state.categoryPRows).
   - #save-changes click → saveLuminaireData (dataDisplay: update state from form) + saveToMarkdown (fileOperations: generateMarkdown JSON in .md → /api/file POST) → API stores in stored_files/, updates loadedIESData.
   - #compliance-files-select change → loadStoredFile (fileOperations: /api/file/:filename GET → JSON parse → state.loadedIESData[filename], update state vars, displayLuminaireData/displayCandelaTable/calculateCompliance/populateSpecTable, sync #ies-viewer-files-select #luminaire-selects).
   - #ies-viewer-files-select change → loadStoredFile + update selects.

3. **Tilt Integration Flow** (dataDisplay.js + tiltVisualization.js):
   - #ies-viewer-tilt-angle input → dataDisplay.applyTilt(newTilt): state.tiltAngle = t; if(!useCIEAlgorithm) state.adjustedVerticalAngles.map(+t); displayCandelaTable().
   - In displayCandelaTable: Render raw (interpAtGamma hi/g); adjusted (legacy: targetG = g + t clamp/interp; CIE if flag: reaimCandela(originalCandelaGrid, tiltParams) → tiltedCandelaGrid.sampleBilinear(cAngle, g) for cells, add valRow flux/C0).
   - compliance.html #compliance-tilt-angle input → syncTiltAngleInputs (fileOperations: update state.tiltAngle, applyTilt → displayCandelaTable, calculateCompliance, populateSpecTable).
   - tiltVisualization.updateVisualization: drawAngleCurve canvas #angle-curve (cosα vs φ curves for DGIP/LLI/UWLR bands using dir/dot from state.tiltAngle/yaw/roll); updateDirectionFactorDisplay #direction-factor-display (cosα at maxPhiAngle).

4. **Compliance Flow** (rowCalculations → compute.js):
   - calculateCompliance (calculations/index): For each specRow, rowCalculations.calculateRowCompliance(rowIndex): load temp state from loadedIESData[row.luminaireFile] (candelaValues etc.); getMaxCandelaInRange/AtAngle loops over h/vAngles, interpAtGamma for max; computeDGIP (I_max / sqrt(LR*LP*cosα) via dir/mulV/dot rotations); computeLLI (maxI 80-90/90 via getMax); computeUWLR (flux integral >90°); update state.complianceResults.
   - UI in compliance.html: #dgip-result (value/max/status from complianceResults.DGIP); #lli-result (80-90/90 allowed/observed/status); #uwlr-result (value/max/status); #calculate-compliance click → calculateCompliance.

5. **Multi-Row Tables**:
   - luminaire-specs.html #spec-table (5 rows #spec-table-body): tableManager.populateSpecTable (loop state.specRows: td for symbol/quant/tilt/luminaireFile, td for complianceResults.DGIP.value/max etc.); #add-row click → state.specRows.push({tilt: state.tiltAngle}); update.
   - category-p.html #catp-table-body: categoryP.populateCategoryPTable (loop state.categoryPRows: selects for tableRef/description/night-vehicle etc., inputs for measured/annual; on change → updateSubcategory/compliance → checkCompliance styles).
   - Both use rowCalculations for per-row metrics; state.spec/categoryPRows persist localStorage.

6. **Methodology Pages** (static):
   - methodology.html #Methodology (nested tabs #MethodDGIP #MethodLLI #MethodUWLR, populate via dgip/lli/uwlrMethodology.getTabContent → innerHTML static HTML with formulas/tables).
   - luminousArea.js for #MethodLuminousArea (DGIP LA guide with images).

7. **Dark Mode & Warnings**:
   - ui.js toggleDarkMode: body.dark-mode, swap .light-mode-image/.dark-mode-image (images/DGI*-dark/light.png); .logo-container images.
   - warnings.js showWarningIfNeeded(tabName): modal if incomplete (disabled for categoryP); extend for tilt flux err (e.g., showWarningModal("Flux drift >0.5%: Verify dimensions")).

### Upgrade Impact
- **Core Path**: Tilt change → applyTilt → recompute tiltedCandelaGrid (reaimCandela) → displayCandelaTable (sampleBilinear for cells, validation row flux/C0); calculateCompliance (compute with tiltedGrid.sampleBilinear in getMax/range for maxI flux).
- **Persistence**: fileOperations loadedIESData add tiltedGrid JSON; save includes {tiltedCandelaGrid: {C,G,I}}.
- **UI**: Add cie-toggle in ies-viewer.html #tilt-input; #validation-display below #candela-table (show validationResults).
- **No Impact**: Methodology static—no calcs; categoryP user-inputs—unaffected; nav/modals unchanged; CSS add .validation-display {border/padding, .success green}.
- **Global Hooks**: globals state.tiltedCandelaGrid; flag useCIEAlgorithm (localStorage).

This resource ensures coding agents understand connections—use for Stage 1+ implementation without misreads.
