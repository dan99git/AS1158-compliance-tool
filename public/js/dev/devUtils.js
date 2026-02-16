// devUtils.js - Shared utilities for Development Lab visualizations

// Generate HSL color scale (blue -> red)
export function generateColorScale(numColors) {
  const colors = [];
  for (let i = 0; i < numColors; i++) {
    const hue = 240 - (i / numColors) * 240; // Blue to red
    colors.push(`hsl(${hue}, 80%, 50%)`);
  }
  return colors;
}

// Map normalized value [0,1] to an RGB color using a named scheme
export function getHeatmapColorForScheme(value, scheme) {
  switch (scheme) {
    case 'thermal':
      return getThermalColor(value);
    case 'viridis':
      return getViridisColor(value);
    case 'grayscale': {
      const gray = Math.floor(value * 255);
      return `rgb(${gray}, ${gray}, ${gray})`;
    }
    case 'spectral':
      return getSpectralColor(value);
    default:
      return getThermalColor(value);
  }
}

// Thermal: Blue -> Cyan -> Green -> Yellow -> Red
function getThermalColor(value) {
  if (value < 0.25) {
    const t = value / 0.25;
    return `rgb(0, ${Math.floor(t * 255)}, 255)`;
  }
  if (value < 0.5) {
    const t = (value - 0.25) / 0.25;
    return `rgb(0, 255, ${Math.floor((1 - t) * 255)})`;
  }
  if (value < 0.75) {
    const t = (value - 0.5) / 0.25;
    return `rgb(${Math.floor(t * 255)}, 255, 0)`;
  }
  const t = (value - 0.75) / 0.25;
  return `rgb(255, ${Math.floor((1 - t) * 255)}, 0)`;
}

// Simplified viridis-like palette
function getViridisColor(value) {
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

// Spectral: Red -> Orange -> Yellow -> Green -> Blue -> Purple
function getSpectralColor(value) {
  const hue = (1 - value) * 270; // 270 degrees (red to blue)
  return `hsl(${hue}, 100%, 50%)`;
}

// Approximate relative luminance for an rgb() string
export function getColorLuminance(rgbString) {
  const match = rgbString.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (!match) return 0.5;

  const r = parseInt(match[1], 10) / 255;
  const g = parseInt(match[2], 10) / 255;
  const b = parseInt(match[3], 10) / 255;

  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// Simple thermal gradient for iso-illuminance
export function getHeatmapColor(intensity) {
  if (intensity < 0.25) {
    const t = intensity / 0.25;
    return `rgb(0, ${Math.floor(t * 255)}, 255)`;
  }
  if (intensity < 0.5) {
    const t = (intensity - 0.25) / 0.25;
    return `rgb(0, 255, ${Math.floor((1 - t) * 255)})`;
  }
  if (intensity < 0.75) {
    const t = (intensity - 0.5) / 0.25;
    return `rgb(${Math.floor(t * 255)}, 255, 0)`;
  }
  const t = (intensity - 0.75) / 0.25;
  return `rgb(255, ${Math.floor((1 - t) * 255)}, 0)`;
}

// Update legend container with color swatches
export function updateLegend(legendId, items) {
  const legend = document.getElementById(legendId);
  if (!legend) return;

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

// Clear iso-plot canvases and legends
export function clearPlots() {
  ['iso-candela-canvas', 'iso-illuminance-canvas'].forEach(id => {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  });

  ['iso-candela-legend', 'iso-illuminance-legend'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
}
