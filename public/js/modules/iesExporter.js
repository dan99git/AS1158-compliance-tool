// iesExporter.js - Generate standardized LM-63 exports from current state

import { state } from './globals.js';

// Standardized export grid: 25 horizontal angles (15° spacing) × 181 vertical angles (1° spacing)
const EXPORT_HORIZONTAL_STEP = 15;
const EXPORT_HORIZONTAL_ANGLES = Array.from(
  { length: Math.floor(360 / EXPORT_HORIZONTAL_STEP) + 1 },
  (_, idx) => idx * EXPORT_HORIZONTAL_STEP
); // [0, 15, 30, 45, ..., 345, 360]

const EXPORT_VERTICAL_STEP = 1;
const EXPORT_VERTICAL_ANGLES = Array.from(
  { length: Math.floor(180 / EXPORT_VERTICAL_STEP) + 1 },
  (_, idx) => idx * EXPORT_VERTICAL_STEP
); // [0, 1, 2, ..., 179, 180]

const CHUNK_WIDTH = 10;

function getActiveCandelaGrid() {
  return state.tiltedCandelaGrid || state.originalCandelaGrid || null;
}

function normalizeAngle(value) {
  if (!Number.isFinite(value)) return 0;
  const wrapped = value % 360;
  return wrapped < 0 ? wrapped + 360 : wrapped;
}

function getHorizontalAnglesForExport() {
  // ALWAYS export standardized 25-angle grid (15° spacing: 0°, 15°, 30°, ..., 360°)
  // This ensures consistent resolution across all exports and allows comparison with originals
  return EXPORT_HORIZONTAL_ANGLES.map((angle) => parseFloat(normalizeAngle(angle).toFixed(3)));
}

function formatNumber(value, decimals = 6) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const fixed = num.toFixed(decimals);
  return fixed.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

function formatAngle(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const rounded = Math.round(num * 1000) / 1000;
  const str = rounded.toString();
  return str.includes('.') ? str.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1') : str;
}

function formatCandela(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const fixed = num.toFixed(4);
  return fixed.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

function chunkValues(values, formatter) {
  const lines = [];
  for (let i = 0; i < values.length; i += CHUNK_WIDTH) {
    const chunk = values.slice(i, i + CHUNK_WIDTH).map(formatter);
    lines.push(chunk.join(' '));
  }
  return lines.join('\n');
}

function sampleCandelaMatrix(horizontalAngles, verticalAngles) {
  const grid = getActiveCandelaGrid();
  if (!grid || typeof grid.sampleBilinear !== 'function') {
    throw new Error('No active candela grid available for export.');
  }

  return horizontalAngles.map((phi) => (
    verticalAngles.map((gamma) => {
      try {
        const sample = grid.sampleBilinear(phi, gamma);
        if (Number.isFinite(sample)) {
          return sample;
        }
      } catch (err) {
        console.warn('Candela sampling failed at', phi, gamma, err);
      }
      return 0;
    })
  ));
}

function deriveExportFileName() {
  const rawName = state.currentFileName || 'exported';
  const base = rawName.replace(/\.(ies|ldt|md)$/i, '');
  const tilt = Number(state.tiltAngle);
  const tiltSuffix = Number.isFinite(tilt) && Math.abs(tilt) > 0.001
    ? `-tilt-${Math.round(tilt * 10) / 10}`
    : '';
  return `${base}-standardized${tiltSuffix}.ies`;
}

function safeLuminaireNumber(key, fallback) {
  const value = state.luminaireData ? state.luminaireData[key] : undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function gatherKeywordLines(includeMetadata) {
  const keywordLines = [];
  if (state.keywords && typeof state.keywords === 'object') {
    for (const [key, value] of Object.entries(state.keywords)) {
      keywordLines.push(`[${key}] ${value}`.trim());
    }
  }
  if (includeMetadata) {
    const keywordsUpper = new Set(Object.keys(state.keywords || {}).map((k) => k.toUpperCase()));
    
    // Add tool branding
    if (!keywordsUpper.has('EXPORTER')) {
      keywordLines.push('[EXPORTER] ai Lighting Compliance Tool v7.0');
    }
    
    // Add export timestamp
    if (!keywordsUpper.has('EXPORTDATE')) {
      keywordLines.push(`[EXPORTDATE] ${new Date().toISOString()}`);
    }
    
    // Add source file reference
    if (!keywordsUpper.has('SOURCEFILE') && state.currentFileName) {
      const sourceName = state.currentFileName.replace(/\.(ies|ldt|md)$/i, '');
      const sourceFormat = state.currentFileName.match(/\.ldt$/i) ? 'LDT' : 'IES';
      keywordLines.push(`[SOURCEFILE] ${sourceName} (${sourceFormat})`);
    }
    
    // Add resolution info
    if (!keywordsUpper.has('RESOLUTION')) {
      keywordLines.push('[RESOLUTION] 25 horizontal x 181 vertical angles (15deg x 1deg)');
    }
    
    // Add transformation details
    const tilt = Number(state.tiltAngle) || 0;
    const rotation = Number(state.horizontalRotationOffset) || 0;
    const modifications = [];
    
    if (Math.abs(tilt) > 0.001) {
      modifications.push(`Tilt ${formatNumber(tilt, 1)}deg`);
    }
    if (Math.abs(rotation) > 0.001) {
      modifications.push(`C0 Rotation ${formatNumber(rotation, 0)}deg`);
    }
    modifications.push('Bilinear Interpolated');
    
    if (!keywordsUpper.has('MODIFICATIONS')) {
      keywordLines.push(`[MODIFICATIONS] ${modifications.join(', ')}`);
    }
  }
  return keywordLines;
}

export function buildStandardizedIESContent({ includeMetadata = true } = {}) {
  const horizontalAngles = getHorizontalAnglesForExport();
  if (!horizontalAngles.length) {
    throw new Error('Horizontal angles are unavailable for export.');
  }
  const verticalAngles = EXPORT_VERTICAL_ANGLES;
  const candelaMatrix = sampleCandelaMatrix(horizontalAngles, verticalAngles);

  const numLamps = safeLuminaireNumber('Number of Lamps', 1);
  const lumensPerLamp = safeLuminaireNumber('Lumens per Lamp', 0);
  const candelaMultiplier = safeLuminaireNumber('Candela Multiplier', 1);
  const photometricType = safeLuminaireNumber('Photometric Type', 3);
  const unitsType = safeLuminaireNumber('Units Type', 1);
  const width = safeLuminaireNumber('Width (LP)', 0);
  const length = safeLuminaireNumber('Length (LR)', 0);
  const height = safeLuminaireNumber('Height', 0);
  const ballastFactor = safeLuminaireNumber('Ballast Factor', 1);
  const inputWatts = safeLuminaireNumber('Input Watts', 0);

  const headerLines = [
    'IESNA:LM-63-2002',
    ...gatherKeywordLines(includeMetadata),
    'TILT=NONE'
  ].filter(Boolean);

  const luminaireLine = [
    Math.round(numLamps).toString(),
    formatNumber(lumensPerLamp, 2),
    formatNumber(candelaMultiplier, 6),
    verticalAngles.length.toString(),
    horizontalAngles.length.toString(),
    Math.round(photometricType).toString(),
    Math.round(unitsType).toString(),
    formatNumber(width, 3),
    formatNumber(length, 3),
    formatNumber(height, 3)
  ].join(' ');

  const ballastLine = [
    formatNumber(ballastFactor, 6),
    formatNumber(1, 6),
    formatNumber(inputWatts, 2)
  ].join(' ');

  const verticalAngleLines = chunkValues(verticalAngles, formatAngle);
  const horizontalAngleLines = chunkValues(horizontalAngles, formatAngle);
  const candelaLines = candelaMatrix
    .map((row) => chunkValues(row, formatCandela))
    .join('\n');

  const content = [
    ...headerLines,
    luminaireLine,
    ballastLine,
    verticalAngleLines,
    horizontalAngleLines,
    candelaLines
  ].join('\n');

  return {
    content,
    horizontalAngles,
    verticalAngles,
    candelaMatrix
  };
}

export function downloadStandardizedIES({ includeMetadata = true } = {}) {
  const { content } = buildStandardizedIESContent({ includeMetadata });
  const fileName = deriveExportFileName();
  const blob = new Blob([`${content}\n`], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
    document.body.removeChild(link);
  }, 0);
  return fileName;
}

export function initIESExporter(buttonId = 'export-ies') {
  const button = document.getElementById(buttonId);
  if (!button) {
    console.warn(`IES exporter button "${buttonId}" not found in DOM.`);
    return;
  }
  button.addEventListener('click', () => {
    try {
      const fileName = downloadStandardizedIES();
      console.log(`Exported standardized IES file: ${fileName}`);
    } catch (err) {
      console.error('Failed to export standardized IES file', err);
      alert('Unable to export IES file. Please ensure a photometric dataset is loaded.');
    }
  });
}
