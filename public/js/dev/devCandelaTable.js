// devCandelaTable.js - Candela table and heatmap controls for Dev Lab

import { state } from '../modules/globals.js';
import { reaimCandela } from '../modules/tiltCalculations.js';
import { devState } from './devState.js';
import { getHeatmapColorForScheme, getColorLuminance } from './devUtils.js';

// Candela Table Controls
export function initCandelaTableControls() {
  const updateBtn = document.getElementById('update-candela-table');
  const heatmapEnabled = document.getElementById('heatmap-enabled');
  const heatmapScheme = document.getElementById('heatmap-scheme');
  const heatmapIntensity = document.getElementById('heatmap-intensity');
  const intensityValue = document.getElementById('heatmap-intensity-value');
  const tiltInput = document.getElementById('candela-tilt');

  if (!updateBtn || !heatmapEnabled || !heatmapScheme || !heatmapIntensity || !intensityValue || !tiltInput) {
    return;
  }

  // Update intensity display
  heatmapIntensity.addEventListener('input', () => {
    intensityValue.textContent = `${heatmapIntensity.value}%`;
  });

  // Auto-update on control changes
  [heatmapEnabled, heatmapScheme, heatmapIntensity].forEach(control => {
    control.addEventListener('change', () => {
      if (devState.currentGrid) renderCandelaTable();
    });
  });

  // Update button handler
  updateBtn.addEventListener('click', () => {
    if (!devState.currentGrid) {
      alert('Please load an IES file first');
      return;
    }

    const tilt = parseFloat(tiltInput.value) || 0;

    // Apply tilt
    devState.tiltedGrid = reaimCandela(devState.currentGrid, { tiltDeg: tilt });

    renderCandelaTable();
  });
}

export function renderCandelaTable() {
  const table = document.getElementById('dev-candela-table');
  if (!table) return;

  const grid = devState.tiltedGrid || devState.currentGrid;

  if (!grid || !state.horizontalAngles.length || !state.verticalAngles.length) {
    table.innerHTML = '<tr><td style="padding:20px;">No data available</td></tr>';
    return;
  }

  const vAngles = state.verticalAngles;
  const heatmapEnabled = document.getElementById('heatmap-enabled')?.checked;
  const colorScheme = document.getElementById('heatmap-scheme')?.value || 'thermal';
  const intensityInput = document.getElementById('heatmap-intensity');
  const intensityPct = intensityInput ? parseInt(intensityInput.value, 10) / 100 : 1;

  // Create custom layout array (mirroring main app)
  const customLayout = createCustomLayoutArray();
  const displayedColumnCount = customLayout.filter(item => !item.isDivider).length;
  const sampleLayoutValue = (angle, verticalAngle) => {
    if (grid && typeof grid.sampleBilinear === 'function') {
      const value = grid.sampleBilinear(angle, verticalAngle);
      if (Number.isFinite(value)) return value;
    }
    return NaN;
  };

  // Find global min/max for heatmap scaling
  let minValue = Infinity;
  let maxValue = -Infinity;
  let sumValue = 0;
  let countValue = 0;
  let globalMaxRow = -1;
  let globalMaxLayoutIndex = -1;

  // First pass: find global max and stats
  const rowMaxValues = [];
  for (let v = 0; v < vAngles.length; v++) {
    let rowMax = -Infinity;
    const rowMaxLayoutIndexes = [];

    customLayout.forEach((item, layoutIndex) => {
      if (item.isDivider) return;
      const I = sampleLayoutValue(item.angle, vAngles[v]);
      if (!Number.isFinite(I)) return;
      if (I > maxValue) {
        maxValue = I;
        globalMaxRow = v;
        globalMaxLayoutIndex = layoutIndex;
      }
      if (I < minValue) minValue = I;
      if (I > rowMax + 0.001) {
        rowMax = I;
        rowMaxLayoutIndexes.length = 0;
        rowMaxLayoutIndexes.push(layoutIndex);
      } else if (Math.abs(I - rowMax) <= 0.001) {
        rowMaxLayoutIndexes.push(layoutIndex);
      }
      sumValue += I;
      countValue++;
    });

    rowMaxValues.push({
      value: Number.isFinite(rowMax) ? rowMax : 0,
      layoutIndexes: rowMaxLayoutIndexes
    });
  }

  if (!Number.isFinite(minValue)) minValue = 0;
  if (!Number.isFinite(maxValue)) maxValue = 0;
  const avgValue = countValue ? sumValue / countValue : 0;

  // Build table HTML with main app structure
  table.innerHTML = '';

  // Header row
  const headerRow = document.createElement('tr');
  const cornerHeader = document.createElement('th');
  cornerHeader.textContent = 'Vertical \\ Horizontal';
  cornerHeader.className = 'corner-header';
  headerRow.appendChild(cornerHeader);

  // Add headers based on custom layout
  customLayout.forEach(item => {
    const th = document.createElement('th');

    if (item.isDivider) {
      th.textContent = '-γ';
      th.className = 'divider-header';
    } else {
      th.textContent = Math.round(item.angle);

      // Add sector classes
      if (item.sector === 'C270') th.classList.add('sector-c270');
      else if (item.sector === 'C0') th.classList.add('sector-c0');
      else if (item.sector === 'C90') th.classList.add('sector-c90');
      else if (item.sector === 'C90_ORANGE') th.classList.add('sector-c90-orange');
      else if (item.sector === 'C180') th.classList.add('sector-c180');
      else if (item.sector === 'C270_ORANGE') th.classList.add('sector-c270-orange');

      if (item.isDuplicate) {
        th.classList.add('duplicate-column');
        th.title = `Duplicate column: ${item.angle}°`;
      }
    }

    headerRow.appendChild(th);
  });

  table.appendChild(headerRow);

  // Data rows
  vAngles.forEach((gamma, vIdx) => {
    const row = document.createElement('tr');
    const angleCell = document.createElement('th');
    angleCell.textContent = Math.round(gamma);
    row.appendChild(angleCell);

    customLayout.forEach(item => {
      const cell = document.createElement('td');

      if (item.isDivider) {
        // Divider cell with negative angle
        const negGamma = -Math.round(gamma);
        cell.textContent = negGamma;
        cell.className = 'divider-cell';
        cell.title = `Negative gamma: ${negGamma}°`;
      } else {
        const I = sampleLayoutValue(item.angle, gamma);
        cell.textContent = Number.isFinite(I) ? Math.round(I) : '-';

        // Add sector cell classes
        if (item.sector === 'C270') cell.classList.add('sector-c270-cell');
        else if (item.sector === 'C0') cell.classList.add('sector-c0-cell');
        else if (item.sector === 'C90') cell.classList.add('sector-c90-cell');
        else if (item.sector === 'C90_ORANGE') cell.classList.add('sector-c90-orange-cell');
        else if (item.sector === 'C180') cell.classList.add('sector-c180-cell');
        else if (item.sector === 'C270_ORANGE') cell.classList.add('sector-c270-orange-cell');

        if (item.isDuplicate) cell.classList.add('duplicate-cell');

        // Highlight row max
        if (rowMaxValues[vIdx].layoutIndexes.includes(customLayout.indexOf(item))) {
          cell.classList.add('imax-value');
        }

        // Highlight global max
        if (vIdx === globalMaxRow && (customLayout.indexOf(item) === globalMaxLayoutIndex || Math.abs(I - maxValue) <= 0.001)) {
          cell.classList.add('global-imax');
        }

        // Apply heatmap color overlay
        if (heatmapEnabled && Number.isFinite(I)) {
          const normalized = (I - minValue) / (maxValue - minValue || 1);
          const color = getHeatmapColorForScheme(normalized * intensityPct, colorScheme);
          const luminance = getColorLuminance(color);

          cell.style.backgroundColor = color;
          cell.style.color = luminance > 0.5 ? '#000' : '#fff';
        }

        cell.title = `C=${item.angle}°, γ=${Math.round(gamma)}°, I=${Number.isFinite(I) ? Math.round(I) : '-'} cd`;
      }

      row.appendChild(cell);
    });

    table.appendChild(row);
  });

  // Update statistics
  const statsDiv = document.getElementById('candela-table-stats');
  if (statsDiv) {
    statsDiv.innerHTML = `
      <strong>Statistics:</strong>
      Min: ${minValue.toFixed(1)} cd &nbsp;|&nbsp;
      Max: ${maxValue.toFixed(1)} cd &nbsp;|&nbsp;
      Avg: ${avgValue.toFixed(1)} cd &nbsp;|&nbsp;
      Grid: ${displayedColumnCount} × ${vAngles.length} &nbsp;|&nbsp;
      Heatmap: ${heatmapEnabled ? colorScheme : 'OFF'}
    `;
  }

  console.log(`Candela table rendered: ${displayedColumnCount}×${vAngles.length}, max=${maxValue.toFixed(1)} cd`);
}

// Create custom layout array (mirroring main app structure)
function createCustomLayoutArray() {
  const layout = [];
  const processedAngles = new Set();
  const step = 22.5;
  const findHorizontalAngleIndex = (targetAngle) => (
    state.horizontalAngles.findIndex(angle => Math.abs(angle - targetAngle) < 0.1)
  );
  const addAngle = (angle, sector, forceDuplicate = false) => {
    const index = findHorizontalAngleIndex(angle);
    layout.push({
      angle,
      originalIndex: index,
      sector,
      isDuplicate: forceDuplicate || processedAngles.has(angle)
    });
    processedAngles.add(angle);
  };

  // Blue sector: C270→C0→C90
  for (let angle = 270; angle < 360; angle += step) addAngle(angle, 'C270');
  for (let angle = 0; angle < 90; angle += step) addAngle(angle, 'C0');
  addAngle(90, 'C90');

  // Divider
  layout.push({ angle: null, originalIndex: -1, sector: 'divider', isDuplicate: false, isDivider: true });

  // Orange sector: C90→C180→C270
  addAngle(90, 'C90_ORANGE', true);
  for (let angle = 90 + step; angle < 180; angle += step) addAngle(angle, 'C90_ORANGE');
  for (let angle = 180; angle < 270; angle += step) addAngle(angle, 'C180');
  addAngle(270, 'C270_ORANGE', true);

  return layout;
}
