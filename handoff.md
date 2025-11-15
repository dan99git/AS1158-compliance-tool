# Candela Table Tilt Refactor Handoff

## What’s Done
- Reworked displayCandelaTable once already to prove the rotated layout works. Confirmed the column order needs: start at C270, wrap through C0?C90, insert -?, then continue C90?C270. Current file is still the pre-refactor version (straight grid) so layout remains untouched for now.
- Added planning stubs for helpers (getActiveCandelaGrid, sampleCandelaValue, ebuildCandelaValuesFromGrid) and the tilt-aware pplyTilt in previous session, but rolled back after script errors. No helper code currently lives in dataDisplay.js.
- Ensured listener registration (egisterCandelaListener / 
otifyCandelaListeners) stayed intact.

## Issues Encountered
- PowerShell line edits mangled dataDisplay.js (collections were fixed-size, quoting issues, UTF-8 degree symbol). Reverted to a clean copy before layout edits.
- Time sunk into script-based patching; no net code change committed.

## What’s Next (please implement)
1. **Helpers** at top of public/js/modules/dataDisplay.js:
   - Add const VALUE_TOLERANCE = 0.001.
   - Implement getActiveCandelaGrid(), sampleCandelaValue(hIndex, vIndex), ebuildCandelaValuesFromGrid(grid) (sampling from tilted/original grid, fallback to stored values).
2. **displayCandelaTable()** rewrite:
   - Build custom layout array (drop 360°, rotate to start at C270, insert divider column, duplicate C90/C270, tag each entry with sector & duplicate info).
   - Render headers using layout array (?, C columns, -? divider). Add classes/data attributes (candela-header-first/second, candela-header-duplicate, candela-divider-header, etc.).
   - Render rows: positive ? header, first-half samples, divider cell showing -verticalAngle (no numeric negation of data), second-half samples. Use sampleCandelaValue for all intensities. Highlight row/global max using layout metadata and VALUE_TOLERANCE. Call 
otifyCandelaListeners() and ixTableHeaderHighlighting() once at end.
3. **fixTableHeaderHighlighting()** update:
   - Read data-horizontal-index; skip divider cells; preserve tilt shading logic.
4. **applyTilt(angle)** update:
   - Parse 	iltDeg, update state.tiltAngle & state.adjustedVerticalAngles.
   - If state.useCIEAlgorithm !== false and state.originalCandelaGrid, compute state.tiltedCandelaGrid = reaimCandela(...) (tiltDeg/orientDeg 0/rollDeg 0), else clear tilted grid.
   - Call ebuildCandelaValuesFromGrid(activeGrid) so state.candelaValues stays in sync. Then displayCandelaTable() and displayComplianceIESData().
5. **CSS** (public/css/styles.css near existing candela table rules):
   - Style new classes (candela-header-first/second, candela-header-duplicate[-left/right], candela-divider-header, candela-negative-gamma-cell, candela-cell-first/second, etc.) to match the provided screenshot (blue/orange halves, duplicate markers, -? column highlight, dark-mode counterparts).
6. **Verification**:
   - Load a sample IES file, confirm layout matches mock (duplicated C90/C270, -? column, no 360° column).
   - Apply positive/negative tilt; ensure values update (bilinear sampling from tilted grid) and DGIP shading still works.
   - Check browser console & CSV sync (listeners should still fire).

## Notes
- Current dataDisplay.js is effectively the older version (no layout changes). Treat this as a fresh implementation rather than diff-based fixes.
- Please make edits with a proper editor (avoid script-based line hacks) to prevent corruption.
- After implementation, run through the manual tilt test plus any downstream calculations (DGIP/LLI) to ensure they still read from state.candelaValues correctly.
