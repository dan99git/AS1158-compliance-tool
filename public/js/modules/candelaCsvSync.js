// Deprecated: candela CSV sync retained for reference only.
// The original implementation is commented out below to preserve context if reinstatement is needed.
/*
import { state } from './globals.js';
import { registerCandelaListener } from './dataDisplay.js';

let initialized = false;
let lastSignature = null;

function sampleValue(hIndex, vIndex, horizontalAngle, verticalAngle) {
  const activeGrid = state.tiltedCandelaGrid || state.originalCandelaGrid;
  if (activeGrid && typeof activeGrid.sampleBilinear === 'function') {
    try {
      const sampled = activeGrid.sampleBilinear(horizontalAngle, verticalAngle);
      if (Number.isFinite(sampled)) {
        return sampled;
      }
    } catch (error) {
      console.warn('Candela CSV sync sample error, falling back to stored values:', error);
    }
  }

  const column = Array.isArray(state.candelaValues) ? state.candelaValues[hIndex] : null;
  if (Array.isArray(column)) {
    const raw = column[vIndex];
    return Number.isFinite(raw) ? raw : null;
  }

  return null;
}

function buildPayload(currentState) {
  const horizontalAngles = Array.isArray(currentState.horizontalAngles)
    ? [...currentState.horizontalAngles]
    : [];
  const verticalAngles = Array.isArray(currentState.verticalAngles)
    ? [...currentState.verticalAngles]
    : [];

  if (!horizontalAngles.length || !verticalAngles.length) {
    return null;
  }

  const rows = verticalAngles.map((verticalAngle, vIndex) => (
    horizontalAngles.map((horizontalAngle, hIndex) => (
      sampleValue(hIndex, vIndex, horizontalAngle, verticalAngle)
    ))
  ));

  return { horizontalAngles, verticalAngles, rows };
}

export function initCandelaCsvSync() {
  if (initialized) {
    return;
  }
  initialized = true;

  registerCandelaListener((_, currentState) => {
    try {
      const payload = buildPayload(currentState);
      if (!payload) {
        return;
      }

      const signature = JSON.stringify(payload);
      if (signature === lastSignature) {
        return;
      }
      lastSignature = signature;

      fetch('/api/candela-csv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: signature
      }).catch((error) => {
        console.warn('Failed to sync candela CSV:', error);
      });
    } catch (error) {
      console.warn('Candela CSV sync error:', error);
    }
  });
}
*/

export function initCandelaCsvSync() {
  console.info('initCandelaCsvSync is deprecated and currently disabled.');
}
