// dev.js - Development Lab Main Script
import { state } from './modules/globals.js';
import { parseIESFile } from './modules/iesParser.js';
import { CandelaGrid, TiltedCandelaGrid, reaimCandela } from './modules/tiltCalculations.js';
import { ensureStandardHorizontalGrid } from './modules/dataDisplay.js';
import { devState } from './dev/devState.js';
import { initTabs as initTabsModule, initDarkMode as initDarkModeModule } from './dev/devLayout.js';
import { initFileLoader as initFileLoaderModule } from './dev/devFileLoader.js';
import { initIsoCandelaControls as initIsoCandelaControlsModule } from './dev/devIsoCandela.js';
import { initIsoIlluminanceControls as initIsoIlluminanceControlsModule } from './dev/devIsoIlluminance.js';
import { initCandelaTableControls as initCandelaTableControlsModule } from './dev/devCandelaTable.js';
import { initDataExplorer as initDataExplorerModule } from './dev/devDataExplorer.js';
import { initPlayground as initPlaygroundModule } from './dev/devPlayground.js';
import { init3DVisualizer as init3DVisualizerModule } from './dev/dev3D.js';
import { initLCSCalculator as initLCSCalculatorModule } from './dev/devLcs.js';

// Initialize Dev Lab
document.addEventListener('DOMContentLoaded', () => {
  console.log('Development Lab initialized');
  initTabsModule();
  initDarkModeModule();
  initFileLoaderModule();
  initIsoCandelaControlsModule();
  initIsoIlluminanceControlsModule();
  initCandelaTableControlsModule();
  init3DVisualizerModule();
  initLCSCalculatorModule();
  initDataExplorerModule();
  initPlaygroundModule();

  // Back to main button
  document.getElementById('back-to-main')?.addEventListener('click', () => {
    window.location.href = '/';
  });
});

// Export for console debugging
window.devLab = {
  state: devState,
  globalState: state,
  CandelaGrid,
  TiltedCandelaGrid,
  reaimCandela
};

// Dark Mode
function initDarkMode() {
  const darkModeToggle = document.getElementById('toggle-dark');
  const isDark = localStorage.getItem('darkMode') === 'enabled';
  
  if (isDark) {
    document.body.classList.add('dark-mode');
    darkModeToggle.textContent = 'Light Mode';
  }
  
  darkModeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isNowDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isNowDark ? 'enabled' : 'disabled');
    darkModeToggle.textContent = isNowDark ? 'Light Mode' : 'Dark Mode';
  });
}

// File Loader - Enhanced with proper API integration
function initFileLoader() {
  const fileInput = document.getElementById('dev-file-input');
  const fileSelect = document.getElementById('dev-files-select');
  const clearBtn = document.getElementById('dev-clear-file');
  const statusDiv = document.getElementById('dev-file-status');
  
  // Load stored files from API
  loadStoredFilesList();
  
  // File input handler - supports IES and LDT
  document.querySelector('label[for="dev-file-input"]')?.addEventListener('click', () => {
    fileInput.click();
  });
  
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        const extension = file.name.split('.').pop().toLowerCase();
        const firstLine = text.split(/\r?\n/)[0] || '';
        
        // Detect file type
        if (extension === 'ldt' || (!firstLine.match(/IES|IESNA|LM-63/i) && extension !== 'ies')) {
          console.log('Detected LDT file');
          import('./modules/ldtParser.js').then(module => {
            module.parseLDTFile(text);
            initializeGrids();
            devState.loadedFile = file.name;
            updateFileStatus(`✓ Loaded LDT: ${file.name}`, 'success');
            updateDataExplorer();
          });
        } else {
          console.log('Detected IES file');
          parseIESFile(text);
          ensureStandardHorizontalGrid(); // Normalize to 22.5° grid if needed
          initializeGrids();
          devState.loadedFile = file.name;
          updateFileStatus(`✓ Loaded IES: ${file.name}`, 'success');
          updateDataExplorer();
          renderCandelaTable(); // Auto-render candela table
        }
      } catch (error) {
        console.error('Parse error:', error);
        updateFileStatus(`✗ Error: ${error.message}`, 'error');
      }
    };
    reader.readAsText(file);
  });
  
  // Select stored file - proper markdown parsing
  fileSelect.addEventListener('change', async (e) => {
    const filename = e.target.value;
    if (!filename) return;
    
    try {
      const response = await fetch(`/api/file/${filename}`);
      const data = await response.json();
      const content = data.content;
      
      // Extract JSON from markdown
      const jsonMatch = content.match(/```json([\s\S]*?)```/);
      if (jsonMatch && jsonMatch[1]) {
        const savedData = JSON.parse(jsonMatch[1]);
        
        // Restore state
        state.luminaireData = savedData.luminaireData || {};
        state.keywords = savedData.keywords || {};
        state.verticalAngles = savedData.verticalAngles || [];
        state.horizontalAngles = savedData.horizontalAngles || [];
        state.candelaValues = savedData.candelaValues || [];
        state.tiltAngle = savedData.tiltAngle || 0;
        
        // Initialize grids
        ensureStandardHorizontalGrid(); // Normalize to 22.5° grid if needed
        initializeGrids();
        
        devState.loadedFile = filename;
        updateFileStatus(`✓ Loaded stored: ${filename}`, 'success');
        updateDataExplorer();
        renderCandelaTable(); // Auto-render candela table
      } else {
        throw new Error('Invalid file format');
      }
    } catch (error) {
      console.error('Load error:', error);
      updateFileStatus(`✗ Error loading file`, 'error');
    }
  });
  
  // Clear button
  clearBtn.addEventListener('click', () => {
    clearFileData();
  });
}

// Load list of stored files
async function loadStoredFilesList() {
  try {
    const response = await fetch('/api/files');
    const files = await response.json();
    const fileSelect = document.getElementById('dev-files-select');
    
    // Clear and repopulate
    fileSelect.innerHTML = '<option value="">Select Saved File</option>';
    
    files.filter(f => f.endsWith('.md')).forEach(file => {
      const option = document.createElement('option');
      option.value = file;
      option.textContent = file.replace('.md', '');
      fileSelect.appendChild(option);
    });
  } catch (error) {
    console.error('Error loading file list:', error);
  }
}

// Initialize candela grids
function initializeGrids() {
  if (state.horizontalAngles.length && state.verticalAngles.length && state.candelaValues.length) {
    devState.currentGrid = new CandelaGrid(
      state.horizontalAngles,
      state.verticalAngles,
      state.candelaValues
    );
    devState.tiltedGrid = devState.currentGrid;
    state.originalCandelaGrid = devState.currentGrid;
    state.tiltedCandelaGrid = devState.currentGrid;
  }
}

// Clear all file data
function clearFileData() {
  devState.currentGrid = null;
  devState.tiltedGrid = null;
  devState.loadedFile = null;
  
  state.luminaireData = {};
  state.keywords = {};
  state.verticalAngles = [];
  state.horizontalAngles = [];
  state.candelaValues = [];
  state.originalCandelaGrid = null;
  state.tiltedCandelaGrid = null;
  
  document.getElementById('dev-file-input').value = '';
  document.getElementById('dev-files-select').value = '';
  updateFileStatus('No file loaded', 'normal');
  document.getElementById('data-inspector').textContent = 'No data loaded';
  clearPlots();
}

function updateFileStatus(message, type = 'normal') {
  const statusDiv = document.getElementById('dev-file-status');
  if (!statusDiv) return;
  statusDiv.textContent = message;
  statusDiv.className = type === 'success' ? 'status-success' : 
                        type === 'error' ? 'status-error' : '';
}

// Iso-Candela Controls
function initIsoCandelaControls() {
  const generateBtn = document.getElementById('generate-iso-candela');
  const tiltInput = document.getElementById('iso-candela-tilt');
  const levelsSelect = document.getElementById('iso-candela-levels');
  
  generateBtn.addEventListener('click', () => {
    if (!devState.currentGrid) {
      alert('Please load an IES file first');
      return;
    }
    
    const tilt = parseFloat(tiltInput.value) || 0;
    const levels = parseInt(levelsSelect.value) || 9;
    
    generateIsoCandelaPlot(tilt, levels);
  });
}

function generateIsoCandelaPlot(tiltDeg, numLevels) {
  console.log(`Generating iso-candela plot: tilt=${tiltDeg}°, levels=${numLevels}`);
  
  // Apply tilt
  devState.tiltedGrid = reaimCandela(devState.currentGrid, { tiltDeg });
  
  // Find max intensity (only 0-90° for polar plot)
  let maxI = 0;
  for (let C = 0; C < 360; C += 2) {
    for (let G = 0; G <= 90; G += 2) {
      const I = devState.tiltedGrid.sampleBilinear(C, G);
      if (I > maxI) maxI = I;
    }
  }
  
  // Generate contour levels
  const percentages = [];
  for (let i = numLevels; i > 0; i--) {
    percentages.push((i / numLevels) * 100);
  }
  
  const canvas = document.getElementById('iso-candela-canvas');
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.4;
  
  // Clear canvas
  ctx.fillStyle = document.body.classList.contains('dark-mode') ? '#2a2a2a' : '#ffffff';
  ctx.fillRect(0, 0, width, height);
  
  // Draw polar grid
  drawPolarGrid(ctx, centerX, centerY, radius);
  
  // Draw contours from highest to lowest
  const colors = generateColorScale(numLevels);
  const legendData = [];
  
  percentages.forEach((pct, idx) => {
    const threshold = maxI * (pct / 100);
    ctx.strokeStyle = colors[idx];
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Draw improved contour
    drawContourLevel(ctx, devState.tiltedGrid, threshold, centerX, centerY, radius);
    
    legendData.push({
      color: colors[idx],
      label: `${pct.toFixed(0)}% (${threshold.toFixed(1)} cd)`
    });
  });
  
  // Draw center point
  ctx.fillStyle = document.body.classList.contains('dark-mode') ? '#fff' : '#000';
  ctx.beginPath();
  ctx.arc(centerX, centerY, 3, 0, 2 * Math.PI);
  ctx.fill();
  
  // Update legend
  updateLegend('iso-candela-legend', legendData);
  
  console.log(`Plot generated: max intensity = ${maxI.toFixed(1)} cd, levels=${numLevels}`);
}

function drawPolarGrid(ctx, cx, cy, radius) {
  const isDark = document.body.classList.contains('dark-mode');
  ctx.strokeStyle = isDark ? '#444' : '#ddd';
  ctx.lineWidth = 1;
  
  // Concentric circles (every 30° gamma angle)
  for (let angle = 30; angle <= 90; angle += 30) {
    const r = radius * (angle / 90);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.stroke();
    
    // Add gamma angle labels
    ctx.fillStyle = isDark ? '#aaa' : '#666';
    ctx.font = '10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${angle}°`, cx + r + 15, cy);
  }
  
  // Radial lines (every 45° C-plane)
  for (let deg = 0; deg < 360; deg += 45) {
    const rad = (deg - 90) * Math.PI / 180; // Rotate so C0 is up
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + radius * Math.cos(rad), cy + radius * Math.sin(rad));
    ctx.stroke();
  }
  
  // C-plane labels
  ctx.fillStyle = isDark ? '#eee' : '#333';
  ctx.font = 'bold 14px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('C0', cx, cy - radius - 15);
  ctx.fillText('C180', cx, cy + radius + 25);
  ctx.textAlign = 'left';
  ctx.fillText('C90', cx + radius + 10, cy + 5);
  ctx.textAlign = 'right';
  ctx.fillText('C270', cx - radius - 10, cy + 5);
  
  // Add additional C-plane labels
  ctx.font = '11px Arial';
  ctx.fillStyle = isDark ? '#aaa' : '#666';
  const labelRadius = radius + 30;
  
  // C45
  const rad45 = (45 - 90) * Math.PI / 180;
  ctx.textAlign = 'left';
  ctx.fillText('C45', cx + labelRadius * Math.cos(rad45) + 5, cy + labelRadius * Math.sin(rad45));
  
  // C135
  const rad135 = (135 - 90) * Math.PI / 180;
  ctx.textAlign = 'right';
  ctx.fillText('C135', cx + labelRadius * Math.cos(rad135) - 5, cy + labelRadius * Math.sin(rad135));
  
  // C225
  const rad225 = (225 - 90) * Math.PI / 180;
  ctx.textAlign = 'right';
  ctx.fillText('C225', cx + labelRadius * Math.cos(rad225) - 5, cy + labelRadius * Math.sin(rad225));
  
  // C315
  const rad315 = (315 - 90) * Math.PI / 180;
  ctx.textAlign = 'left';
  ctx.fillText('C315', cx + labelRadius * Math.cos(rad315) + 5, cy + labelRadius * Math.sin(rad315));
}

function drawContourLevel(ctx, grid, threshold, cx, cy, radius) {
  // Improved contour drawing using radial sweeps
  const step = 1; // degrees for smoother curves
  const points = [];
  
  // For each C-plane, find where it crosses the threshold
  for (let C = 0; C < 360; C += step) {
    // Sample gamma angles to find crossing points
    let lastI = grid.sampleBilinear(C, 0);
    let crossingG = null;
    
    for (let G = 0; G <= 90; G += 0.5) {
      const I = grid.sampleBilinear(C, G);
      
      // Check if we crossed the threshold
      if ((lastI < threshold && I >= threshold) || (lastI > threshold && I <= threshold)) {
        // Linear interpolation to find exact crossing point
        const t = (threshold - lastI) / (I - lastI);
        crossingG = G - 0.5 + t * 0.5;
        break;
      }
      lastI = I;
    }
    
    if (crossingG !== null) {
      // Convert to canvas coordinates (polar projection)
      const r = radius * (crossingG / 90);
      const rad = (C - 90) * Math.PI / 180; // Rotate so C0 is up
      const x = cx + r * Math.cos(rad);
      const y = cy + r * Math.sin(rad);
      points.push({ x, y, C, G: crossingG });
    }
  }
  
  // Draw smooth contour line
  if (points.length > 2) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    
    // Close the contour if it wraps around
    if (points.length > 10) {
      ctx.closePath();
    }
    
    ctx.stroke();
  }
}

// Candela Table Controls
function initCandelaTableControls() {
  const updateBtn = document.getElementById('update-candela-table');
  const heatmapEnabled = document.getElementById('heatmap-enabled');
  const heatmapScheme = document.getElementById('heatmap-scheme');
  const heatmapIntensity = document.getElementById('heatmap-intensity');
  const intensityValue = document.getElementById('heatmap-intensity-value');
  const tiltInput = document.getElementById('candela-tilt');
  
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

function renderCandelaTable() {
  const table = document.getElementById('dev-candela-table');
  const grid = devState.tiltedGrid || devState.currentGrid;
  
  if (!grid || !state.horizontalAngles.length || !state.verticalAngles.length) {
    table.innerHTML = '<tr><td style="padding:20px;">No data available</td></tr>';
    return;
  }
  
  const hAngles = state.horizontalAngles;
  const vAngles = state.verticalAngles;
  const heatmapEnabled = document.getElementById('heatmap-enabled').checked;
  const colorScheme = document.getElementById('heatmap-scheme').value;
  const intensityPct = parseInt(document.getElementById('heatmap-intensity').value) / 100;
  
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
    let rowMaxCols = [];
    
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
  statsDiv.innerHTML = `
    <strong>Statistics:</strong>
    Min: ${minValue.toFixed(1)} cd &nbsp;|&nbsp;
    Max: ${maxValue.toFixed(1)} cd &nbsp;|&nbsp;
    Avg: ${avgValue.toFixed(1)} cd &nbsp;|&nbsp;
    Grid: ${hAngles.length} × ${vAngles.length} &nbsp;|&nbsp;
    Heatmap: ${heatmapEnabled ? colorScheme : 'OFF'}
  `;
  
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

// Heatmap color schemes
function getHeatmapColorForScheme(value, scheme) {
  switch (scheme) {
    case 'thermal':
      return getThermalColor(value);
    case 'viridis':
      return getViridisColor(value);
    case 'grayscale':
      const gray = Math.floor(value * 255);
      return `rgb(${gray}, ${gray}, ${gray})`;
    case 'spectral':
      return getSpectralColor(value);
    default:
      return getThermalColor(value);
  }
}

function getThermalColor(value) {
  // Blue -> Cyan -> Green -> Yellow -> Red
  if (value < 0.25) {
    const t = value / 0.25;
    return `rgb(0, ${Math.floor(t*255)}, 255)`;
  } else if (value < 0.5) {
    const t = (value - 0.25) / 0.25;
    return `rgb(0, 255, ${Math.floor((1-t)*255)})`;
  } else if (value < 0.75) {
    const t = (value - 0.5) / 0.25;
    return `rgb(${Math.floor(t*255)}, 255, 0)`;
  } else {
    const t = (value - 0.75) / 0.25;
    return `rgb(255, ${Math.floor((1-t)*255)}, 0)`;
  }
}

function getViridisColor(value) {
  // Simplified viridis-like palette
  const colors = [
    [68, 1, 84],      // Dark purple
    [59, 82, 139],    // Blue
    [33, 145, 140],   // Teal
    [94, 201, 98],    // Green
    [253, 231, 37]    // Yellow
  ];
  
  const idx = value * (colors.length - 1);
  const lower = Math.floor(idx);
  const upper = Math.ceil(idx);
  const t = idx - lower;
  
  if (lower === upper) {
    const [r, g, b] = colors[lower];
    return `rgb(${r}, ${g}, ${b})`;
  }
  
  const [r1, g1, b1] = colors[lower];
  const [r2, g2, b2] = colors[upper];
  const r = Math.floor(r1 + (r2 - r1) * t);
  const g = Math.floor(g1 + (g2 - g1) * t);
  const b = Math.floor(b1 + (b2 - b1) * t);
  
  return `rgb(${r}, ${g}, ${b})`;
}

function getSpectralColor(value) {
  // Spectral: Red -> Orange -> Yellow -> Green -> Blue -> Purple
  const hue = (1 - value) * 270; // 270 degrees (red to blue)
  return `hsl(${hue}, 100%, 50%)`;
}

function getColorLuminance(rgbString) {
  // Extract RGB values
  const match = rgbString.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (!match) return 0.5;
  
  const r = parseInt(match[1]) / 255;
  const g = parseInt(match[2]) / 255;
  const b = parseInt(match[3]) / 255;
  
  // Calculate relative luminance
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// Iso-Illuminance Controls
function initIsoIlluminanceControls() {
  const generateBtn = document.getElementById('generate-iso-illuminance');
  const heightInput = document.getElementById('iso-illum-height');
  const gridInput = document.getElementById('iso-illum-grid');
  const resSelect = document.getElementById('iso-illum-resolution');
  
  generateBtn.addEventListener('click', () => {
    if (!devState.tiltedGrid && !devState.currentGrid) {
      alert('Please load an IES file and generate iso-candela plot first');
      return;
    }
    
    const height = parseFloat(heightInput.value) || 8;
    const gridSize = parseFloat(gridInput.value) || 20;
    const resolution = parseFloat(resSelect.value) || 0.25;
    
    generateIsoIlluminancePlot(height, gridSize, resolution);
  });
}

function generateIsoIlluminancePlot(mountingHeight, gridSize, resolution) {
  console.log(`Generating iso-illuminance: h=${mountingHeight}m, grid=${gridSize}m, res=${resolution}m`);
  
  const grid = devState.tiltedGrid || devState.currentGrid;
  const canvas = document.getElementById('iso-illuminance-canvas');
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  
  // Clear
  ctx.fillStyle = document.body.classList.contains('dark-mode') ? '#2a2a2a' : '#ffffff';
  ctx.fillRect(0, 0, width, height);
  
  // Calculate illuminance grid
  const illuminanceData = [];
  let maxE = 0;
  
  for (let x = -gridSize; x <= gridSize; x += resolution) {
    for (let y = -gridSize; y <= gridSize; y += resolution) {
      const r = Math.sqrt(x*x + y*y + mountingHeight*mountingHeight);
      const gamma = Math.acos(mountingHeight / r) * (180 / Math.PI);
      let C = Math.atan2(y, x) * (180 / Math.PI);
      if (C < 0) C += 360;
      
      const I = grid.sampleBilinear(C, gamma);
      const cos_gamma = Math.cos(gamma * Math.PI / 180);
      const E = (I * Math.pow(cos_gamma, 3)) / Math.pow(mountingHeight, 2);
      
      illuminanceData.push({ x, y, E });
      if (E > maxE) maxE = E;
    }
  }
  
  // Draw heatmap
  const scale = Math.min(width, height) / (2 * gridSize);
  const offsetX = width / 2;
  const offsetY = height / 2;
  
  illuminanceData.forEach(pt => {
    const px = offsetX + pt.x * scale;
    const py = offsetY - pt.y * scale; // Flip Y
    const intensity = pt.E / maxE;
    ctx.fillStyle = getHeatmapColor(intensity);
    ctx.fillRect(px, py, scale * resolution, scale * resolution);
  });
  
  // Draw axes
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, offsetY);
  ctx.lineTo(width, offsetY);
  ctx.moveTo(offsetX, 0);
  ctx.lineTo(offsetX, height);
  ctx.stroke();
  
  console.log(`Plot generated: max illuminance = ${maxE.toFixed(1)} lx`);
  
  // Update legend
  updateLegend('iso-illuminance-legend', [
    { color: '#ff0000', label: `100% (${maxE.toFixed(1)} lx)` },
    { color: '#ff8800', label: `75% (${(maxE*0.75).toFixed(1)} lx)` },
    { color: '#ffff00', label: `50% (${(maxE*0.5).toFixed(1)} lx)` },
    { color: '#00ff00', label: `25% (${(maxE*0.25).toFixed(1)} lx)` },
    { color: '#0000ff', label: `0% (0 lx)` }
  ]);
}

// 3D Visualizer State
const scene3D = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  mesh: null,
  axes: null,
  animationId: null
};

// Initialize 3D Visualizer
function init3DVisualizer() {
  const generateBtn = document.getElementById('generate-3d');
  const resetBtn = document.getElementById('reset-3d-camera');
  const scaleSlider = document.getElementById('3d-scale');
  const scaleValue = document.getElementById('3d-scale-value');
  const wireframeCheck = document.getElementById('3d-wireframe');
  const axesCheck = document.getElementById('3d-show-axes');
  
  scaleSlider.addEventListener('input', () => {
    scaleValue.textContent = `${parseFloat(scaleSlider.value).toFixed(1)}x`;
  });
  
  generateBtn.addEventListener('click', () => {
    if (!devState.currentGrid) {
      alert('Please load an IES file first');
      return;
    }
    
    const tilt = parseFloat(document.getElementById('3d-tilt').value) || 0;
    const scale = parseFloat(scaleSlider.value);
    const colorScheme = document.getElementById('3d-color-scheme').value;
    const wireframe = wireframeCheck.checked;
    const showAxes = axesCheck.checked;
    
    generate3DPhotometricSolid(tilt, scale, colorScheme, wireframe, showAxes);
  });
  
  resetBtn.addEventListener('click', () => {
    if (scene3D.camera && scene3D.controls) {
      scene3D.camera.position.set(300, 300, 300);
      scene3D.camera.lookAt(0, 0, 0);
      scene3D.controls.reset();
    }
  });
  
  // Export STL button
  const exportSTLBtn = document.getElementById('export-stl');
  exportSTLBtn.addEventListener('click', () => {
    if (!scene3D.mesh) {
      alert('Please generate 3D view first');
      return;
    }
    exportSTL();
  });
  
  // Auto-update on control changes
  [wireframeCheck, axesCheck, document.getElementById('3d-color-scheme')].forEach(control => {
    control.addEventListener('change', () => {
      if (scene3D.mesh) {
        const colorScheme = document.getElementById('3d-color-scheme').value;
        const wireframe = wireframeCheck.checked;
        const showAxes = axesCheck.checked;
        update3DAppearance(colorScheme, wireframe, showAxes);
      }
    });
  });
}

function generate3DPhotometricSolid(tiltDeg, scaleFactor, colorScheme, wireframe, showAxes) {
  console.log(`Generating 3D photometric solid: tilt=${tiltDeg}°, scale=${scaleFactor}`);
  
  // Apply tilt
  devState.tiltedGrid = reaimCandela(devState.currentGrid, { tiltDeg });
  
  const container = document.getElementById('grid-3d-container');
  const width = container.clientWidth;
  const height = container.clientHeight;
  
  // Initialize Three.js scene
  if (!scene3D.scene) {
    setupThreeJsScene(container, width, height);
  }
  
  // Clear existing mesh
  if (scene3D.mesh) {
    scene3D.scene.remove(scene3D.mesh);
    scene3D.mesh.geometry.dispose();
    scene3D.mesh.material.dispose();
  }
  
  // Generate photometric solid geometry
  const geometry = createPhotometricGeometry(devState.tiltedGrid, scaleFactor);
  
  // Apply vertex colors
  applyVertexColors(geometry, colorScheme);
  
  // Create material
  const material = new THREE.MeshPhongMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    wireframe: wireframe,
    shininess: 30,
    flatShading: false
  });
  
  // Create mesh
  scene3D.mesh = new THREE.Mesh(geometry, material);
  scene3D.scene.add(scene3D.mesh);
  
  // Update axes visibility
  if (scene3D.axes) {
    scene3D.axes.visible = showAxes;
  }
  
  // Update info display
  updateInfo3D(devState.tiltedGrid, scaleFactor);
  
  console.log('3D photometric solid generated');
}

function setupThreeJsScene(container, width, height) {
  // Scene
  scene3D.scene = new THREE.Scene();
  scene3D.scene.background = new THREE.Color(0x1a1a1a);
  
  // Camera
  scene3D.camera = new THREE.PerspectiveCamera(60, width / height, 1, 5000);
  scene3D.camera.position.set(300, 300, 300);
  scene3D.camera.lookAt(0, 0, 0);
  
  // Renderer
  const canvas = document.getElementById('3d-canvas');
  scene3D.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  scene3D.renderer.setSize(width, height);
  scene3D.renderer.setPixelRatio(window.devicePixelRatio);
  
  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene3D.scene.add(ambientLight);
  
  const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.5);
  directionalLight1.position.set(1, 1, 1);
  scene3D.scene.add(directionalLight1);
  
  const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
  directionalLight2.position.set(-1, -1, -1);
  scene3D.scene.add(directionalLight2);
  
  // Orbit controls
  scene3D.controls = new THREE.OrbitControls(scene3D.camera, scene3D.renderer.domElement);
  scene3D.controls.enableDamping = true;
  scene3D.controls.dampingFactor = 0.05;
  scene3D.controls.screenSpacePanning = false;
  scene3D.controls.minDistance = 50;
  scene3D.controls.maxDistance = 1000;
  
  // Axes helper
  scene3D.axes = new THREE.AxesHelper(200);
  scene3D.scene.add(scene3D.axes);
  
  // Grid helper (horizontal plane)
  const gridHelper = new THREE.GridHelper(400, 20, 0x444444, 0x222222);
  scene3D.scene.add(gridHelper);
  
  // Animation loop
  function animate() {
    scene3D.animationId = requestAnimationFrame(animate);
    scene3D.controls.update();
    scene3D.renderer.render(scene3D.scene, scene3D.camera);
  }
  animate();
  
  // Handle window resize
  window.addEventListener('resize', () => {
    const newWidth = container.clientWidth;
    const newHeight = container.clientHeight;
    scene3D.camera.aspect = newWidth / newHeight;
    scene3D.camera.updateProjectionMatrix();
    scene3D.renderer.setSize(newWidth, newHeight);
  });
}

function createPhotometricGeometry(grid, scaleFactor) {
  // Create spherical geometry based on candela distribution
  const phiSegments = 72; // C-planes (every 5°)
  const thetaSegments = 36; // Gamma angles (every 5°)
  
  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const indices = [];
  const colors = [];
  
  let maxI = 0;
  
  // Find max intensity for scaling
  for (let C = 0; C < 360; C += 5) {
    for (let G = 0; G <= 180; G += 5) {
      const I = grid.sampleBilinear(C, G);
      if (I > maxI) maxI = I;
    }
  }
  
  // Generate vertices
  for (let thetaIdx = 0; thetaIdx <= thetaSegments; thetaIdx++) {
    const gamma = (thetaIdx / thetaSegments) * 180; // 0 to 180 degrees
    
    for (let phiIdx = 0; phiIdx <= phiSegments; phiIdx++) {
      const C = (phiIdx / phiSegments) * 360; // 0 to 360 degrees
      
      // Sample intensity
      const I = grid.sampleBilinear(C, gamma);
      
      // Convert to spherical coordinates with intensity as radius
      const r = (I / maxI) * 100 * scaleFactor; // Scale to visible size
      
      // Convert gamma and C to Three.js spherical coords
      // Three.js: theta (polar angle from +Y), phi (azimuthal angle)
      const theta = gamma * Math.PI / 180; // 0 to PI
      const phi = C * Math.PI / 180; // 0 to 2*PI
      
      // Spherical to Cartesian (IES convention: gamma=0 is down/nadir)
      const x = r * Math.sin(theta) * Math.cos(phi);
      const z = r * Math.sin(theta) * Math.sin(phi);
      const y = -r * Math.cos(theta); // Negative because gamma=0 is nadir
      
      positions.push(x, y, z);
      
      // Store intensity for coloring (will be applied later)
      colors.push(I / maxI); // Normalized intensity
    }
  }
  
  // Generate faces (triangles)
  for (let thetaIdx = 0; thetaIdx < thetaSegments; thetaIdx++) {
    for (let phiIdx = 0; phiIdx < phiSegments; phiIdx++) {
      const a = thetaIdx * (phiSegments + 1) + phiIdx;
      const b = a + phiSegments + 1;
      const c = a + 1;
      const d = b + 1;
      
      // Two triangles per quad
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }
  
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  
  // Store normalized intensities for coloring
  geometry.userData.intensities = colors;
  geometry.userData.maxIntensity = maxI;
  
  return geometry;
}

function applyVertexColors(geometry, colorScheme) {
  const intensities = geometry.userData.intensities;
  const colors = [];
  
  intensities.forEach(normalized => {
    const color = getHeatmapColorForScheme(normalized, colorScheme);
    const rgb = parseRGBString(color);
    colors.push(rgb.r / 255, rgb.g / 255, rgb.b / 255);
  });
  
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
}

function parseRGBString(rgbString) {
  const match = rgbString.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (match) {
    return { r: parseInt(match[1]), g: parseInt(match[2]), b: parseInt(match[3]) };
  }
  return { r: 255, g: 255, b: 255 };
}

function update3DAppearance(colorScheme, wireframe, showAxes) {
  if (!scene3D.mesh) return;
  
  // Update colors
  applyVertexColors(scene3D.mesh.geometry, colorScheme);
  scene3D.mesh.geometry.attributes.color.needsUpdate = true;
  
  // Update wireframe
  scene3D.mesh.material.wireframe = wireframe;
  
  // Update axes
  if (scene3D.axes) {
    scene3D.axes.visible = showAxes;
  }
}

function updateInfo3D(grid, scaleFactor) {
  let maxI = 0;
  let maxC = 0, maxG = 0;
  
  for (let C = 0; C < 360; C += 2) {
    for (let G = 0; G <= 180; G += 2) {
      const I = grid.sampleBilinear(C, G);
      if (I > maxI) {
        maxI = I;
        maxC = C;
        maxG = G;
      }
    }
  }
  
  const infoDiv = document.getElementById('3d-info');
  infoDiv.innerHTML = `
    <strong>3D Photometric Solid</strong><br>
    Max Intensity: ${maxI.toFixed(1)} cd<br>
    At C=${Math.round(maxC)}°, γ=${Math.round(maxG)}°<br>
    Scale Factor: ${scaleFactor}x<br>
    <span style="opacity:0.7; font-size:10px;">Drag to rotate • Scroll to zoom</span>
  `;
}

// Export STL for 3D Printing
function exportSTL() {
  if (!scene3D.mesh) {
    alert('No 3D model to export');
    return;
  }
  
  console.log('Exporting STL...');
  
  const geometry = scene3D.mesh.geometry;
  const positions = geometry.attributes.position.array;
  const indices = geometry.index ? geometry.index.array : null;
  
  // Calculate number of triangles
  const triangleCount = indices ? indices.length / 3 : positions.length / 9;
  
  // Generate STL binary data
  const stlData = generateBinarySTL(positions, indices, triangleCount);
  
  // Create download
  const filename = devState.loadedFile || 'photometric-solid';
  const cleanName = filename.replace('.ies', '').replace('.md', '');
  const tilt = parseFloat(document.getElementById('3d-tilt').value) || 0;
  const scale = parseFloat(document.getElementById('3d-scale').value) || 5;
  
  const blob = new Blob([stlData], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${cleanName}_Photometric_Tilt${tilt}_Scale${scale}x.stl`;
  a.click();
  URL.revokeObjectURL(url);
  
  console.log(`STL exported: ${triangleCount} triangles, ${(stlData.byteLength / 1024).toFixed(1)} KB`);
  
  // Show success message
  const infoDiv = document.getElementById('3d-info');
  const originalHTML = infoDiv.innerHTML;
  infoDiv.innerHTML = `
    <strong style="color:#28a745;">✓ STL Exported!</strong><br>
    Triangles: ${triangleCount.toLocaleString()}<br>
    File Size: ${(stlData.byteLength / 1024).toFixed(1)} KB<br>
    <span style="opacity:0.7; font-size:10px;">Ready for 3D printing!</span>
  `;
  
  setTimeout(() => {
    infoDiv.innerHTML = originalHTML;
  }, 3000);
}

function generateBinarySTL(positions, indices, triangleCount) {
  // Binary STL format:
  // 80 byte header
  // 4 byte uint32 triangle count
  // For each triangle: 50 bytes
  //   - 12 bytes: normal (3x float32)
  //   - 36 bytes: vertices (9x float32)
  //   - 2 bytes: attribute (uint16, usually 0)
  
  const bufferSize = 84 + (triangleCount * 50);
  const buffer = new ArrayBuffer(bufferSize);
  const view = new DataView(buffer);
  
  // Write header (80 bytes)
  const header = 'Photometric Solid - Generated by ai Lighting IES Tool';
  const encoder = new TextEncoder();
  const headerBytes = encoder.encode(header);
  for (let i = 0; i < Math.min(80, headerBytes.length); i++) {
    view.setUint8(i, headerBytes[i]);
  }
  
  // Write triangle count (4 bytes at offset 80)
  view.setUint32(80, triangleCount, true); // true = little endian
  
  let offset = 84;
  
  // Write triangles
  if (indices) {
    // Indexed geometry
    for (let i = 0; i < indices.length; i += 3) {
      const i0 = indices[i] * 3;
      const i1 = indices[i + 1] * 3;
      const i2 = indices[i + 2] * 3;
      
      // Get vertices
      const v0 = [positions[i0], positions[i0 + 1], positions[i0 + 2]];
      const v1 = [positions[i1], positions[i1 + 1], positions[i1 + 2]];
      const v2 = [positions[i2], positions[i2 + 1], positions[i2 + 2]];
      
      // Calculate normal
      const normal = calculateTriangleNormal(v0, v1, v2);
      
      // Write normal (12 bytes)
      view.setFloat32(offset, normal[0], true); offset += 4;
      view.setFloat32(offset, normal[1], true); offset += 4;
      view.setFloat32(offset, normal[2], true); offset += 4;
      
      // Write vertex 0 (12 bytes)
      view.setFloat32(offset, v0[0], true); offset += 4;
      view.setFloat32(offset, v0[1], true); offset += 4;
      view.setFloat32(offset, v0[2], true); offset += 4;
      
      // Write vertex 1 (12 bytes)
      view.setFloat32(offset, v1[0], true); offset += 4;
      view.setFloat32(offset, v1[1], true); offset += 4;
      view.setFloat32(offset, v1[2], true); offset += 4;
      
      // Write vertex 2 (12 bytes)
      view.setFloat32(offset, v2[0], true); offset += 4;
      view.setFloat32(offset, v2[1], true); offset += 4;
      view.setFloat32(offset, v2[2], true); offset += 4;
      
      // Write attribute (2 bytes)
      view.setUint16(offset, 0, true); offset += 2;
    }
  } else {
    // Non-indexed geometry
    for (let i = 0; i < positions.length; i += 9) {
      const v0 = [positions[i], positions[i + 1], positions[i + 2]];
      const v1 = [positions[i + 3], positions[i + 4], positions[i + 5]];
      const v2 = [positions[i + 6], positions[i + 7], positions[i + 8]];
      
      const normal = calculateTriangleNormal(v0, v1, v2);
      
      // Write normal
      view.setFloat32(offset, normal[0], true); offset += 4;
      view.setFloat32(offset, normal[1], true); offset += 4;
      view.setFloat32(offset, normal[2], true); offset += 4;
      
      // Write vertices
      view.setFloat32(offset, v0[0], true); offset += 4;
      view.setFloat32(offset, v0[1], true); offset += 4;
      view.setFloat32(offset, v0[2], true); offset += 4;
      
      view.setFloat32(offset, v1[0], true); offset += 4;
      view.setFloat32(offset, v1[1], true); offset += 4;
      view.setFloat32(offset, v1[2], true); offset += 4;
      
      view.setFloat32(offset, v2[0], true); offset += 4;
      view.setFloat32(offset, v2[1], true); offset += 4;
      view.setFloat32(offset, v2[2], true); offset += 4;
      
      // Write attribute
      view.setUint16(offset, 0, true); offset += 2;
    }
  }
  
  return buffer;
}

function calculateTriangleNormal(v0, v1, v2) {
  // Calculate surface normal using cross product
  // Edge vectors
  const e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
  const e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
  
  // Cross product: e1 × e2
  const nx = e1[1] * e2[2] - e1[2] * e2[1];
  const ny = e1[2] * e2[0] - e1[0] * e2[2];
  const nz = e1[0] * e2[1] - e1[1] * e2[0];
  
  // Normalize
  const length = Math.sqrt(nx * nx + ny * ny + nz * nz);
  
  if (length === 0) {
    return [0, 0, 1]; // Degenerate triangle
  }
  
  return [nx / length, ny / length, nz / length];
}

// LCS Calculator
function initLCSCalculator() {
  const calculateBtn = document.getElementById('calculate-lcs');
  const exportBtn = document.getElementById('export-lcs');
  
  calculateBtn.addEventListener('click', () => {
    if (!devState.currentGrid) {
      alert('Please load an IES file first');
      return;
    }
    
    const tilt = parseFloat(document.getElementById('lcs-tilt').value) || 0;
    calculateLCSReport(tilt);
  });
  
  exportBtn.addEventListener('click', () => {
    exportLCSReport();
  });
}

function calculateLCSReport(tiltDeg) {
  console.log(`Calculating LCS report with tilt=${tiltDeg}°`);
  
  // Apply tilt
  const grid = tiltDeg === 0 ? devState.currentGrid : reaimCandela(devState.currentGrid, { tiltDeg });
  
  // Calculate zonal lumens for each of the 10 zones
  const zones = calculateZonalLumens(grid);
  
  // Calculate total luminaire lumens
  const totalLumens = Object.values(zones).reduce((sum, zone) => sum + zone.lumens, 0);
  const lampLumens = parseFloat(state.luminaireData['Luminous flux (Lumens)']) || totalLumens;
  
  // Calculate BUG ratings
  const bugRating = calculateBUGRating(zones, lampLumens);
  
  // Calculate IES road classification
  const roadClass = calculateRoadClassification(grid);
  
  // Display results
  displayLCSResults(zones, bugRating, roadClass, totalLumens, lampLumens);
  
  // Store for export
  devState.lcsReport = { zones, bugRating, roadClass, totalLumens, lampLumens, tiltDeg };
  
  document.getElementById('lcs-status').innerHTML = `
    <strong style="color:#28a745;">✓ LCS Report Generated</strong> | 
    Tilt: ${tiltDeg}° | 
    Total Lumens: ${totalLumens.toFixed(0)} lm | 
    BUG: B${bugRating.B}-U${bugRating.U}-G${bugRating.G}
  `;
}

function calculateZonalLumens(grid) {
  // Define 10 zones per TM-15
  const zoneDefinitions = {
    FL:  { vMin: 0,   vMax: 30,  hMin: 0,   hMax: 180,  desc: 'Forward Light Low' },
    FM:  { vMin: 30,  vMax: 60,  hMin: 0,   hMax: 180,  desc: 'Forward Light Mid' },
    FH:  { vMin: 60,  vMax: 80,  hMin: 0,   hMax: 180,  desc: 'Forward Light High' },
    FVH: { vMin: 80,  vMax: 90,  hMin: 0,   hMax: 180,  desc: 'Forward Light Very High' },
    BL:  { vMin: 0,   vMax: 30,  hMin: 180, hMax: 360,  desc: 'Back Light Low' },
    BM:  { vMin: 30,  vMax: 60,  hMin: 180, hMax: 360,  desc: 'Back Light Mid' },
    BH:  { vMin: 60,  vMax: 80,  hMin: 180, hMax: 360,  desc: 'Back Light High' },
    BVH: { vMin: 80,  vMax: 90,  hMin: 180, hMax: 360,  desc: 'Back Light Very High' },
    UL:  { vMin: 90,  vMax: 100, hMin: 0,   hMax: 360,  desc: 'Uplight Low' },
    UH:  { vMin: 100, vMax: 180, hMin: 0,   hMax: 360,  desc: 'Uplight High' }
  };
  
  const zones = {};
  
  // Calculate lumens for each zone using numerical integration
  for (const [zoneName, def] of Object.entries(zoneDefinitions)) {
    const lumens = integrateZone(grid, def.vMin, def.vMax, def.hMin, def.hMax);
    zones[zoneName] = {
      lumens,
      vRange: `${def.vMin}-${def.vMax}°`,
      hRange: `${def.hMin}-${def.hMax}°`,
      desc: def.desc
    };
  }
  
  return zones;
}

function integrateZone(grid, gammaMin, gammaMax, CMin, CMax) {
  // Numerical integration over solid angle
  // Flux = ∫∫ I(C,γ) × sin(γ) dC dγ
  
  const dGamma = 1; // 1 degree steps
  const dC = 2; // 2 degree steps
  let flux = 0;
  
  for (let gamma = gammaMin; gamma < gammaMax; gamma += dGamma) {
    const gammaMid = gamma + dGamma / 2;
    const sinGamma = Math.sin(gammaMid * Math.PI / 180);
    
    for (let C = CMin; C < CMax; C += dC) {
      const CMid = C + dC / 2;
      const I = grid.sampleBilinear(CMid, gammaMid);
      
      // Solid angle element: dΩ = sin(γ) dγ dC (in radians)
      const dOmega = sinGamma * (dGamma * Math.PI / 180) * (dC * Math.PI / 180);
      flux += I * dOmega;
    }
  }
  
  return flux;
}

function calculateBUGRating(zones, lampLumens) {
  // BUG Rating per IESNA TM-15-11 Addendum A
  // Each sub-zone has separate thresholds per Tables A-1, A-2, A-3
  
  // Table A-1: Backlight thresholds (separate for BH, BM, BL)
  const backThresholds = {
    BH: [110, 500, 1000, 2500, 5000],      // BH thresholds for B0-B4
    BM: [220, 1000, 2500, 5000, 8500],     // BM thresholds for B0-B4
    BL: [110, 500, 1000, 2500, 5000]       // BL thresholds for B0-B4
  };
  
  // Table A-2: Uplight thresholds (same for UH and UL)
  const uplightThresholds = [0, 10, 100, 500, 1000]; // U0-U4
  
  // Table A-3: Glare thresholds (FVH + BVH combined)
  const glareThresholds = [10, 100, 225, 500, 1000]; // G0-G4
  
  // Calculate Backlight Rating (worst of BH, BM, BL)
  let B_BH = 5, B_BM = 5, B_BL = 5;
  
  for (let i = 0; i < backThresholds.BH.length; i++) {
    if (zones.BH.lumens <= backThresholds.BH[i]) { B_BH = i; break; }
  }
  for (let i = 0; i < backThresholds.BM.length; i++) {
    if (zones.BM.lumens <= backThresholds.BM[i]) { B_BM = i; break; }
  }
  for (let i = 0; i < backThresholds.BL.length; i++) {
    if (zones.BL.lumens <= backThresholds.BL[i]) { B_BL = i; break; }
  }
  
  const B = Math.max(B_BH, B_BM, B_BL); // Worst zone determines rating
  
  // Calculate Uplight Rating (worst of UH and UL)
  let U_UH = 5, U_UL = 5;
  
  for (let i = 0; i < uplightThresholds.length; i++) {
    if (zones.UH.lumens <= uplightThresholds[i]) { U_UH = i; break; }
  }
  for (let i = 0; i < uplightThresholds.length; i++) {
    if (zones.UL.lumens <= uplightThresholds[i]) { U_UL = i; break; }
  }
  
  const U = Math.max(U_UH, U_UL);
  
  // Calculate Glare Rating (FVH + BVH combined)
  const glareLumens = zones.FVH.lumens + zones.BVH.lumens;
  let G = 5;
  
  for (let i = 0; i < glareThresholds.length; i++) {
    if (glareLumens <= glareThresholds[i]) { G = i; break; }
  }
  
  return {
    B, U, G,
    B_BH, B_BM, B_BL, U_UH, U_UL,
    backLumens: zones.BH.lumens + zones.BM.lumens + zones.BL.lumens,
    uplightLumens: zones.UL.lumens + zones.UH.lumens,
    glareLumens,
    zoneDetails: {
      BH: zones.BH.lumens,
      BM: zones.BM.lumens,
      BL: zones.BL.lumens,
      UH: zones.UH.lumens,
      UL: zones.UL.lumens,
      FVH: zones.FVH.lumens,
      BVH: zones.BVH.lumens
    }
  };
}

function calculateRoadClassification(grid) {
  // Find maximum candela point below 90°
  let maxI = 0;
  let maxC = 0;
  let maxG = 0;
  
  for (let C = 0; C < 360; C += 1) {
    for (let G = 0; G < 90; G += 1) {
      const I = grid.sampleBilinear(C, G);
      if (I > maxI) {
        maxI = I;
        maxC = C;
        maxG = G;
      }
    }
  }
  
  // Determine IES Type based on lateral distribution
  let iesType = 'N/A';
  let iesDescription = 'Classification requires analysis';
  
  // Simplified classification (full algorithm requires isocandela analysis)
  if (maxC >= 315 || maxC <= 45) {
    iesType = 'Type II';
    iesDescription = 'Primarily forward throw (C0 ±45°)';
  } else if (maxC > 45 && maxC < 135) {
    iesType = 'Type III';
    iesDescription = 'Wide lateral distribution (street side)';
  } else if (maxC >= 135 && maxC <= 225) {
    iesType = 'Type IV';
    iesDescription = 'Rear distribution (house side)';
  } else {
    iesType = 'Type II/III';
    iesDescription = 'Mixed lateral distribution';
  }
  
  // Determine longitudinal classification based on max candela angle
  let longClass = '';
  let longDescription = '';
  
  if (maxG < 30) {
    longClass = 'Very Short';
    longDescription = 'Max candela 0-30° (close to luminaire)';
  } else if (maxG < 45) {
    longClass = 'Short';
    longDescription = 'Max candela 30-45°';
  } else if (maxG < 60) {
    longClass = 'Medium';
    longDescription = 'Max candela 45-60°';
  } else if (maxG < 75) {
    longClass = 'Long';
    longDescription = 'Max candela 60-75°';
  } else {
    longClass = 'Very Long';
    longDescription = 'Max candela 75-90° (far throw)';
  }
  
  return {
    iesType,
    iesDescription,
    longitudinalClass: longClass,
    longitudinalDescription: longDescription,
    maxCandela: maxI,
    maxC,
    maxG
  };
}

function displayLCSResults(zones, bugRating, roadClass, totalLumens, lampLumens) {
  // Show all sections
  document.getElementById('bug-rating-summary').style.display = 'block';
  document.getElementById('zonal-lumens-section').style.display = 'block';
  document.getElementById('road-classification-section').style.display = 'block';
  document.getElementById('lcs-metrics-section').style.display = 'block';
  
  // BUG Rating Display
  document.getElementById('bug-rating-display').textContent = `B${bugRating.B}-U${bugRating.U}-G${bugRating.G}`;
  
  // Populate BUG Rating Tables (Industry Standard Format)
  populateBUGTables(bugRating, zones);
  
  // Zonal Lumens Table
  const tbody = document.getElementById('lcs-table-body');
  tbody.innerHTML = '';
  
  const zoneOrder = ['FL', 'FM', 'FH', 'FVH', 'BL', 'BM', 'BH', 'BVH', 'UL', 'UH'];
  zoneOrder.forEach(zoneName => {
    const zone = zones[zoneName];
    const pctLamp = lampLumens > 0 ? (zone.lumens / lampLumens * 100).toFixed(2) : '0';
    const pctLuminaire = totalLumens > 0 ? (zone.lumens / totalLumens * 100).toFixed(2) : '0';
    
    const row = document.createElement('tr');
    row.innerHTML = `
      <td style="padding:8px; border:1px solid #ccc; font-weight:bold;">${zoneName}</td>
      <td style="padding:8px; border:1px solid #ccc;">${zone.desc}</td>
      <td style="padding:8px; border:1px solid #ccc;">${zone.vRange}</td>
      <td style="padding:8px; border:1px solid #ccc;">${zone.hRange}</td>
      <td style="padding:8px; border:1px solid #ccc; text-align:right;">${zone.lumens.toFixed(1)}</td>
      <td style="padding:8px; border:1px solid #ccc; text-align:right;">${pctLamp}%</td>
      <td style="padding:8px; border:1px solid #ccc; text-align:right;">${pctLuminaire}%</td>
    `;
    tbody.appendChild(row);
  });
  
  // IES Road Classification
  document.getElementById('ies-type-result').textContent = roadClass.iesType;
  document.getElementById('ies-type-description').textContent = roadClass.iesDescription;
  document.getElementById('longitudinal-result').textContent = roadClass.longitudinalClass;
  document.getElementById('longitudinal-description').textContent = roadClass.longitudinalDescription;
  
  // Additional Metrics
  const downwardLumens = zones.FL.lumens + zones.FM.lumens + zones.FH.lumens + zones.FVH.lumens +
                         zones.BL.lumens + zones.BM.lumens + zones.BH.lumens + zones.BVH.lumens;
  const upwardLumens = zones.UL.lumens + zones.UH.lumens;
  const uwlr = totalLumens > 0 ? (upwardLumens / totalLumens * 100).toFixed(2) : '0';
  const downwardEff = totalLumens > 0 ? (downwardLumens / totalLumens * 100).toFixed(2) : '0';
  
  document.getElementById('lcs-luminaire-lumens').textContent = `${totalLumens.toFixed(0)} lm`;
  document.getElementById('lcs-downward-lumens').textContent = `${downwardLumens.toFixed(0)} lm`;
  document.getElementById('lcs-upward-lumens').textContent = `${upwardLumens.toFixed(0)} lm`;
  document.getElementById('lcs-uwlr').textContent = `${uwlr}%`;
  document.getElementById('lcs-downward-eff').textContent = `${downwardEff}%`;
  document.getElementById('lcs-max-candela').textContent = `${roadClass.maxCandela.toFixed(0)} cd at C${Math.round(roadClass.maxC)}° γ${Math.round(roadClass.maxG)}°`;
  
  // Draw visual diagrams
  drawZonalDiagrams(zones, totalLumens);
  drawIESNATypeDiagram(roadClass, devState.tiltedGrid || devState.currentGrid);
  
  console.log('LCS Report:', { zones, bugRating, roadClass });
}

function exportLCSReport() {
  if (!devState.lcsReport) {
    alert('Please calculate LCS report first');
    return;
  }
  
  const report = devState.lcsReport;
  const filename = devState.loadedFile || 'luminaire';
  
  // Generate text report
  let text = `IESNA LUMINAIRE CLASSIFICATION SYSTEM REPORT\n`;
  text += `=============================================\n\n`;
  text += `File: ${filename}\n`;
  text += `Tilt Angle: ${report.tiltDeg}°\n`;
  text += `Generated: ${new Date().toLocaleString()}\n\n`;
  
  text += `BUG RATING: B${report.bugRating.B}-U${report.bugRating.U}-G${report.bugRating.G}\n`;
  text += `  Backlight (B${report.bugRating.B}): ${report.bugRating.backLumens.toFixed(1)} lm\n`;
  text += `  Uplight (U${report.bugRating.U}): ${report.bugRating.uplightLumens.toFixed(1)} lm\n`;
  text += `  Glare (G${report.bugRating.G}): ${report.bugRating.glareLumens.toFixed(1)} lm\n\n`;
  
  text += `IES ROAD CLASSIFICATION\n`;
  text += `  Lateral: ${report.roadClass.iesType}\n`;
  text += `  Longitudinal: ${report.roadClass.longitudinalClass}\n`;
  text += `  Max Candela: ${report.roadClass.maxCandela.toFixed(0)} cd at C${Math.round(report.roadClass.maxC)}° γ${Math.round(report.roadClass.maxG)}°\n\n`;
  
  text += `ZONAL LUMEN DISTRIBUTION\n`;
  text += `Zone   Description                  Vertical    Horizontal   Lumens      %Lamp    %Luminaire\n`;
  text += `─────────────────────────────────────────────────────────────────────────────────────────────\n`;
  
  const zoneOrder = ['FL', 'FM', 'FH', 'FVH', 'BL', 'BM', 'BH', 'BVH', 'UL', 'UH'];
  zoneOrder.forEach(zoneName => {
    const zone = report.zones[zoneName];
    const pctLamp = (zone.lumens / report.lampLumens * 100).toFixed(2);
    const pctLum = (zone.lumens / report.totalLumens * 100).toFixed(2);
    text += `${zoneName.padEnd(6)} ${zone.desc.padEnd(28)} ${zone.vRange.padEnd(11)} ${zone.hRange.padEnd(12)} ${zone.lumens.toFixed(1).padStart(10)} ${pctLamp.padStart(8)} ${pctLum.padStart(11)}\n`;
  });
  
  text += `\nTOTAL LUMINAIRE LUMENS: ${report.totalLumens.toFixed(0)} lm\n`;
  text += `UPWARD WASTE LIGHT RATIO (UWLR): ${(report.zones.UL.lumens + report.zones.UH.lumens) / report.totalLumens * 100}%\n`;
  
  // Download as text file
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename.replace('.ies', '').replace('.md', '')}_LCS_Report.txt`;
  a.click();
  URL.revokeObjectURL(url);
  
  console.log('LCS report exported');
}

// Populate BUG Rating Tables (Industry Standard Format)
function populateBUGTables(bugRating, zones) {
  const isDark = document.body.classList.contains('dark-mode');
  
  // Table A-1: Backlight
  const backThresholds = {
    BH: [110, 500, 1000, 2500, 5000],
    BM: [220, 1000, 2500, 5000, 8500],
    BL: [110, 500, 1000, 2500, 5000]
  };
  
  const tbodyB = document.getElementById('bug-b-tbody');
  tbodyB.innerHTML = '';
  
  ['BH', 'BM', 'BL'].forEach(zoneName => {
    const row = document.createElement('tr');
    const actual = zones[zoneName].lumens;
    const thresholds = backThresholds[zoneName];
    
    let zoneRating = 5;
    for (let i = 0; i < thresholds.length; i++) {
      if (actual <= thresholds[i]) { zoneRating = i; break; }
    }
    
    row.innerHTML = `
      <td style="padding:6px; border:1px solid #ccc; font-weight:bold;">${zoneName}</td>
      <td style="padding:6px; border:1px solid #ccc; text-align:right; font-weight:bold;">${actual.toFixed(1)}</td>
      ${thresholds.map((threshold, idx) => {
        const isCurrent = (zoneRating === idx);
        const bgColor = isCurrent ? (isDark ? '#2a5a2a' : '#d4edda') : '';
        const textWeight = isCurrent ? 'bold' : 'normal';
        return `<td style="padding:6px; border:1px solid #ccc; text-align:right; background:${bgColor}; font-weight:${textWeight};">${threshold}</td>`;
      }).join('')}
      <td style="padding:6px; border:1px solid #ccc; text-align:right;">${thresholds[4]}</td>
      <td style="padding:6px; border:1px solid #ccc; text-align:center; font-weight:bold; font-size:14px; color:#007bff;">B${zoneRating}</td>
    `;
    tbodyB.appendChild(row);
  });
  
  // Add combined row showing worst-case
  const rowWorst = document.createElement('tr');
  rowWorst.style.background = isDark ? '#3a3a3a' : '#f8f9fa';
  rowWorst.style.fontWeight = 'bold';
  rowWorst.innerHTML = `
    <td style="padding:8px; border:1px solid #ccc;" colspan="8">Final Backlight Rating (worst of BH, BM, BL):</td>
    <td style="padding:8px; border:1px solid #ccc; text-align:center; font-size:16px; color:#007bff;">B${bugRating.B}</td>
  `;
  tbodyB.appendChild(rowWorst);
  
  // Table A-2: Uplight
  const uplightThresholds = [0, 10, 100, 500, 1000];
  const tbodyU = document.getElementById('bug-u-tbody');
  tbodyU.innerHTML = '';
  
  ['UH', 'UL'].forEach(zoneName => {
    const row = document.createElement('tr');
    const actual = zones[zoneName].lumens;
    
    let zoneRating = 5;
    for (let i = 0; i < uplightThresholds.length; i++) {
      if (actual <= uplightThresholds[i]) { zoneRating = i; break; }
    }
    
    row.innerHTML = `
      <td style="padding:6px; border:1px solid #ccc; font-weight:bold;">${zoneName}</td>
      <td style="padding:6px; border:1px solid #ccc; text-align:right; font-weight:bold;">${actual.toFixed(1)}</td>
      ${uplightThresholds.map((threshold, idx) => {
        const isCurrent = (zoneRating === idx);
        const bgColor = isCurrent ? (isDark ? '#2a5a2a' : '#d4edda') : '';
        const textWeight = isCurrent ? 'bold' : 'normal';
        return `<td style="padding:6px; border:1px solid #ccc; text-align:right; background:${bgColor}; font-weight:${textWeight};">${threshold}</td>`;
      }).join('')}
      <td style="padding:6px; border:1px solid #ccc; text-align:right;">${uplightThresholds[4]}</td>
      <td style="padding:6px; border:1px solid #ccc; text-align:center; font-weight:bold; font-size:14px; color:#007bff;">U${zoneRating}</td>
    `;
    tbodyU.appendChild(row);
  });
  
  const rowWorstU = document.createElement('tr');
  rowWorstU.style.background = isDark ? '#3a3a3a' : '#f8f9fa';
  rowWorstU.style.fontWeight = 'bold';
  rowWorstU.innerHTML = `
    <td style="padding:8px; border:1px solid #ccc;" colspan="8">Final Uplight Rating (worst of UH, UL):</td>
    <td style="padding:8px; border:1px solid #ccc; text-align:center; font-size:16px; color:#007bff;">U${bugRating.U}</td>
  `;
  tbodyU.appendChild(rowWorstU);
  
  // Table A-3: Glare
  const glareThresholds = [10, 100, 225, 500, 1000];
  const tbodyG = document.getElementById('bug-g-tbody');
  tbodyG.innerHTML = '';
  
  const row = document.createElement('tr');
  const actual = bugRating.glareLumens;
  
  row.innerHTML = `
    <td style="padding:6px; border:1px solid #ccc; font-weight:bold;">FVH + BVH</td>
    <td style="padding:6px; border:1px solid #ccc; text-align:right; font-weight:bold;">${actual.toFixed(1)}</td>
    ${glareThresholds.map((threshold, idx) => {
      const isCurrent = (bugRating.G === idx);
      const bgColor = isCurrent ? (isDark ? '#2a5a2a' : '#d4edda') : '';
      const textWeight = isCurrent ? 'bold' : 'normal';
      return `<td style="padding:6px; border:1px solid #ccc; text-align:right; background:${bgColor}; font-weight:${textWeight};">${threshold}</td>`;
    }).join('')}
    <td style="padding:6px; border:1px solid #ccc; text-align:right;">${glareThresholds[4]}</td>
    <td style="padding:8px; border:1px solid #ccc; text-align:center; font-weight:bold; font-size:16px; color:#007bff;">G${bugRating.G}</td>
  `;
  tbodyG.appendChild(row);
  
  // Show component lumens
  const rowDetail = document.createElement('tr');
  rowDetail.style.fontSize = '10px';
  rowDetail.style.color = '#666';
  rowDetail.innerHTML = `
    <td style="padding:4px; border:1px solid #ccc;" colspan="9">
      FVH: ${bugRating.zoneDetails.FVH.toFixed(1)} lm + BVH: ${bugRating.zoneDetails.BVH.toFixed(1)} lm = ${actual.toFixed(1)} lm total
    </td>
  `;
  tbodyG.appendChild(rowDetail);
}

// Draw BUG Rating Scale Bars
function drawBUGScaleBars(bugRating) {
  const isDark = document.body.classList.contains('dark-mode');
  
  // Backlight scale (B0-B5)
  const canvasB = document.getElementById('bug-b-scale');
  if (canvasB) {
    const ctx = canvasB.getContext('2d');
    const w = canvasB.width;
    const h = canvasB.height;
    
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
    ctx.fillRect(0, 0, w, h);
    
    // Draw scale segments B0-B5
    const segmentWidth = w / 6;
    const colors = ['#28a745', '#5cb85c', '#ffc107', '#fd7e14', '#dc3545', '#8B0000'];
    
    for (let i = 0; i <= 5; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(i * segmentWidth, 0, segmentWidth, h * 0.6);
      
      // Label
      ctx.fillStyle = isDark ? '#eee' : '#333';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`B${i}`, i * segmentWidth + segmentWidth/2, h * 0.85);
    }
    
    // Highlight current rating
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.strokeRect(bugRating.B * segmentWidth + 2, 2, segmentWidth - 4, h * 0.6 - 4);
    
    // Add indicator arrow
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(bugRating.B * segmentWidth + segmentWidth/2, h * 0.95);
    ctx.lineTo(bugRating.B * segmentWidth + segmentWidth/2 - 8, h);
    ctx.lineTo(bugRating.B * segmentWidth + segmentWidth/2 + 8, h);
    ctx.fill();
  }
  
  // Uplight scale (U0-U5)
  const canvasU = document.getElementById('bug-u-scale');
  if (canvasU) {
    const ctx = canvasU.getContext('2d');
    const w = canvasU.width;
    const h = canvasU.height;
    
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
    ctx.fillRect(0, 0, w, h);
    
    const segmentWidth = w / 6;
    const colors = ['#28a745', '#5cb85c', '#ffc107', '#fd7e14', '#dc3545', '#8B0000'];
    
    for (let i = 0; i <= 5; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(i * segmentWidth, 0, segmentWidth, h * 0.6);
      
      ctx.fillStyle = isDark ? '#eee' : '#333';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`U${i}`, i * segmentWidth + segmentWidth/2, h * 0.85);
    }
    
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.strokeRect(bugRating.U * segmentWidth + 2, 2, segmentWidth - 4, h * 0.6 - 4);
    
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(bugRating.U * segmentWidth + segmentWidth/2, h * 0.95);
    ctx.lineTo(bugRating.U * segmentWidth + segmentWidth/2 - 8, h);
    ctx.lineTo(bugRating.U * segmentWidth + segmentWidth/2 + 8, h);
    ctx.fill();
  }
  
  // Glare scale (G0-G5)
  const canvasG = document.getElementById('bug-g-scale');
  if (canvasG) {
    const ctx = canvasG.getContext('2d');
    const w = canvasG.width;
    const h = canvasG.height;
    
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
    ctx.fillRect(0, 0, w, h);
    
    const segmentWidth = w / 6;
    const colors = ['#28a745', '#5cb85c', '#ffc107', '#fd7e14', '#dc3545', '#8B0000'];
    
    for (let i = 0; i <= 5; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(i * segmentWidth, 0, segmentWidth, h * 0.6);
      
      ctx.fillStyle = isDark ? '#eee' : '#333';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`G${i}`, i * segmentWidth + segmentWidth/2, h * 0.85);
    }
    
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.strokeRect(bugRating.G * segmentWidth + 2, 2, segmentWidth - 4, h * 0.6 - 4);
    
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(bugRating.G * segmentWidth + segmentWidth/2, h * 0.95);
    ctx.lineTo(bugRating.G * segmentWidth + segmentWidth/2 - 8, h);
    ctx.lineTo(bugRating.G * segmentWidth + segmentWidth/2 + 8, h);
    ctx.fill();
  }
}

// Draw Zonal Lumens Diagrams
function drawZonalDiagrams(zones, totalLumens) {
  drawZonalSideView(zones, totalLumens);
  drawZonalBarChart(zones, totalLumens);
}

function drawZonalSideView(zones, totalLumens) {
  const canvas = document.getElementById('zonal-diagram-side');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * 0.4;
  
  const isDark = document.body.classList.contains('dark-mode');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
  ctx.fillRect(0, 0, w, h);
  
  // Draw luminaire at center
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, 2 * Math.PI);
  ctx.fill();
  
  // Define zone colors
  const zoneColors = {
    FL: '#4a90e2', FM: '#5aa3ef', FH: '#6bb6fc', FVH: '#7cc9ff',
    BL: '#e27a4a', BM: '#ef8d5a', BH: '#fca06b', BVH: '#ffb37c',
    UL: '#9b59b6', UH: '#b47bc6'
  };
  
  // Draw each zone as wedge
  const zoneData = [
    { name: 'FL', vMin: 0, vMax: 30, hStart: 0, hEnd: 180 },
    { name: 'FM', vMin: 30, vMax: 60, hStart: 0, hEnd: 180 },
    { name: 'FH', vMin: 60, vMax: 80, hStart: 0, hEnd: 180 },
    { name: 'FVH', vMin: 80, vMax: 90, hStart: 0, hEnd: 180 },
    { name: 'BL', vMin: 0, vMax: 30, hStart: 180, hEnd: 360 },
    { name: 'BM', vMin: 30, vMax: 60, hStart: 180, hEnd: 360 },
    { name: 'BH', vMin: 60, vMax: 80, hStart: 180, hEnd: 360 },
    { name: 'BVH', vMin: 80, vMax: 90, hStart: 180, hEnd: 360 },
    { name: 'UL', vMin: 90, vMax: 100, hStart: 0, hEnd: 360 },
    { name: 'UH', vMin: 100, vMax: 180, hStart: 0, hEnd: 360 }
  ];
  
  // Draw cross-section (C0-C180 plane)
  zoneData.forEach(zone => {
    if (zone.hStart === 0 || zone.hStart === 180) {
      const rInner = radius * (zone.vMin / 90);
      const rOuter = radius * (zone.vMax / 90);
      const side = zone.hStart === 0 ? 1 : -1;
      
      ctx.fillStyle = zoneColors[zone.name];
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      
      // Draw wedge for this zone
      if (zone.vMin < 90) {
        // Downward zones
        ctx.arc(cx, cy, rOuter, -Math.PI/2, Math.PI/2 * side, side < 0);
        ctx.arc(cx, cy, rInner, Math.PI/2 * side, -Math.PI/2, side > 0);
      } else {
        // Upward zones
        ctx.arc(cx, cy, rOuter, Math.PI/2, -Math.PI/2, true);
        ctx.arc(cx, cy, rInner, -Math.PI/2, Math.PI/2, false);
      }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1.0;
      
      // Label
      const labelR = (rInner + rOuter) / 2;
      const labelX = cx + labelR * side * 0.5;
      const labelY = cy;
      
      ctx.fillStyle = '#000';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(zone.name, labelX, labelY);
    }
  });
  
  // Draw axes
  ctx.strokeStyle = isDark ? '#666' : '#999';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.lineTo(w, cy);
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.stroke();
  
  // Labels
  ctx.fillStyle = isDark ? '#eee' : '#333';
  ctx.font = '12px Arial';
  ctx.fillText('Forward (C0)', cx + radius + 30, cy + 5);
  ctx.fillText('Back (C180)', cx - radius - 30, cy + 5);
  ctx.fillText('Nadir (0°)', cx + 5, cy + radius + 15);
  ctx.fillText('Zenith (180°)', cx + 5, cy - radius - 5);
}

function drawZonalBarChart(zones, totalLumens) {
  const canvas = document.getElementById('zonal-bar-chart');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const isDark = document.body.classList.contains('dark-mode');
  
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
  ctx.fillRect(0, 0, w, h);
  
  const zoneOrder = ['FL', 'FM', 'FH', 'FVH', 'BL', 'BM', 'BH', 'BVH', 'UL', 'UH'];
  const zoneColors = {
    FL: '#4a90e2', FM: '#5aa3ef', FH: '#6bb6fc', FVH: '#7cc9ff',
    BL: '#e27a4a', BM: '#ef8d5a', BH: '#fca06b', BVH: '#ffb37c',
    UL: '#9b59b6', UH: '#b47bc6'
  };
  
  const maxLumens = Math.max(...zoneOrder.map(z => zones[z].lumens));
  const barWidth = (w - 100) / zoneOrder.length;
  const maxBarHeight = h - 120;
  
  // Title
  ctx.fillStyle = isDark ? '#eee' : '#333';
  ctx.font = 'bold 16px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('Zonal Lumens Distribution', w/2, 30);
  
  zoneOrder.forEach((zoneName, idx) => {
    const zone = zones[zoneName];
    const barHeight = (zone.lumens / maxLumens) * maxBarHeight;
    const x = 60 + idx * barWidth;
    const y = h - 80 - barHeight;
    
    // Draw bar
    ctx.fillStyle = zoneColors[zoneName];
    ctx.fillRect(x, y, barWidth - 6, barHeight);
    
    // Border
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, barWidth - 6, barHeight);
    
    // Zone label
    ctx.fillStyle = isDark ? '#eee' : '#333';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(zoneName, x + barWidth/2, h - 60);
    
    // Lumen value
    ctx.font = '10px Arial';
    ctx.fillText(`${zone.lumens.toFixed(0)}`, x + barWidth/2, h - 45);
    
    // Percentage
    const pct = ((zone.lumens / totalLumens) * 100).toFixed(1);
    ctx.font = '9px Arial';
    ctx.fillText(`${pct}%`, x + barWidth/2, h - 30);
  });
  
  // Y-axis
  ctx.strokeStyle = isDark ? '#666' : '#999';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(50, 50);
  ctx.lineTo(50, h - 80);
  ctx.stroke();
  
  // Y-axis label
  ctx.fillStyle = isDark ? '#eee' : '#333';
  ctx.save();
  ctx.translate(20, h/2);
  ctx.rotate(-Math.PI/2);
  ctx.font = '12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('Lumens (lm)', 0, 0);
  ctx.restore();
}

// Draw IESNA Type I-V Classification Diagram
function drawIESNATypeDiagram(roadClass, grid) {
  const canvas = document.getElementById('iesna-type-diagram');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const isDark = document.body.classList.contains('dark-mode');
  
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
  ctx.fillRect(0, 0, w, h);
  
  const centerX = w / 2;
  const centerY = h - 40;
  const scale = 25; // pixels per mounting height
  
  // Draw mounting height grid lines
  ctx.strokeStyle = isDark ? '#444' : '#ddd';
  ctx.lineWidth = 1;
  
  for (let mh = 0; mh <= 6; mh++) {
    const x = centerX + mh * scale;
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, centerY);
    ctx.stroke();
    
    if (mh > 0) {
      const xLeft = centerX - mh * scale;
      ctx.beginPath();
      ctx.moveTo(xLeft, 40);
      ctx.lineTo(xLeft, centerY);
      ctx.stroke();
    }
  }
  
  // Draw Type I-V regions
  const types = [
    { name: 'Type I', streetMin: -1, streetMax: 1, houseMin: -1, houseMax: 1, color: '#4a90e2' },
    { name: 'Type II', streetMin: 1, streetMax: 1.75, houseMin: 0, houseMax: 1, color: '#5cb85c' },
    { name: 'Type III', streetMin: 1.75, streetMax: 2.75, houseMin: 0, houseMax: 1, color: '#ffc107' },
    { name: 'Type IV', streetMin: 2.75, streetMax: 6, houseMin: 0, houseMax: 1, color: '#fd7e14' },
    { name: 'Type V', streetMin: -3, streetMax: 3, houseMin: -3, houseMax: 3, color: '#9b59b6', symmetric: true }
  ];
  
  // Draw luminaire position
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(centerX, centerY, 6, 0, 2 * Math.PI);
  ctx.fill();
  
  // Draw street/house labels
  ctx.fillStyle = isDark ? '#eee' : '#333';
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('House Side', centerX - 100, 25);
  ctx.fillText('Street Side', centerX + 100, 25);
  ctx.fillText('LUMINAIRE', centerX, centerY + 25);
  
  // Draw mounting height labels
  ctx.font = '10px Arial';
  for (let mh = 1; mh <= 6; mh++) {
    ctx.fillText(`${mh}MH`, centerX + mh * scale, centerY + 15);
    if (mh <= 3) {
      ctx.fillText(`${mh}MH`, centerX - mh * scale, centerY + 15);
    }
  }
  
  // Draw type regions (simplified top view)
  ctx.globalAlpha = 0.3;
  
  types.forEach(type => {
    if (type.symmetric) {
      // Type V - circle
      ctx.fillStyle = type.color;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 3 * scale, 0, 2 * Math.PI);
      ctx.fill();
    } else {
      // Asymmetric types - draw distribution envelope
      const streetX = centerX + type.streetMax * scale;
      const houseX = type.houseMin === 0 ? centerX : centerX - type.houseMax * scale;
      const width = streetX - houseX;
      const yTop = centerY - 60;
      
      ctx.fillStyle = type.color;
      ctx.fillRect(houseX, yTop, width, 60);
    }
  });
  
  ctx.globalAlpha = 1.0;
  
  // Determine this luminaire's type (simplified)
  let detectedType = 'Type II';
  if (roadClass.iesType.includes('V')) detectedType = 'Type V';
  else if (roadClass.iesType.includes('IV')) detectedType = 'Type IV';
  else if (roadClass.iesType.includes('III')) detectedType = 'Type III';
  else if (roadClass.iesType.includes('II')) detectedType = 'Type II';
  else if (roadClass.iesType.includes('I')) detectedType = 'Type I';
  
  // Highlight this luminaire's classification
  const thisType = types.find(t => t.name === detectedType);
  if (thisType) {
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 1.0;
    
    if (thisType.symmetric) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, 3 * scale, 0, 2 * Math.PI);
      ctx.stroke();
      
      // Label
      ctx.fillStyle = '#ff0000';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('← YOUR LUMINAIRE: Type V', centerX, centerY - 3 * scale - 15);
    } else {
      const streetX = centerX + thisType.streetMax * scale;
      const houseX = thisType.houseMin === 0 ? centerX : centerX - thisType.houseMax * scale;
      const width = streetX - houseX;
      const yTop = centerY - 60;
      
      ctx.strokeRect(houseX, yTop, width, 60);
      
      // Label
      ctx.fillStyle = '#ff0000';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`← YOUR LUMINAIRE: ${detectedType}`, centerX + width/2, yTop - 10);
    }
  }
  
  // Legend
  ctx.font = 'bold 11px Arial';
  ctx.textAlign = 'left';
  let legendY = 50;
  types.forEach(type => {
    ctx.fillStyle = type.color;
    ctx.fillRect(20, legendY, 15, 15);
    ctx.fillStyle = isDark ? '#eee' : '#333';
    ctx.fillText(type.name, 40, legendY + 12);
    legendY += 20;
  });
}

// Data Explorer
function initDataExplorer() {
  // Auto-update when file loads
}

function updateDataExplorer() {
  const inspector = document.getElementById('data-inspector');
  if (!state.originalCandelaGrid) {
    inspector.textContent = 'No data loaded';
    return;
  }
  
  const data = {
    file: devState.loadedFile,
    horizontalAngles: state.horizontalAngles,
    verticalAngles: state.verticalAngles,
    gridDimensions: `${state.horizontalAngles.length} × ${state.verticalAngles.length}`,
    luminaireData: state.luminaireData,
    keywords: state.keywords
  };
  
  inspector.textContent = JSON.stringify(data, null, 2);
}

// Playground
function initPlayground() {
  const runBtn = document.getElementById('run-playground');
  const codeArea = document.getElementById('playground-code');
  const outputDiv = document.getElementById('playground-output');
  
  runBtn.addEventListener('click', () => {
    const code = codeArea.value;
    outputDiv.textContent = 'Running...\n';
    
    try {
      // Expose APIs
      const sandbox = {
        state,
        CandelaGrid,
        TiltedCandelaGrid,
        reaimCandela,
        devState,
        console: {
          log: (...args) => {
            outputDiv.textContent += args.join(' ') + '\n';
          }
        }
      };
      
      const func = new Function(...Object.keys(sandbox), code);
      func(...Object.values(sandbox));
      
      if (outputDiv.textContent === 'Running...\n') {
        outputDiv.textContent = 'Code executed successfully (no output)';
      }
    } catch (error) {
      outputDiv.textContent = `ERROR: ${error.message}\n${error.stack}`;
    }
  });
}

// Utility Functions
function generateColorScale(numColors) {
  const colors = [];
  for (let i = 0; i < numColors; i++) {
    const hue = (240 - (i / numColors) * 240); // Blue to red
    colors.push(`hsl(${hue}, 80%, 50%)`);
  }
  return colors;
}

function getHeatmapColor(intensity) {
  // Blue -> Cyan -> Green -> Yellow -> Red
  if (intensity < 0.25) {
    const t = intensity / 0.25;
    return `rgb(0, ${Math.floor(t*255)}, 255)`;
  } else if (intensity < 0.5) {
    const t = (intensity - 0.25) / 0.25;
    return `rgb(0, 255, ${Math.floor((1-t)*255)})`;
  } else if (intensity < 0.75) {
    const t = (intensity - 0.5) / 0.25;
    return `rgb(${Math.floor(t*255)}, 255, 0)`;
  } else {
    const t = (intensity - 0.75) / 0.25;
    return `rgb(255, ${Math.floor((1-t)*255)}, 0)`;
  }
}

function updateLegend(legendId, items) {
  const legend = document.getElementById(legendId);
  legend.innerHTML = '<strong>Legend:</strong><br>';
  
  items.forEach(item => {
    const div = document.createElement('div');
    div.className = 'legend-item';
    div.innerHTML = `
      <span class="legend-color" style="background:${item.color}"></span>
      <span>${item.label}</span>
    `;
    legend.appendChild(div);
  });
}

function clearPlots() {
  ['iso-candela-canvas', 'iso-illuminance-canvas'].forEach(id => {
    const canvas = document.getElementById(id);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  });
  
  ['iso-candela-legend', 'iso-illuminance-legend'].forEach(id => {
    document.getElementById(id).innerHTML = '';
  });
}

// Export for console debugging
window.devLab = {
  state: devState,
  globalState: state,
  CandelaGrid,
  TiltedCandelaGrid,
  reaimCandela
};

console.log('Development Lab ready. Access via window.devLab');
