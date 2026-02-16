// devIsoIlluminance.js - Iso-illuminance plot controls and rendering

import { devState } from './devState.js';
import { getHeatmapColor, updateLegend } from './devUtils.js';

// Iso-Illuminance Controls
export function initIsoIlluminanceControls() {
  const generateBtn = document.getElementById('generate-iso-illuminance');
  const heightInput = document.getElementById('iso-illum-height');
  const gridInput = document.getElementById('iso-illum-grid');
  const resSelect = document.getElementById('iso-illum-resolution');

  if (!generateBtn || !heightInput || !gridInput || !resSelect) return;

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
  if (!canvas || !grid) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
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
      const r = Math.sqrt(x * x + y * y + mountingHeight * mountingHeight);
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
    const intensity = maxE > 0 ? pt.E / maxE : 0;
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
    { color: '#ff8800', label: `75% (${(maxE * 0.75).toFixed(1)} lx)` },
    { color: '#ffff00', label: `50% (${(maxE * 0.5).toFixed(1)} lx)` },
    { color: '#00ff00', label: `25% (${(maxE * 0.25).toFixed(1)} lx)` },
    { color: '#0000ff', label: '0% (0 lx)' }
  ]);
}
