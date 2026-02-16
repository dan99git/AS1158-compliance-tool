# IES Tool Upgrade Brief: CIE-Standard Photometric Tilt Algorithm Integration

## Executive Summary

This upgrade brief outlines a systematic, file-by-file, change-by-change plan to integrate the CIE-standard (CIE 121-1996 and CIE 140) photometric tilt algorithm into the IES Tool application. The core objective is to fundamentally improve how tilt is simulated in the Candela table, transitioning from the current simplistic gamma-shift lookup (which merely offsets the vertical angle index without transforming the underlying intensity distribution) to a rigorous observer-fixed coordinate transformation method. This new approach treats the photometric sphere (the 3D intensity distribution around the luminaire) as a rigid body that is rotated via the inverse transformation, with bilinear interpolation to recompute intensities at fixed observer directions.

### Current Limitations (Pre-Upgrade Behavior)
- **Tilt Simulation**: Currently implemented as a simple additive offset to gamma (vertical) angles in `dataDisplay.js` (e.g., `targetG = g + tilt` for lookups in `interpAtGamma`). This assumes a flat-plane adjustment, which inaccurately represents real-world tilt: it doesn't preserve the spherical geometry of light distribution, leading to distortions in intensity values, especially at extreme angles (e.g., near zenith or nadir). For example, a 15° upward tilt might incorrectly boost nadir intensities without properly redistributing the overall flux or maintaining azimuthal (C-plane) consistency.
- **Candela Table Display**: Shows raw (untilted) and "adjusted" (gamma-shifted) tables side-by-side, interpolated to 1° gamma steps (0°-180°). Banding (CSS classes for DGIP/LLI/UWLr zones) is applied based on gamma thresholds, but the shift doesn't simulate a true re-tested luminaire. No flux preservation check—total luminous output may appear altered due to interpolation artifacts. Display lacks validation indicators (e.g., flux error warnings) and doesn't support interactive tilt preview with real-time recomputation.
- **Algorithmic Issues**: No rotation matrices or vector transformations; no handling for full orientation (tilt + roll + azimuth); C0 plane (primary vertical plane) orientation isn't preserved, risking reverse tilting; computations in `rowCalculations.js` (e.g., max candela in ranges) use raw data without tilt adjustment, leading to inaccurate compliance metrics (UWLr, LLI, DGIP).
- **Risks**: Inaccurate compliance results for tilted fixtures (common in street lighting); past failures noted in conversation history (e.g., data display bugs, interpolation errors).

### Post-Upgrade Goals and Benefits
- **Accuracy**: Align with IES LM-63 and CIE standards for photometric re-aiming, ensuring intensities represent what a re-test of the tilted luminaire would yield from a fixed observer perspective (e.g., ground-level viewer). Preserve total flux (<0.5% error) and peak intensity location/magnitude.
- **User Experience**: Enhanced interactivity—real-time tilt preview with recomputed table; toggle between raw/tilted views; visual feedback on validation (e.g., green check for flux OK); export interpolated data as new IES-like format.
- **Modularity**: Low-risk integration via new `tiltCalculations.js` module; no disruption to existing global state or calculations until verified.
- **Performance**: Target <50ms recompute for 91x72 grids (bilinear interp); optional caching of rotated grids.
- **Validation**: Built-in checks (flux conservation via trapezoidal integration, C0 plane preservation, peak shift tracking); alert on errors >0.5% flux drift or singularities at 90° tilt.

### Overall Upgrade Strategy
- **Incremental Approach**: Phase by phase, file by file, with checkpoints (unit tests, visual verification against original). Start in `new-version-23.09.25/` for isolated dev, then merge to main public/ via replace_in_file.
- **Testing**: Use sample IES files (e.g., ERS-F50W-T4M.ies from stored_files/); validate with known tilts (0°, 15°, 45°, 90°); compare outputs to manual CIE calcs or tools like AGi32.
- **Rollback Plan**: Keep original functions as fallbacks (e.g., `displayCandelaTableLegacy()`); use git commits per file for reversion.
- **Timeline**: 1-2 days per phase; total 1-2 weeks including testing.
- **Phases**:
  1. **Preparation**: Create supporting modules/utils.
  2. **Core Algorithm Integration**: Update parsing/display.
  3. **UI/Validation Enhancements**: Add controls and checks.
  4. **Full System Testing/Merge**.

## Detailed Desired Behavior of the Candela Table

The Candela table (rendered in `#candela-table` on ies-viewer.html) is the central visualization for photometric data. Post-upgrade, it becomes a dynamic, interactive tool for simulating tilted luminaires accurately, behaving like a virtual "re-test" of the fixture in various orientations. Here's a comprehensive description:

### Visual Layout and Structure
- **Grid Format**: Remains a 2D table with rows for gamma (γ, vertical angles from 0° nadir to 180° zenith) and columns for C-planes (azimuthal angles, C0-C360). Post-upgrade, use a denser 1° resolution display grid (0°-180° γ, every 5°-10° C for performance), but backed by the full parsed resolution (e.g., 2° γ x 5° C).
- **Sections**: 
  - **Raw Panel** (top): Original untilted intensities, as parsed. Header: "Raw Photometry (as tested)".
  - **Tilted Panel** (bottom): Recomputed intensities after tilt. Header: "Simulated Tilted Photometry (Observer-Fixed)" with tilt value (e.g., "Tilt: 15° Upward, Orientation: 0°").
  - **Separator Row**: Dashed line with toggle button: "Show Tilted View" (default: raw + tilted side-by-side; toggle to single tilted for large grids).
- **Cell Content**: Each cell shows interpolated intensity (cd) to 1 decimal place. Color-coding:
  - Background gradients for bands (65°-85°: DGIP blue; 80°-90°: LLI yellow; ≥90°: UWLr red)—applied post-tilt (shifted gammas remain banded by original thresholds but intensities recomputed).
  - Hover/Tooltip: Exact value, interpolation method (e.g., "Bilinear at γ=72.5°, C=45°"), source direction (e.g., "From original γ=57.5°, C=60° via Ry(15°) rotation").
  - Highlighting: Peak intensity cell bold/red; flux-weighted zones subtle glow.
- **Responsive Design**: Horizontal scroll for wide grids; zoom/pan for mobile; export buttons (CSV, PDF with tilt metadata).

### Interaction and Real-Time Behavior
- **Tilt Controls** (new sidebar/toolbar near table):
  - Sliders/Inputs: Tilt (0°-90° upward, step 1°), Orientation (0°-360° azimuth, step 5°), Roll (optional 0°-180°, for non-planar tilts).
  - Preview Mode: Real-time recompute on slider drag (<100ms debounce); update table cells smoothly (fade transition for changed values).
  - Toggle Options: 
    - Interpolation: Bilinear (default, fast); Quadratic (for sharp gradients, e.g., >20% intensity jump between angles).
    - Resolution: Auto (1° display, full parse res); High (0.5° for precision).
    - View: Raw/Tilted/Side-by-Side/Difference (tilted - raw, highlighting shifts).
  - Apply Button: Persist tilt to state (updates `state.tiltData`), triggering downstream calcs (e.g., compliance refresh).
- **Dynamic Updates**:
  - On Tilt Apply: Recompute entire grid using `reaimCandela(originalGrid, {tiltDeg, orientDeg, rollDeg})`. Cells update with new interpolated values; validation indicators appear (e.g., green "✓ Flux Preserved (0.2% error)").
  - Edge Cases: At 90° tilt, warn "Near-Singularity: Using fallback linear interp" (avoids acos(±1) issues in vecToSph); for roll ≠0, note "Non-Standard Orientation: C0 rotated by {roll}°".
  - Performance Feedback: Spinner for >200ms recomputes; "Cached" label for repeated tilts.
- **User Feedback and Validation Overlay**:
  - **Flux Conservation Indicator**: Below table: "Total Flux: {raw} lm → {tilted} lm (Error: {±0.3}%)". Red if >0.5%; includes trapezoidal integration details on click (∑ I(γ) sin(γ) ΔC Δγ over sphere).
  - **C0 Preservation Check**: "C0 Plane: Preserved ✓ (Max shift: 0.1°)"—confirms no azimuthal flip (e.g., C0 max intensity stays in 0°-10° band).
  - **Peak Tracking**: "Peak Intensity: {raw} cd at γ={rawG}° → {tilted} cd at γ={tiltedG}° (Shift: {ΔG}° expected from tilt)".
  - **Warnings/Alerts**: Pop-up for errors (e.g., "Interpolation Artifact >5%: Consider quadratic method"); progress bar for large files.
  - **Export/Undo**: "Export Tilted IES" (new .ies with transformed data); "Reset to Raw" button.

### Underlying Algorithm Behavior (Black-Box to User)
- **Photometric Sphere Rotation**: Treat candelaValues as points on a unit sphere. For a given tilt (Ry matrix for upward tilt about Y-axis), compute inverse rotation (M_inv). For each observer-fixed direction (C_obs, γ_obs) → unit vector v_obs = sphToVec(C_obs, γ_obs); pre-rotate to original luminaire frame: v_orig = M_inv * v_obs; map back: (C_orig, γ_orig) = vecToSph(v_orig); sample I_tilted(C_obs, γ_obs) = bilinear_interp(original.I, C_orig, γ_orig).
- **Interpolation Details**: Bilinear over nearest 4 points in (C,γ); periodic wrap on C (0°=360°). For quadratic (if enabled): Lagrange 3-point over neighbors, handling C=0°/γ=0°/180° specials per CIE 140 §5.2.2 (e.g., mirror symmetry at poles).
- **Preservation Guarantees**: Rotation preserves total flux (rigid body); C0 axis aligned (no unintended azimuth shift); intensities non-negative (clamp <0 to 0).
- **Computational Flow**: Parse → original CandelaGrid → on tilt: reaimCandela() → tiltedGrid → display (interp to 1° for table) + validate(tiltedGrid, originalGrid).
- **Edge Handling**: Clamp γ_orig to [0,180°]; for 90° tilt, use numerical stability (avoid acos(-1+ε)); if flux error >1%, fallback to original and alert "High Tilt: Manual verification recommended".

This behavior makes the table a powerful simulation tool: users "tilt" the virtual luminaire and see realistic intensity redistribution, aiding compliance design (e.g., "At 15° tilt, UWLr drops 20% due to redirected zenith light").

## File-by-File Upgrade Plan

### Phase 1: Preparation (New Supporting Files)
1. **Create tiltCalculations.js** (public/js/modules/tiltCalculations.js - write new file):
   - **Changes**: Port provided code snippets exactly: d2r/r2d utils; sphToVec/vecToSph; rotation matrices (Rz/Ry/Rx, matMul/matVec, composeRotation/transpose); CandelaGrid class (constructor, _bracket, sampleBilinear/sampleQuadratic); reaimCandela function; validation helpers (approximateFlux, validateReaim, checkC0PlanePreserved).
   - **Details**: CandelaGrid wraps state.candelaValues (2D I[hi][vi], with C=horizontalAngles, G=verticalAngles). Add export { CandelaGrid, reaimCandela, validateReaim, ... };. No modifications to existing files—isolated module.
   - **Testing**: Unit test with sample grid (e.g., 4x5 as in snippets); verify reaimCandela(0°) returns identical grid; check flux err <1e-6.
   - **Risk**: Low (new file); 1-2 hours.

2. **Update globals.js** (public/js/modules/globals.js - replace_in_file):
   - **Changes**: Add to state: `originalCandelaGrid: null` (after parsing, set in initGlobals: `state.originalCandelaGrid = new CandelaGrid(state.horizontalAngles, state.verticalAngles, state.candelaValues);`); `currentTiltParams: {tiltDeg: 0, orientDeg: 0, rollDeg: 0}`; `tiltedCandelaGrid: null`; `validationResults: {}`.
   - **Details**: In initGlobals, after loading tempParsedData: instantiate originalCandelaGrid. Add save/load for tilted params to localStorage. No breaking changes—legacy state preserved.
   - **SEARCH/REPLACE Block 1** (add after state.tiltAngle load):
     ```
     ------- SEARCH
     tiltAngle: parseFloat(localStorage.getItem('tiltAngle')) || 0, // Load from localStorage
     =======
     tiltAngle: parseFloat(localStorage.getItem('tiltAngle')) || 0, // Load from localStorage
     currentTiltParams: JSON.parse(localStorage.getItem('currentTiltParams')) || {tiltDeg: 0, orientDeg: 0, rollDeg: 0},
     originalCandelaGrid: null,
     tiltedCandelaGrid: null,
     validationResults: {},
     useCIEAlgorithm: localStorage.getItem('useCIEAlgorithm') === 'true',
     +++++++ REPLACE
     ```
   - **SEARCH/REPLACE Block 2** (add in initGlobals after temp data load):
     ```
     ------- SEARCH
     state.adjustedVerticalAngles = state.verticalAngles.map(a => a + state.tiltAngle); // Apply tilt
     =======
     state.adjustedVerticalAngles = state.verticalAngles.map(a => a + state.tiltAngle); // Apply tilt (legacy)
     // New CIE grid initialization
     state.originalCandelaGrid = new CandelaGrid(state.horizontalAngles, state.verticalAngles, state.candelaValues);
     state.tiltedCandelaGrid = state.originalCandelaGrid; // Initially untilted
     localStorage.setItem('originalCandelaGrid', JSON.stringify({C: state.horizontalAngles, G: state.verticalAngles, I: state.candelaValues})); // For persistence
     +++++++ REPLACE
     ```
   - **Testing**: Load saved file; confirm grids initialized without errors; toggle flag saves/loads correctly.
   - **Risk**: Medium (state changes); 2 hours + test.

### Phase 2: Core Algorithm Integration
3. **Update iesParser.js** (public/js/modules/iesParser.js - replace_in_file):
   - **Changes**: After successful parse (post-candelaValues validation), instantiate originalCandelaGrid and store in localStorage/temp. Modify parseCandelaData to ensure I[hi][vi] is numeric (apply candelaMultiplier here? No—keep raw, multiply in grid if needed for normalized cd/klm).
   - **Details**: Add import { CandelaGrid } from './tiltCalculations.js';. In try block after candelaCount check: `state.originalCandelaGrid = new CandelaGrid(state.horizontalAngles, state.verticalAngles, state.candelaValues);`. Update tempParsedData to include grid JSON.
   - **SEARCH/REPLACE Block** (after candelaCount validation):
     ```
     ------- SEARCH
     const candelaCount = state.candelaValues.reduce((sum, arr) => sum + arr.length, 0);
     if (candelaCount !== totalCandelaValues) {
       alert('Mismatch in total number of candela values.');
       return;
     }
     =======
     const candelaCount = state.candelaValues.reduce((sum, arr) => sum + arr.length, 0);
     if (candelaCount !== totalCandelaValues) {
       alert('Mismatch in total number of candela values.');
       return;
     }
     // New: Initialize CIE-compatible CandelaGrid
     import { CandelaGrid } from './tiltCalculations.js';
     state.originalCandelaGrid = new CandelaGrid(state.horizontalAngles, state.verticalAngles, state.candelaValues.map(row => row.map(v => v * state.luminaireData['Candela Multiplier'] || 1))); // Optional: normalize here
     +++++++ REPLACE
     ```
   - **Testing**: Parse sample IES; console.log grid; verify I values match expected (multiplied if enabled).
   - **Risk**: Low; 1 hour.

4. **Update dataDisplay.js** (public/js/modules/dataDisplay.js - replace_in_file):
   - **Changes**: Rewrite displayCandelaTable to use reaimCandela for tilted view: `state.tiltedCandelaGrid = reaimCandela(state.originalCandelaGrid, state.currentTiltParams); validateReaim(state.originalCandelaGrid, state.tiltedCandelaGrid, {tolFlux: 0.005});`. Render table from tiltedGrid.sampleBilinear (1° loop).
   - **Details**: import { reaimCandela, validateReaim, CandelaGrid } from './tiltCalculations.js';. In displayCandelaTable: if (state.useCIEAlgorithm) { recompute tilted; use sampleBilinear for cells; add validation display }. For adjusted section: loop vAnglesDisplay, hi; cell.textContent = tiltedGrid.sampleBilinear(hAngles[hi], g); bandClassForGammaAdjusted(g) unchanged (observer-fixed bands).
   - **SEARCH/REPLACE Block 1** (add import at top):
     ```
     ------- SEARCH
     import { state } from './globals.js';
     =======
     import { state } from './globals.js';
     import { CandelaGrid, reaimCandela, validateReaim, checkC0PlanePreserved } from './tiltCalculations.js';
     +++++++ REPLACE
     ```
   - **SEARCH/REPLACE Block 2** (replace adjusted section in displayCandelaTable):
     ```
     ------- SEARCH
     const sep = body.insertRow();
     const sepCell = sep.insertCell();
     sepCell.colSpan = vAnglesDisplay.length + 1;
     sepCell.textContent = 'Adjusted (tilt applied)';
     sepCell.style.fontWeight = 'bold';

     const tilt = Number(state.tiltAngle || 0);
     hAngles.forEach((cAngle, hi) => {
       const row = body.insertRow();
       const rc = row.insertCell();
       rc.textContent = `C${cAngle}`;
       vAnglesDisplay.forEach(g => {
         // For adjusted visualisation, sample intensity at gamma shifted by tilt
         const targetG = g + tilt;
         // Clamp to [0,180] for lookup
         const clamped = Math.max(0, Math.min(180, targetG));
         const v = interpAtGamma(hi, clamped);
         const cell = row.insertCell();
         if (v === '') { cell.textContent = ''; return; }
         cell.textContent = Number(v).toFixed(1);
         cell.style.opacity = 0.9;
         const band = bandClassForGammaAdjusted(targetG);
         if (band) cell.classList.add(band);
       });
     });
     =======
     const sep = body.insertRow();
     const sepCell = sep.insertCell();
     sepCell.colSpan = vAnglesDisplay.length + 1;
     sepCell.textContent = 'Adjusted (tilt applied)';
     sepCell.style.fontWeight = 'bold';

     if (state.originalCandelaGrid) {
       // New CIE simulation: Re-aim the grid
       const tiltParams = state.currentTiltParams || {tiltDeg: Number(state.tiltAngle || 0), orientDeg: 0, rollDeg: 0};
       state.tiltedCandelaGrid = reaimCandela(state.originalCandelaGrid, tiltParams, 'bilinear');
       const validation = validateReaim(state.originalCandelaGrid, state.tiltedCandelaGrid, {tolFlux: 0.005});
       const c0Check = checkC0PlanePreserved(state.originalCandelaGrid, state.tiltedCandelaGrid);
       state.validationResults = { ...validation, c0Check };
       // Add validation row below table
       const valRow = body.insertRow();
       const valCell = valRow.insertCell();
       valCell.colSpan = vAnglesDisplay.length + 1;
       valCell.innerHTML = `<strong>Validation:</strong> Flux Error: ${ (validation.fluxRelErr * 100).toFixed(2) }% ${validation.fluxOK ? '✓' : '⚠'} | C0 Preserved: ${c0Check.C0SameIndex ? 'Yes' : 'No'}`;
       valCell.style.backgroundColor = validation.fluxOK ? '#d4edda' : '#f8d7da';

       hAngles.forEach((cAngle, hi) => {
         const row = body.insertRow();
         const rc = row.insertCell();
         rc.textContent = `C${cAngle}`;
         vAnglesDisplay.forEach(g => {
           const v = state.tiltedCandelaGrid.sampleBilinear(cAngle, g);
           const cell = row.insertCell();
           if (isNaN(v)) { cell.textContent = ''; return; }
           cell.textContent = v.toFixed(1);
           cell.style.opacity = 0.9;
           const band = bandClassForGammaRaw(g); // Observer-fixed banding
           if (band) cell.classList.add(band);
         });
       });
     } else {
       // Legacy gamma shift (unchanged)
       const tilt = Number(state.tiltAngle || 0);
       hAngles.forEach((cAngle, hi) => {
         const row = body.insertRow();
         const rc = row.insertCell();
         rc.textContent = `C${cAngle}`;
         vAnglesDisplay.forEach(g => {
           const targetG = g + tilt;
           const clamped = Math.max(0, Math.min(180, targetG));
           const v = interpAtGamma(hi, clamped);
           const cell = row.insertCell();
           if (v === '') { cell.textContent = ''; return; }
           cell.textContent = Number(v).toFixed(1);
           cell.style.opacity = 0.9;
           const band = bandClassForGammaAdjusted(targetG);
           if (band) cell.classList.add(band);
         });
       });
     }
     +++++++ REPLACE
     ```
   - **Testing**: Toggle flag; apply tilt; verify table recomputes (values differ from legacy shift); flux err <0.5%; C0 check passes for tilt-only.
   - **Risk**: High (display changes); 4 hours + extensive testing.

5. **Update applyTilt in dataDisplay.js** (extend existing):
   - **Changes**: Update currentTiltParams.tiltDeg = newTilt; recompute tiltedCandelaGrid; save to localStorage; call displayCandelaTable().
   - **Details**: Legacy: state.adjustedVerticalAngles. New: reaimCandela call.
   - **SEARCH/REPLACE** (replace function body):
     ```
     ------- SEARCH
     export function applyTilt(newTilt) {
       const t = parseFloat(newTilt);
       if (isNaN(t)) return;
       state.tiltAngle = t;
       localStorage.setItem('tiltAngle', state.tiltAngle);
       state.adjustedVerticalAngles = (state.verticalAngles || []).map(a => a + state.tiltAngle);
       displayCandelaTable();
     }
     =======
     export function applyTilt(newTilt) {
       const t = parseFloat(newTilt);
       if (isNaN(t)) return;
       state.tiltAngle = t;
     if (state.originalCandelaGrid) {
         state.currentTiltParams.tiltDeg = t;
         localStorage.setItem('currentTiltParams', JSON.stringify(state.currentTiltParams));
         if (state.originalCandelaGrid) {
           state.tiltedCandelaGrid = reaimCandela(state.originalCandelaGrid, state.currentTiltParams);
           // Run validation
           state.validationResults = validateReaim(state.originalCandelaGrid, state.tiltedCandelaGrid);
         }
       } else {
         // Legacy
         localStorage.setItem('tiltAngle', state.tiltAngle);
         state.adjustedVerticalAngles = (state.verticalAngles || []).map(a => a + state.tiltAngle);
       }
       displayCandelaTable();
     }
     +++++++ REPLACE
     ```
   - **Testing**: Tilt 15°; check recompute; flux OK; table updates.
   - **Risk**: Medium; 1 hour.

### Phase 3: UI and Validation Enhancements
6. **Update ies-viewer.html** (public/ies-viewer.html - replace_in_file):
   - **Changes**: Add tilt controls (<input type="range" id="tilt-slider" min="0" max="90" value="0"> <button onclick="applyTilt(document.getElementById('tilt-slider').value)">Apply</button>); validation div below table (<div id="validation-display"></div>).
   - **Details**: Wire to JS: on change, call applyTilt; display validationResults in div (e.g., flux err bar).
   - **Testing**: UI interactions trigger recompute without errors.
   - **Risk**: Low; 2 hours.

7. **Update ui.js or main.js** (for event listeners - replace_in_file if needed):
   - **Changes**: Add listeners for new controls; refresh table.
   - **Details**: Minimal—extend setupEventListeners.
   - **Risk**: Low; 1 hour.

8. **Update rowCalculations.js** (for compliance - replace_in_file):
   - **Changes**: In calculateRowCompliance, if row.tilt, load tiltedGrid for the row's luminaireFile (from loadedIESData); use tiltedGrid.getMaxCandelaInRangeForRow (extend methods to grid.sampleBilinear over ranges).
   - **Details**: Add grid.sampleRange(minC, maxC, minG, maxG) { max over 1° samples in range }.
   - **SEARCH/REPLACE** (in getMaxCandelaInRangeForRow):
     ```
     ------- SEARCH
     export function getMaxCandelaInRangeForRow(row, minAngle, maxAngle) {
       // Existing logic: loop horizontal, interp vertical
     }
     =======
     export function getMaxCandelaInRangeForRow(row, minAngle, maxAngle) {
       const grid = row.tilt ? getTiltedGridForRow(row) : new CandelaGrid(state.horizontalAngles, state.verticalAngles, tempCandelaValues);
       let maxVal = 0;
       for (let c = minAngle; c <= maxAngle; c += 5) { // 5° steps for perf
         for (let g = 0; g <= 180; g += 1) {
           const v = grid.sampleBilinear(c, g);
           if (v > maxVal) maxVal = v;
         }
       }
       return maxVal;
     }

     function getTiltedGridForRow(row) {
       // Load row's original grid from loadedIESData[row.luminaireFile]
       const origData = state.loadedIESData[row.luminaireFile];
       const origGrid = new CandelaGrid(origData.horizontalAngles, origData.verticalAngles, origData.candelaValues);
       return reaimCandela(origGrid, {tiltDeg: row.tilt, orientDeg: 0, rollDeg: 0});
     }
     +++++++ REPLACE
     ```
   - **Testing**: Row calc with tilt; verify uses tilted grid, metrics update correctly.
   - **Risk**: High (affects compliance); 3 hours + tests.

### Phase 4: Testing and Merge
- **Checkpoint**: Run full app; test tilt 0-90° on sample IES; verify table behavior per description; compliance changes <5% for 15° tilt (expected redirection).
- **Merge to Main**: After validation in new-version-23.09.25/, use replace_in_file across files; remove flags once stable.
- **Final Validation**: Flux err <0.5%; C0 preserved; table interactive; no regressions in non-tilt use.

This plan ensures a precise, low-risk cutover while delivering the desired Candela table behavior.
