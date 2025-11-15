// dataDisplay.js - Functions to display luminaire data and tables

const candelaListeners = new Set();

export function registerCandelaListener(callback) {
  if (typeof callback !== 'function') {
    console.warn('registerCandelaListener expects a function');
    return () => {};
  }
  candelaListeners.add(callback);
  return () => {
    candelaListeners.delete(callback);
  };
}

export function notifyCandelaListeners() {
  if (!candelaListeners.size) {
    return;
  }
  const grid = state.candelaValues || [];
  try {
    candelaListeners.forEach(listener => {
      try {
        listener(grid, state);
      } catch (err) {
        console.error('Candela listener error', err);
      }
    });
  } catch (err) {
    console.error('Candela listener dispatch failed', err);
  }
}

import { state } from './globals.js';
import { reaimCandela, CandelaGrid } from './tiltCalculations.js';
import { calculateCompliance } from './calculations/index.js';

const VALUE_TOLERANCE = 0.001;

// Standard display grid (22.5° horizontal separation)
export const STANDARD_HORIZONTAL_ANGLES = [
  0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 
  180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5
];

function normalizeAngle(degrees) {
  const mod = degrees % 360;
  return mod < 0 ? mod + 360 : mod;
}

// Check if IES file horizontal angles match the standard 22.5° grid
function isStandardHorizontalGrid(angles) {
  if (!Array.isArray(angles) || angles.length !== STANDARD_HORIZONTAL_ANGLES.length) {
    return false;
  }
  
  // Check if all standard angles are present (with small tolerance for floating point)
  return STANDARD_HORIZONTAL_ANGLES.every(stdAngle => {
    return angles.some(fileAngle => Math.abs(fileAngle - stdAngle) < 0.1);
  });
}

// Ensure horizontal angles match standard grid, interpolate if needed
export function ensureStandardHorizontalGrid() {
  if (!state.originalCandelaGrid || !Array.isArray(state.horizontalAngles)) {
    return;
  }
  
  // Check if already standard
  if (isStandardHorizontalGrid(state.horizontalAngles)) {
    console.log('IES file already uses standard 22.5° horizontal grid - using raw values');
    state.useRawHorizontalAngles = true;
    return;
  }
  
  console.log('IES file uses non-standard horizontal angles - will interpolate to 22.5° grid');
  state.useRawHorizontalAngles = false;
  
  // Store original angles
  state.originalHorizontalAngles = [...state.horizontalAngles];
  
  // Replace with standard angles
  state.horizontalAngles = [...STANDARD_HORIZONTAL_ANGLES];
  
  // Rebuild candela values using interpolation
  rebuildCandelaValuesFromGrid(state.originalCandelaGrid);
}

let rotationControlWired = false;

function ensureRotationButton() {
  if (rotationControlWired) return;
  const button = document.getElementById('rotate-c0-button');
  if (!button) return;
  rotationControlWired = true;
  button.addEventListener('click', () => rotateHorizontalBy(90));
}

function rotateHorizontalBy(deltaDegrees) {
  if (!Array.isArray(state.horizontalAngles) || !state.horizontalAngles.length) {
    console.warn('[Candela Rotation] No horizontal angles available');
    return;
  }

  const originalAngles = state.horizontalAngles.slice();
  const originalCandela = Array.isArray(state.candelaValues)
    ? state.candelaValues.map((row) => Array.isArray(row) ? row.slice() : [])
    : [];

  const pairs = originalAngles.map((angle, index) => ({
    angle: normalizeAngle(angle + deltaDegrees),
    index
  }));

  pairs.sort((a, b) => {
    if (a.angle === b.angle) return a.index - b.index;
    return a.angle - b.angle;
  });

  state.horizontalAngles = pairs.map((p) => p.angle);
  state.candelaValues = pairs.map((p) => originalCandela[p.index] || []);

  try {
    state.originalCandelaGrid = new CandelaGrid(
      state.horizontalAngles,
      state.verticalAngles,
      state.candelaValues.map((row) => row.slice())
    );
  } catch (error) {
    console.warn('[Candela Rotation] Failed to rebuild original grid', error);
    state.originalCandelaGrid = null;
  }

  state.tiltedCandelaGrid = null;

  if (state.currentFileName && state.loadedIESData && state.loadedIESData[state.currentFileName]) {
    const entry = state.loadedIESData[state.currentFileName];
    entry.horizontalAngles = state.horizontalAngles.slice();
    entry.candelaValues = state.candelaValues.map((row) => row.slice());
  }

  applyTilt(state.tiltAngle || 0);
  calculateCompliance();
}

function getActiveCandelaGrid() {
  return state.tiltedCandelaGrid || state.originalCandelaGrid || null;
}

function sampleCandelaValue(horizontalIndex, verticalIndex) {
  const hAngles = Array.isArray(state.horizontalAngles) ? state.horizontalAngles : [];
  const vAngles = Array.isArray(state.verticalAngles) ? state.verticalAngles : [];
  const C = hAngles[horizontalIndex];
  const G = vAngles[verticalIndex];
  const grid = getActiveCandelaGrid();

  if (grid && typeof grid.sampleBilinear === 'function' && Number.isFinite(C) && Number.isFinite(G)) {
    try {
      const sampled = grid.sampleBilinear(C, G);
      if (Number.isFinite(sampled)) {
        return sampled;
      }
    } catch (err) {
      // Ignore and fall back to stored grid
    }
  }

  const column = Array.isArray(state.candelaValues) ? state.candelaValues[horizontalIndex] : null;
  const fallback = Array.isArray(column) ? column[verticalIndex] : undefined;
  return Number.isFinite(fallback) ? fallback : NaN;
}

function rebuildCandelaValuesFromGrid(grid) {
  if (!grid || typeof grid.sampleBilinear !== 'function') {
    return;
  }

  const hAngles = Array.isArray(state.horizontalAngles) ? state.horizontalAngles : [];
  const vAngles = Array.isArray(state.verticalAngles) ? state.verticalAngles : [];
  if (!hAngles.length || !vAngles.length) {
    return;
  }

  const previous = state.candelaValues;
  const rebuilt = hAngles.map((Cdeg, hIdx) => (
    vAngles.map((Gdeg, vIdx) => {
      try {
        const value = grid.sampleBilinear(Cdeg, Gdeg);
        if (Number.isFinite(value)) {
          return value;
        }
      } catch (err) {
        // Ignore and use fallback
      }
      const fallbackRow = Array.isArray(previous) ? previous[hIdx] : null;
      const fallback = Array.isArray(fallbackRow) ? fallbackRow[vIdx] : undefined;
      return Number.isFinite(fallback) ? fallback : 0;
    })
  ));

  state.candelaValues = rebuilt;
}
// Display luminaire data in the form
export function displayLuminaireData() {
  const container = document.getElementById('luminaire-data');
  if (!container) {
    console.warn('displayLuminaireData: container #luminaire-data not found');
    return;
  }
  container.innerHTML = '';
  const form = document.createElement('form');
  form.id = 'data-form';

  // Create Keywords Section
  if (Object.keys(state.keywords).length > 0) {
    const keywordsSection = document.createElement('div');
    keywordsSection.className = 'keywords-section';
    
    // Add section header
    const keywordHeader = document.createElement('div');
    keywordHeader.className = 'section-header';
    keywordHeader.textContent = 'Keywords';
    keywordsSection.appendChild(keywordHeader);
    
    // Create row for keywords
    const keywordsRow = document.createElement('div');
    keywordsRow.className = 'row';
    
    // Add each keyword as a field in a column
    for (const key in state.keywords) {
      const column = document.createElement('div');
      column.className = 'column';
      
      const fieldContainer = document.createElement('div');
      fieldContainer.className = 'field-container';
      
      const label = document.createElement('label');
      label.className = 'field-label';
      
      // Create a span for the field name with special styling
      const fieldName = document.createElement('span');
      fieldName.className = 'field-name';
      fieldName.textContent = `[${key}]:`;
      label.appendChild(fieldName);
      
      const input = document.createElement('input');
      input.type = 'text';
      input.value = state.keywords[key];
      input.className = 'field-input';
      input.dataset.keyword = key;
      
      fieldContainer.appendChild(label);
      fieldContainer.appendChild(input);
      column.appendChild(fieldContainer);
      keywordsRow.appendChild(column);
    }
    
    keywordsSection.appendChild(keywordsRow);
    form.appendChild(keywordsSection);
  }

  // Create Luminaire Data Points Section
  const luminaireSection = document.createElement('div');
  luminaireSection.className = 'luminaire-section';
  
  // Add section header
  const dataHeader = document.createElement('div');
  dataHeader.className = 'section-header';
  dataHeader.textContent = 'Luminaire Data Points';
  luminaireSection.appendChild(dataHeader);
  
  // Create row for luminaire data
  const luminaireRow = document.createElement('div');
  luminaireRow.className = 'row';
  
  // Add each luminaire data point as a field in a column
  for (const key in state.luminaireData) {
    const column = document.createElement('div');
    column.className = 'column';
    
    const fieldContainer = document.createElement('div');
    fieldContainer.className = 'field-container';
    
    const label = document.createElement('label');
    label.className = 'field-label';
    label.textContent = key + ':';
    
    const input = document.createElement('input');
    input.type = 'text';
    input.value = state.luminaireData[key];
    input.className = 'field-input';
    input.dataset.key = key;
    
    fieldContainer.appendChild(label);
    fieldContainer.appendChild(input);
    column.appendChild(fieldContainer);
    luminaireRow.appendChild(column);
  }
  
  luminaireSection.appendChild(luminaireRow);
  form.appendChild(luminaireSection);
  
  container.appendChild(form);
}

// Save luminaire data from form inputs
export function saveLuminaireData() {
  const inputs = document.querySelectorAll('.field-input');
  inputs.forEach(input => {
    if (input.dataset.key) {
      const key = input.dataset.key;
      state.luminaireData[key] = isNaN(input.value) ? input.value : parseFloat(input.value);
    } else if (input.dataset.keyword) {
      const key = input.dataset.keyword;
      state.keywords[key] = input.value;
    }
  });
  alert('Luminaire data and keywords updated.');
  displayCandelaTable();
}

// Apply proper header highlighting for tilt-adjusted cell highlighting
function fixTableHeaderHighlighting() {
  const tiltAngleInput = document.getElementById('tilt-angle');
  const tiltAngle = tiltAngleInput ? parseFloat(tiltAngleInput.value) || 0 : state.tiltAngle || 0;

  const rows = document.querySelectorAll('#candela-table tr');

  const allCells = document.querySelectorAll('#candela-table td');
  allCells.forEach(cell => {
    cell.classList.remove('tilt-adjusted-cell', 'tilt-adjusted-negative', 'tilt-adjusted-positive', 'tilt-adjusted-neutral');
    cell.title = '';
  });

  const MIN_ANGLE = 65;
  const MAX_ANGLE = 85;

  rows.forEach((row, rowIndex) => {
    if (rowIndex === 0) {
      return;
    }

    const headerCell = row.querySelector('th');
    if (!headerCell) {
      return;
    }

    const gamma = headerCell.dataset && headerCell.dataset.verticalAngle !== undefined
      ? parseFloat(headerCell.dataset.verticalAngle)
      : parseFloat(headerCell.textContent);
    if (!Number.isFinite(gamma)) {
      return;
    }

    const cells = Array.from(row.querySelectorAll('td'));
    cells.forEach(cell => {
      const dataset = cell.dataset || {};
      if (dataset.horizontalIndex === undefined) {
        return;
      }

      const index = parseInt(dataset.horizontalIndex, 10);
      if (!Number.isFinite(index) || index < 0 || index >= state.horizontalAngles.length) {
        return;
      }

      const phi = state.horizontalAngles[index];
      if (typeof phi !== 'number') {
        return;
      }

      const cosPhi = Math.cos(phi * Math.PI / 180);
      const effectiveAngle = gamma - tiltAngle * cosPhi;

      const inOriginalRange = gamma >= MIN_ANGLE && gamma <= MAX_ANGLE;
      const inEffectiveRange = effectiveAngle >= MIN_ANGLE && effectiveAngle <= MAX_ANGLE;

      if (Math.abs(tiltAngle) < 0.001) {
        if (inOriginalRange) {
          cell.classList.add('tilt-adjusted-neutral');
          cell.title = 'Vertical angle ' + gamma + '� in range ' + MIN_ANGLE + '�-' + MAX_ANGLE + '�';
        }
        return;
      }

      if (inEffectiveRange) {
        const angleDiff = effectiveAngle - gamma;

        if (Math.abs(angleDiff) < 0.5) {
          cell.classList.add('tilt-adjusted-neutral');
          cell.title = 'Minimal shift: ' + effectiveAngle.toFixed(1) + '� (Original: ' + gamma + '�)';
        } else if (angleDiff < 0) {
          cell.classList.add('tilt-adjusted-negative');
          cell.title = 'Negative shift: ' + effectiveAngle.toFixed(1) + '� (Original: ' + gamma + '�)';
        } else {
          cell.classList.add('tilt-adjusted-positive');
          cell.title = 'Positive shift: ' + effectiveAngle.toFixed(1) + '� (Original: ' + gamma + '�)';
        }
      }
    });
  });
}

// Helper function to create custom layout array with C270-C0-C90 ordering
function createCustomLayoutArray() {
  const layout = [];
  const processedAngles = new Set();
  
  // Blue shaded sector: C270→285→300→315→330→345→C0→15→30→45→60→75→C90
  // First part: 270°, 285°, 300°, 315°, 330°, 345° (C270 section)
  for (let angle = 270; angle < 360; angle += 15) {
    const index = state.horizontalAngles.indexOf(angle);
    if (index !== -1) {
      layout.push({
        angle: angle,
        originalIndex: index,
        sector: 'C270',
        isDuplicate: false
      });
      processedAngles.add(angle);
    }
  }
  
  // Second part: 0° (C0 section)
  const c0Index = state.horizontalAngles.indexOf(0);
  if (c0Index !== -1) {
    layout.push({
      angle: 0,
      originalIndex: c0Index,
      sector: 'C0',
      isDuplicate: processedAngles.has(0)
    });
    processedAngles.add(0);
  }
  
  // Third part: 15°, 30°, 45°, 60°, 75° (continuing from C0)
  for (let angle = 15; angle <= 75; angle += 15) {
    const index = state.horizontalAngles.indexOf(angle);
    if (index !== -1) {
      layout.push({
        angle: angle,
        originalIndex: index,
        sector: 'C0',
        isDuplicate: processedAngles.has(angle)
      });
      processedAngles.add(angle);
    }
  }
  
  // Fourth part: 90° (C90 end of blue section)
  const c90Index = state.horizontalAngles.indexOf(90);
  if (c90Index !== -1) {
    layout.push({
      angle: 90,
      originalIndex: c90Index,
      sector: 'C90',
      isDuplicate: processedAngles.has(90)
    });
    processedAngles.add(90);
  }
  
  // Add divider marker
  layout.push({
    angle: null,
    originalIndex: -1,
    sector: 'divider',
    isDuplicate: false,
    isDivider: true
  });
  
  // Orange shaded sector: C90→105→120→135→150→165→C180→195→210→225→240→255→C270
  // Start with C90 (90°) again for orange section
  if (c90Index !== -1) {
    layout.push({
      angle: 90,
      originalIndex: c90Index,
      sector: 'C90_ORANGE',
      isDuplicate: true // This is the duplicate C90 shown in the orange sector
    });
  }
  
  // Continue with 105°, 120°, 135°, 150°, 165° 
  for (let angle = 105; angle <= 165; angle += 15) {
    const index = state.horizontalAngles.indexOf(angle);
    if (index !== -1) {
      layout.push({
        angle: angle,
        originalIndex: index,
        sector: 'C90_ORANGE',
        isDuplicate: processedAngles.has(angle)
      });
      processedAngles.add(angle);
    }
  }
  
  // Add 180° (C180 section)
  const c180Index = state.horizontalAngles.indexOf(180);
  if (c180Index !== -1) {
    layout.push({
      angle: 180,
      originalIndex: c180Index,
      sector: 'C180',
      isDuplicate: processedAngles.has(180)
    });
    processedAngles.add(180);
  }
  
  // Continue with 195°, 210°, 225°, 240°, 255°
  for (let angle = 195; angle <= 255; angle += 15) {
    const index = state.horizontalAngles.indexOf(angle);
    if (index !== -1) {
      layout.push({
        angle: angle,
        originalIndex: index,
        sector: 'C180',
        isDuplicate: processedAngles.has(angle)
      });
      processedAngles.add(angle);
    }
  }
  
  // End with C270 (270°) again for orange section
  const c270Index = state.horizontalAngles.indexOf(270);
  if (c270Index !== -1) {
    layout.push({
      angle: 270,
      originalIndex: c270Index,
      sector: 'C270_ORANGE',
      isDuplicate: true // This is the duplicate C270 shown in the orange sector
    });
  }
  
  return layout;
}

// Display candela table with tilt-aware custom layout
export function displayCandelaTable() {
  const table = document.getElementById('candela-table');
  ensureRotationButton();
  table.innerHTML = '';
  
  // Create custom layout array
  const customLayout = createCustomLayoutArray();
  
  // Create header row
  const headerRow = document.createElement('tr');
  const cornerHeader = document.createElement('th');
  cornerHeader.textContent = 'Vertical \\ Horizontal';
  cornerHeader.className = 'corner-header';
  headerRow.appendChild(cornerHeader);

  // Add headers based on custom layout
  customLayout.forEach((item, layoutIndex) => {
    const th = document.createElement('th');
    
    if (item.isDivider) {
      th.textContent = '-γ';
      th.className = 'divider-header';
      th.style.backgroundColor = document.body.classList.contains('dark-mode') ? '#333' : '#ddd';
      th.style.fontStyle = 'italic';
    } else {
      th.textContent = Math.round(item.angle);
      
      // Add sector-based styling
      if (item.sector === 'C270') {
        th.classList.add('sector-c270');
      } else if (item.sector === 'C0') {
        th.classList.add('sector-c0');
      } else if (item.sector === 'C90') {
        th.classList.add('sector-c90');
      } else if (item.sector === 'C90_ORANGE') {
        th.classList.add('sector-c90-orange');
      } else if (item.sector === 'C180') {
        th.classList.add('sector-c180');
      } else if (item.sector === 'C270_ORANGE') {
        th.classList.add('sector-c270-orange');
      }
      
      // Mark duplicates
      if (item.isDuplicate) {
        th.classList.add('duplicate-column');
        th.title = `Duplicate column: ${item.angle}°`;
      }
    }
    
    headerRow.appendChild(th);
  });
  
  table.appendChild(headerRow);

  // Find global maximum intensity
  let globalMaxValue = 0;
  let globalMaxRow = -1;
  let globalMaxOriginalCol = -1;

  // First pass to find maximum values (using original indices)
  for (let v = 0; v < state.adjustedVerticalAngles.length; v++) {
    for (let h = 0; h < state.horizontalAngles.length; h++) {
      const value = state.candelaValues[h][v];
      if (value > globalMaxValue) {
        globalMaxValue = value;
        globalMaxRow = v;
        globalMaxOriginalCol = h;
      }
    }
  }

  // Find maximum value per row and track duplicates
  const rowMaxValues = [];
  for (let v = 0; v < state.adjustedVerticalAngles.length; v++) {
    let rowMax = 0;
    let rowMaxOriginalCols = []; // Track original column indices with max value
    
    // First pass to find the maximum value
    for (let h = 0; h < state.horizontalAngles.length; h++) {
      const value = state.candelaValues[h][v];
      if (value > rowMax) {
        rowMax = value;
      }
    }
    
    // Second pass to collect all original columns with max value
    for (let h = 0; h < state.horizontalAngles.length; h++) {
      const value = state.candelaValues[h][v];
      // Include a small tolerance for floating point comparisons
      if (Math.abs(value - rowMax) < 0.001) {
        rowMaxOriginalCols.push(h);
      }
    }
    
    rowMaxValues.push({
      value: rowMax,
      originalCols: rowMaxOriginalCols
    });
  }

  // Create table rows with highlighting
  for (let v = 0; v < state.adjustedVerticalAngles.length; v++) {
    const row = document.createElement('tr');
    const angleCell = document.createElement('th');
    // Use original vertical angles for display, not the tilt-adjusted ones
    const verticalAngle = Math.round(state.verticalAngles[v]);
    angleCell.textContent = verticalAngle;
    
    // Remove all previous styling classes from the row to avoid conflicts
    row.className = '';
    
    const originalGamma = state.verticalAngles[v];
    angleCell.dataset.verticalAngle = originalGamma;
    angleCell.style.backgroundColor = '';
    angleCell.title = '';

    row.appendChild(angleCell);

    // Add cells based on custom layout
    customLayout.forEach((item, layoutIndex) => {
      const cell = document.createElement('td');
      
      if (item.isDivider) {
        // Create divider cell with negative vertical angle
        const negativeGamma = -Math.round(state.verticalAngles[v]);
        cell.textContent = negativeGamma;
        cell.className = 'divider-cell';
        cell.title = `Negative gamma: ${negativeGamma}°`;
      } else {
        const h = item.originalIndex;
        const value = state.candelaValues[h][v];
        cell.textContent = Math.round(value);
        
        // Store data attributes for highlighting functions
        cell.dataset.horizontalIndex = h;
        cell.dataset.layoutIndex = layoutIndex;
        cell.dataset.sector = item.sector;
        
        // Add sector-based highlighting
        if (item.sector === 'C270') {
          cell.classList.add('sector-c270-cell');
        } else if (item.sector === 'C0') {
          cell.classList.add('sector-c0-cell');
        } else if (item.sector === 'C90') {
          cell.classList.add('sector-c90-cell');
        } else if (item.sector === 'C90_ORANGE') {
          cell.classList.add('sector-c90-orange-cell');
        } else if (item.sector === 'C180') {
          cell.classList.add('sector-c180-cell');
        } else if (item.sector === 'C270_ORANGE') {
          cell.classList.add('sector-c270-orange-cell');
        }
        
        // Mark duplicate cells
        if (item.isDuplicate) {
          cell.classList.add('duplicate-cell');
        }
        
        // Calculate the effective angle for this specific angle combination
        const phi = state.horizontalAngles[h];
        const directionFactor = Math.cos(phi * Math.PI / 180);
        const tiltEffect = state.tiltAngle * directionFactor;
        const originalGamma = state.verticalAngles[v];
        const effectiveGamma = originalGamma + tiltEffect;
        
        // Add tooltip with angle information
        cell.title = `φ=${Math.round(item.angle)}°, γ=${Math.round(originalGamma)}°, I=${Math.round(value)}cd`;
        
        // Highlight maximum values in the row
        if (rowMaxValues[v].originalCols.includes(h)) {
          cell.classList.add('imax-value');
        }
        
        // Special highlight for global maximum
        if (v === globalMaxRow && h === globalMaxOriginalCol) {
          cell.classList.add('global-imax');
        }
      }
      
      row.appendChild(cell);
    });
    
    table.appendChild(row);
  }
  
  applyBandHighlighting();
  
  // Call the function to fix header highlighting after table is fully generated
  fixTableHeaderHighlighting();
  
  // Add event listener to update highlighting when tilt angle changes
  const tiltAngleInput = document.getElementById('tilt-angle');
  if (tiltAngleInput) {
    // Remove any existing listeners to avoid duplicates
    tiltAngleInput.removeEventListener('input', fixTableHeaderHighlighting);
    tiltAngleInput.addEventListener('input', fixTableHeaderHighlighting);
  } else {
    // If the element isn't available yet, add a listener to the window load event
    window.addEventListener('DOMContentLoaded', function() {
      const delayedInput = document.getElementById('tilt-angle');
      if (delayedInput) {
        delayedInput.removeEventListener('input', fixTableHeaderHighlighting);
        delayedInput.addEventListener('input', fixTableHeaderHighlighting);
      }
    });
  }
}

export function applyBandHighlighting() {
  const rows = document.querySelectorAll('#candela-table tr');
  if (!rows.length) {
    return;
  }

  const selectedBand = document.querySelector('input[name="band-toggle"]:checked');
  const bandKey = selectedBand ? selectedBand.value : 'none';

  const bandConfig = {
    dgip: { min: 65, max: 85, className: 'angle-range-dgip', label: 'DGIP' },
    lli: { min: 80, max: 90, className: 'angle-range-lli', label: 'LLI' }
  };

  rows.forEach((row, rowIndex) => {
    if (rowIndex === 0) {
      return;
    }

    const headerCell = row.querySelector('th');
    if (!headerCell) {
      return;
    }

    const verticalAngle = headerCell.dataset && headerCell.dataset.verticalAngle !== undefined
      ? parseFloat(headerCell.dataset.verticalAngle)
      : parseFloat(headerCell.textContent);

    const dataCells = Array.from(row.querySelectorAll('td'));

    // Clear previous band classes/titles
    headerCell.classList.remove('angle-range-dgip', 'angle-range-lli');
    headerCell.style.backgroundColor = '';
    headerCell.title = '';
    dataCells.forEach(cell => {
      cell.classList.remove('angle-range-dgip', 'angle-range-lli');
    });

    if (!Number.isFinite(verticalAngle)) {
      return;
    }

    if (!selectedBand || bandKey === 'none') {
      return;
    }

    const band = bandConfig[bandKey];
    if (!band) {
      return;
    }

    if (verticalAngle >= band.min && verticalAngle <= band.max) {
      headerCell.classList.add(band.className);
      headerCell.title = `${band.label} band: ${band.min}\u00B0-${band.max}\u00B0`;
      dataCells.forEach(cell => {
        cell.classList.add(band.className);
      });
    }
  });
}

// Apply tilt to vertical angles
export function applyTilt(angle) {
  // Update the state
  state.tiltAngle = angle;
  state.adjustedVerticalAngles = state.verticalAngles.map(a => a + state.tiltAngle);
  
  // Rebuild the active (tilted) grid so sampling reflects current tilt
  if (state.originalCandelaGrid) {
    try {
      state.tiltedCandelaGrid = reaimCandela(state.originalCandelaGrid, { tiltDeg: state.tiltAngle, orientDeg: 0, rollDeg: 0 });
    } catch (e) {
      console.warn('Failed to build tilted candela grid, falling back to original grid', e);
      state.tiltedCandelaGrid = state.originalCandelaGrid;
    }
    // Materialize candelaValues from the current active grid for table rendering
    rebuildCandelaValuesFromGrid(state.tiltedCandelaGrid || state.originalCandelaGrid);
  }
  
  // Update displays
  displayCandelaTable();
  displayComplianceIESData(); // Update IES data in Compliance tab
  
  // Notify any listeners that candela grid changed
  notifyCandelaListeners();
  
  console.log('Applied tilt angle:', angle);
}

// Reset all IES data fields in the Compliance tab to their default state
export function resetComplianceIESData() {
  console.log('Resetting compliance IES data fields');
  
  // Helper function to reset an element's text content
  const resetElement = (id) => {
    const element = document.getElementById(id);
    if (element) element.textContent = '-';
  };
  
  // Reset keyword fields
  resetElement('ies-test');
  resetElement('ies-testlab');
  resetElement('ies-testdate');
  resetElement('ies-issuedate');
  resetElement('ies-nearfield');
  resetElement('ies-lampposition');
  resetElement('ies-other');
  resetElement('ies-manufac');
  resetElement('ies-lamp');
  
  // Reset luminaire data fields
  resetElement('ies-num-lamps');
  resetElement('ies-lumens-per-lamp');
  resetElement('ies-candela-multiplier');
  resetElement('ies-num-vertical-angles');
  resetElement('ies-num-horizontal-angles');
  resetElement('ies-photometric-type');
  resetElement('ies-units-type');
  resetElement('ies-width-lp');
  resetElement('ies-length-lr');
  resetElement('ies-height');
  resetElement('ies-ballast-factor');
  resetElement('ies-input-watts');
}

// Display IES data in the Compliance tab
export function displayComplianceIESData() {
  // First reset all fields to ensure old data is cleared
  resetComplianceIESData();
  
  // Helper function to update an element's text content
  const updateElement = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };
  
  // Update IES data in the Compliance tab
  if (Object.keys(state.keywords).length > 0) {
    // Update keyword fields
    updateElement('ies-test', state.keywords['TEST'] || '-');
    updateElement('ies-testlab', state.keywords['TESTLAB'] || '-');
    updateElement('ies-testdate', state.keywords['TESTDATE'] || '-');
    updateElement('ies-issuedate', state.keywords['ISSUEDATE'] || '-');
    updateElement('ies-nearfield', state.keywords['NEARFIELD'] || '-');
    updateElement('ies-lampposition', state.keywords['LAMPPOSITION'] || '-');
    updateElement('ies-other', state.keywords['OTHER'] || '-');
    updateElement('ies-manufac', state.keywords['MANUFAC'] || '-');
    updateElement('ies-lamp', state.keywords['LAMP'] || '-');
  }

  // Update luminaire data fields
  if (Object.keys(state.luminaireData).length > 0) {
    updateElement('ies-num-lamps', state.luminaireData['Number of Lamps'] || '-');
    updateElement('ies-lumens-per-lamp', state.luminaireData['Lumens per Lamp'] || '-');
    updateElement('ies-candela-multiplier', state.luminaireData['Candela Multiplier'] || '-');
    updateElement('ies-num-vertical-angles', state.verticalAngles.length || '-');
    updateElement('ies-num-horizontal-angles', state.horizontalAngles.length || '-');
    updateElement('ies-photometric-type', state.luminaireData['Photometric Type'] || '-');
    updateElement('ies-units-type', state.luminaireData['Units Type'] || '-');
    updateElement('ies-width-lp', state.luminaireData['Width (LP)'] || '-');
    updateElement('ies-length-lr', state.luminaireData['Length (LR)'] || '-');
    updateElement('ies-height', state.luminaireData['Height'] || '-');
    updateElement('ies-ballast-factor', state.luminaireData['Ballast Factor'] || '-');
    updateElement('ies-input-watts', state.luminaireData['Input Watts'] || '-');
  }
}

// Initialize data display
export function initDataDisplay() {
  // Initialize the IES data display in the Compliance tab
  ensureRotationButton();
  displayComplianceIESData();
}


