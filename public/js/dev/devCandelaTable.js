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

  const hAngles = state.horizontalAngles;
  const vAngles = state.verticalAngles;
  const heatmapEnabled = document.getElementById('heatmap-enabled')?.checked;
  const colorScheme = document.getElementById('heatmap-scheme')?.value || 'thermal';
  const intensityInput = document.getElementById('heatmap-intensity');
  const intensityPct = intensityInput ? parseInt(intensityInput.value, 10) / 100 : 1;

  // Create custom layout array (mirroring main app)
  const customLayout = createCustomLayoutArray();

  // Find global min/max for heatmap scaling
  let minValue = Infinity;
  let maxValue = 0;
  let sumValue = 0;
  let countValue = 0;
  let globalMaxRow = -1;
  let globalMaxCol = -1;

  // First pass: find global max and stats
  const rowMaxValues = [];
  for (let v = 0; v < vAngles.length; v++) {
    let rowMax = 0;
    const rowMaxCols = [];

    for (let h = 0; h < hAngles.length; h++) {
      const I = state.candelaValues[h][v];
      if (I > maxValue) {
        maxValue = I;
        globalMaxRow = v;
        globalMaxCol = h;
      }
      if (I < minValue) minValue = I;
      if (I > rowMax) rowMax = I;
      sumValue += I;
      countValue++;
    }

    // Find all columns with row max
    for (let h = 0; h < hAngles.length; h++) {
      if (Math.abs(state.candelaValues[h][v] - rowMax) < 0.001) {
        rowMaxCols.push(h);
      }
    }

    rowMaxValues.push({ value: rowMax, cols: rowMaxCols });
  }

  const avgValue = sumValue / countValue;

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
        const h = item.originalIndex;
        const I = state.candelaValues[h][vIdx];
        cell.textContent = Math.round(I);

        // Add sector cell classes
        if (item.sector === 'C270') cell.classList.add('sector-c270-cell');
        else if (item.sector === 'C0') cell.classList.add('sector-c0-cell');
        else if (item.sector === 'C90') cell.classList.add('sector-c90-cell');
        else if (item.sector === 'C90_ORANGE') cell.classList.add('sector-c90-orange-cell');
        else if (item.sector === 'C180') cell.classList.add('sector-c180-cell');
        else if (item.sector === 'C270_ORANGE') cell.classList.add('sector-c270-orange-cell');

        if (item.isDuplicate) cell.classList.add('duplicate-cell');

        // Highlight row max
        if (rowMaxValues[vIdx].cols.includes(h)) {
          cell.classList.add('imax-value');
        }

        // Highlight global max
        if (vIdx === globalMaxRow && h === globalMaxCol) {
          cell.classList.add('global-imax');
        }

        // Apply heatmap color overlay
        if (heatmapEnabled) {
          const normalized = (I - minValue) / (maxValue - minValue || 1);
          const color = getHeatmapColorForScheme(normalized * intensityPct, colorScheme);
          const luminance = getColorLuminance(color);

          cell.style.backgroundColor = color;
          cell.style.color = luminance > 0.5 ? '#000' : '#fff';
        }

        cell.title = `C=${Math.round(item.angle)}°, γ=${Math.round(gamma)}°, I=${Math.round(I)} cd`;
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
      Grid: ${hAngles.length} × ${vAngles.length} &nbsp;|&nbsp;
      Heatmap: ${heatmapEnabled ? colorScheme : 'OFF'}
    `;
  }

  console.log(`Candela table rendered: ${hAngles.length}×${vAngles.length}, max=${maxValue.toFixed(1)} cd`);
}

// Create custom layout array (mirroring main app structure)
function createCustomLayoutArray() {
  const layout = [];
  const processedAngles = new Set();

  // Blue sector: C270→C0→C90
  for (let angle = 270; angle < 360; angle += 15) {
    const index = state.horizontalAngles.indexOf(angle);
    if (index !== -1) {
      layout.push({ angle, originalIndex: index, sector: 'C270', isDuplicate: false });
      processedAngles.add(angle);
    }
  }

  const c0Index = state.horizontalAngles.indexOf(0);
  if (c0Index !== -1) {
    layout.push({ angle: 0, originalIndex: c0Index, sector: 'C0', isDuplicate: processedAngles.has(0) });
    processedAngles.add(0);
  }

  for (let angle = 15; angle <= 75; angle += 15) {
    const index = state.horizontalAngles.indexOf(angle);
    if (index !== -1) {
      layout.push({ angle, originalIndex: index, sector: 'C0', isDuplicate: processedAngles.has(angle) });
      processedAngles.add(angle);
    }
  }

  const c90Index = state.horizontalAngles.indexOf(90);
  if (c90Index !== -1) {
    layout.push({ angle: 90, originalIndex: c90Index, sector: 'C90', isDuplicate: processedAngles.has(90) });
    processedAngles.add(90);
  }

  // Divider
  layout.push({ angle: null, originalIndex: -1, sector: 'divider', isDuplicate: false, isDivider: true });

  // Orange sector: C90→C180→C270
  if (c90Index !== -1) {
    layout.push({ angle: 90, originalIndex: c90Index, sector: 'C90_ORANGE', isDuplicate: true });
  }

  for (let angle = 105; angle <= 165; angle += 15) {
    const index = state.horizontalAngles.indexOf(angle);
    if (index !== -1) {
      layout.push({ angle, originalIndex: index, sector: 'C90_ORANGE', isDuplicate: processedAngles.has(angle) });
      processedAngles.add(angle);
    }
  }

  const c180Index = state.horizontalAngles.indexOf(180);
  if (c180Index !== -1) {
    layout.push({ angle: 180, originalIndex: c180Index, sector: 'C180', isDuplicate: processedAngles.has(180) });
    processedAngles.add(180);
  }

  for (let angle = 195; angle <= 255; angle += 15) {
    const index = state.horizontalAngles.indexOf(angle);
    if (index !== -1) {
      layout.push({ angle, originalIndex: index, sector: 'C180', isDuplicate: processedAngles.has(angle) });
      processedAngles.add(angle);
    }
  }

  const c270Index = state.horizontalAngles.indexOf(270);
  if (c270Index !== -1) {
    layout.push({ angle: 270, originalIndex: c270Index, sector: 'C270_ORANGE', isDuplicate: true });
  }

  return layout;
}
