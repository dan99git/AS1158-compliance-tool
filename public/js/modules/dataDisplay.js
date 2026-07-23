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

  try {
    state.originalCandelaGrid = new CandelaGrid(state.horizontalAngles, state.verticalAngles, state.candelaValues);
    state.tiltedCandelaGrid = state.tiltAngle
      ? reaimCandela(state.originalCandelaGrid, { tiltDeg: state.tiltAngle, orientDeg: 0, rollDeg: 0 })
      : state.originalCandelaGrid;
  } catch (e) {
    console.warn('CandelaGrid rebuild after 22.5° normalization failed:', e);
  }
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

function findHorizontalAngleIndex(targetAngle) {
  const target = normalizeAngle(targetAngle);
  const hAngles = Array.isArray(state.horizontalAngles) ? state.horizontalAngles : [];
  return hAngles.findIndex((angle) => Math.abs(normalizeAngle(angle) - target) < 0.1);
}

function sampleCandelaAngleValue(horizontalAngle, verticalIndex) {
  const vAngles = Array.isArray(state.verticalAngles) ? state.verticalAngles : [];
  const G = vAngles[verticalIndex];
  const grid = getActiveCandelaGrid();

  if (grid && typeof grid.sampleBilinear === 'function' && Number.isFinite(horizontalAngle) && Number.isFinite(G)) {
    try {
      const sampled = grid.sampleBilinear(horizontalAngle, G);
      if (Number.isFinite(sampled)) {
        return sampled;
      }
    } catch (err) {
      // Ignore and fall back to stored grid
    }
  }

  const index = findHorizontalAngleIndex(horizontalAngle);
  return index === -1 ? NaN : sampleCandelaValue(index, verticalIndex);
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
      if (dataset.horizontalAngle === undefined && dataset.horizontalIndex === undefined) {
        return;
      }

      const phi = dataset.horizontalAngle !== undefined
        ? parseFloat(dataset.horizontalAngle)
        : state.horizontalAngles[parseInt(dataset.horizontalIndex, 10)];
      if (!Number.isFinite(phi)) {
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
  const addAngle = (angle, sector, forceDuplicate = false) => {
    const index = findHorizontalAngleIndex(angle);
    layout.push({
      angle: angle,
      originalIndex: index,
      sector: sector,
      isDuplicate: forceDuplicate || processedAngles.has(angle)
    });
    processedAngles.add(angle);
  };
  
  // Blue shaded sector: C270→292.5→315→337.5→C0→22.5→45→67.5→C90
  [270, 292.5, 315, 337.5].forEach(angle => addAngle(angle, 'C270'));
  [0, 22.5, 45, 67.5].forEach(angle => addAngle(angle, 'C0'));
  addAngle(90, 'C90');
  
  // Add divider marker
  layout.push({
    angle: null,
    originalIndex: -1,
    sector: 'divider',
    isDuplicate: false,
    isDivider: true
  });
  
  // Orange shaded sector: duplicate C90→112.5→135→157.5→C180→202.5→225→247.5→duplicate C270
  addAngle(90, 'C90_ORANGE', true);
  [112.5, 135, 157.5].forEach(angle => addAngle(angle, 'C90_ORANGE'));
  [180, 202.5, 225, 247.5].forEach(angle => addAngle(angle, 'C180'));
  addAngle(270, 'C270_ORANGE', true);
  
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

  // Find global maximum intensity across the displayed 22.5-degree layout
  let globalMaxValue = -Infinity;
  let globalMaxRow = -1;
  let globalMaxLayoutIndex = -1;

  // First pass to find maximum values
  for (let v = 0; v < state.verticalAngles.length; v++) {
    customLayout.forEach((item, layoutIndex) => {
      if (item.isDivider) {
        return;
      }
      const value = sampleCandelaAngleValue(item.angle, v);
      if (!Number.isFinite(value)) {
        return;
      }
      if (value > globalMaxValue) {
        globalMaxValue = value;
        globalMaxRow = v;
        globalMaxLayoutIndex = layoutIndex;
      }
    });
  }

  // Find maximum value per row and track duplicates
  const rowMaxValues = [];
  for (let v = 0; v < state.verticalAngles.length; v++) {
    let rowMax = -Infinity;
    let rowMaxLayoutIndexes = [];
    
    customLayout.forEach((item, layoutIndex) => {
      if (item.isDivider) {
        return;
      }
      const value = sampleCandelaAngleValue(item.angle, v);
      if (!Number.isFinite(value)) {
        return;
      }
      if (value > rowMax + VALUE_TOLERANCE) {
        rowMax = value;
        rowMaxLayoutIndexes = [layoutIndex];
      } else if (Math.abs(value - rowMax) <= VALUE_TOLERANCE) {
        rowMaxLayoutIndexes.push(layoutIndex);
      }
    });
    
    rowMaxValues.push({
      value: Number.isFinite(rowMax) ? rowMax : 0,
      layoutIndexes: rowMaxLayoutIndexes
    });
  }

  // Create table rows with highlighting
  for (let v = 0; v < state.verticalAngles.length; v++) {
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
        const value = sampleCandelaAngleValue(item.angle, v);
        cell.textContent = Number.isFinite(value) ? Math.round(value) : '-';
        
        // Store data attributes for highlighting functions
        if (h !== -1) {
          cell.dataset.horizontalIndex = h;
        }
        cell.dataset.horizontalAngle = item.angle;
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
        
        // Add tooltip with angle information
        const originalGamma = state.verticalAngles[v];
        cell.title = `φ=${item.angle}°, γ=${Math.round(originalGamma)}°, I=${Number.isFinite(value) ? Math.round(value) : '-'}cd`;
        
        // Highlight maximum values in the row
        if (rowMaxValues[v].layoutIndexes.includes(layoutIndex)) {
          cell.classList.add('imax-value');
        }
        
        // Special highlight for global maximum
        if (v === globalMaxRow && (layoutIndex === globalMaxLayoutIndex || Math.abs(value - globalMaxValue) <= VALUE_TOLERANCE)) {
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
    // Keep candelaValues as source photometry. Display/export paths sample tiltedCandelaGrid directly.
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


