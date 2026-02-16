// devIsoCandela.js - Iso-candela plot controls and rendering

import { devState } from './devState.js';
import { reaimCandela } from '../modules/tiltCalculations.js';
import { generateColorScale, updateLegend } from './devUtils.js';

// Iso-Candela Controls
export function initIsoCandelaControls() {
  const generateBtn = document.getElementById('generate-iso-candela');
  const tiltInput = document.getElementById('iso-candela-tilt');
  const levelsSelect = document.getElementById('iso-candela-levels');

  if (!generateBtn || !tiltInput || !levelsSelect) return;

  generateBtn.addEventListener('click', () => {
    if (!devState.currentGrid) {
      alert('Please load an IES file first');
      return;
    }

    const tilt = parseFloat(tiltInput.value) || 0;
    const levels = parseInt(levelsSelect.value, 10) || 9;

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
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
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

  // Additional C-plane labels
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
      points.push({ x, y });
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
