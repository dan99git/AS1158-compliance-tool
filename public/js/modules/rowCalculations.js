// rowCalculations.js - Calculations for individual table rows

import { state } from './globals.js';
import { CandelaGrid, reaimCandela } from './tiltCalculations.js';
import { calculateDGIP } from './calculations/dgip.js';

function findNearestIndex(arr = [], target) {
  if (!arr || arr.length === 0 || target === undefined || target === null) return -1;
  let closest = -1;
  let minDiff = Infinity;
  for (let i = 0; i < arr.length; i++) {
    const diff = Math.abs(arr[i] - target);
    if (diff < minDiff) {
      minDiff = diff;
      closest = i;
    }
  }
  return closest;
}

function sampleRawIntensity(iesData, multiplier, phiDeg, gammaDeg) {
  if (!iesData || !iesData.horizontalAngles || !iesData.verticalAngles || !iesData.candelaValues) return 0;
  const phi = ((phiDeg % 360) + 360) % 360;
  const gamma = Math.max(0, Math.min(180, gammaDeg));
  const hIdx = findNearestIndex(iesData.horizontalAngles, phi);
  const vIdx = findNearestIndex(iesData.verticalAngles, gamma);
  if (hIdx < 0 || vIdx < 0) return 0;
  const row = iesData.candelaValues[hIdx] || [];
  const value = row[vIdx];
  return Number.isFinite(value) ? value * multiplier : 0;
}

function buildRowIntensitySampler(iesData, multiplier, tiltDeg) {
  const horizontalAngles = iesData.horizontalAngles || [];
  const verticalAngles = iesData.verticalAngles || [];
  let tiltedGrid = null;

  try {
    const scaledValues = (iesData.candelaValues || []).map(row => row.map(v => (v || 0) * multiplier));
    const origGrid = new CandelaGrid(horizontalAngles, verticalAngles, scaledValues);
    tiltedGrid = reaimCandela(origGrid, { tiltDeg, orientDeg: 0, rollDeg: 0 });
  } catch (error) {
    console.warn('Row CandelaGrid initialization failed:', error);
  }

  return {
    sampleIntensity(phi, gamma) {
      if (tiltedGrid) {
        const value = tiltedGrid.sampleBilinear(phi, gamma);
        if (Number.isFinite(value)) return value;
      }
      return sampleRawIntensity(iesData, multiplier, phi, gamma);
    }
  };
}

// Calculate compliance for a specific row
export function calculateRowCompliance(rowIndex) {
  const row = state.specRows[rowIndex];
  const luminaireFile = row.luminaireFile;

  if (!luminaireFile || !state.loadedIESData[luminaireFile]) {
    console.warn(`IES data not loaded for file: ${luminaireFile} in row ${rowIndex}. Skipping calculation.`);
    row.complianceResults = {};
    return;
  }

  const iesData = state.loadedIESData[luminaireFile];

  if (!iesData.luminaireData || !iesData.candelaValues || iesData.candelaValues.length === 0) {
    console.warn(`Incomplete IES data for file: ${luminaireFile} in row ${rowIndex}. Skipping calculation.`);
    row.complianceResults = {};
    return;
  }

  const mountingHeight = parseFloat(row.mountingHeight) || 6.0;
  const widthLP = parseFloat(iesData.luminaireData['Width (LP)']) || 0;
  const lengthLR = parseFloat(iesData.luminaireData['Length (LR)']) || 0;
  const tiltValue = parseFloat(row.tilt || 0) || 0;

  const roundUp = num => Math.ceil(num / 0.005) * 0.005;
  const roundedLP = roundUp(widthLP);
  const roundedLR = roundUp(lengthLR);

  const multiplier = parseFloat(iesData.luminaireData['Candela Multiplier']) || 1;
  const { sampleIntensity } = buildRowIntensitySampler(iesData, multiplier, tiltValue);

  const horizontalAngles = iesData.horizontalAngles || [];
  const verticalAngles = iesData.verticalAngles || [];

  const dgipCalculation = calculateDGIP(iesData, {
    updateUI: false,
    tiltAngle: tiltValue,
    mountingHeight,
    application: row.category
  });
  const dgipResult = dgipCalculation?.result || null;
  const dgipDisplayLA = dgipResult
    ? (dgipResult.LAValid > 0 ? dgipResult.LAValid : dgipResult.LAAbsolute)
    : 0;
  const dgipDisplayIntensity = dgipResult
    ? (dgipResult.I_maxValid > 0 ? dgipResult.I_maxValid : dgipResult.I_maxAbsolute)
    : 0;
  const dgipDisplayCriticalAngle = dgipResult
    ? (dgipResult.criticalAngleValid || dgipResult.criticalAngleAbsolute)
    : 0;
  const dgipDisplayAdjustedAngle = dgipResult
    ? (dgipResult.criticalAdjustedAngleValid || dgipResult.criticalAdjustedAngleAbsolute)
    : 0;
  const dgipDisplayPhiAngle = dgipResult
    ? (dgipResult.maxPhiAngleValid || dgipResult.maxPhiAngleAbsolute)
    : 0;

  const totalLumens = (iesData.luminaireData['Lumens per Lamp'] || 0) * (iesData.luminaireData['Number of Lamps'] || 0);
  const luminaireFlux = totalLumens;
  
  // Determine criteria based on total luminous flux (AS/NZS 1158.3.1)
  let criteria = {};
  if (luminaireFlux <= 4000) {
    criteria = { '80-90': 720, '90': 300 };
  } else {
    criteria = { '80-90': (180 / 1000) * luminaireFlux, '90': (80 / 1000) * luminaireFlux };
  }
  
  // Special case for LATM applications (AS/NZS 1158.3.1 Table 3.2)
  if (row.category === 'LATMs, roundabouts, car parks') {
    // For 80-90°: Use the HIGHER of 2700 cd absolute and the flux-based limit
    criteria['80-90'] = Math.max(2700, (180 / 1000) * luminaireFlux);
    // The 90° criteria remains unchanged as per standard limits
  }

  let max_I_80_90 = 0;
  verticalAngles.forEach((gamma) => {
    if (gamma >= 80 && gamma < 90) {
      horizontalAngles.forEach((phi) => {
        const value = sampleIntensity(phi, gamma);
        if (value > max_I_80_90) {
          max_I_80_90 = value;
        }
      });
    }
  });

  let closest90 = 90;
  let minDiff90 = Infinity;
  verticalAngles.forEach((gamma) => {
    const diff = Math.abs(gamma - 90);
    if (diff < minDiff90) {
      minDiff90 = diff;
      closest90 = gamma;
    }
  });

  let max_I_90 = 0;
  horizontalAngles.forEach((phi) => {
    const value = sampleIntensity(phi, closest90);
    if (value > max_I_90) {
      max_I_90 = value;
    }
  });

  const complianceStatus80_90 = max_I_80_90 <= criteria['80-90'] ? 'Compliant' : 'Non-Compliant';
  const complianceStatus90 = max_I_90 <= criteria['90'] ? 'Compliant' : 'Non-Compliant';
  const overallLLIStatus = (complianceStatus80_90 === 'Compliant' && complianceStatus90 === 'Compliant') ? 'Compliant' : 'Non-Compliant';

  let upwardLumens = 0;
  let totalCalculatedLumens = 0;
  const dG = 5;
  const dC = 10;

  for (let gamma = 0; gamma <= 180; gamma += dG) {
    const Gnext = Math.min(180, gamma + dG);
    const Gmid = gamma + (Gnext - gamma) / 2;
    const dGr = (Gnext - gamma) * (Math.PI / 180);
    const sinG = Math.sin(Gmid * (Math.PI / 180));

    for (let phi = 0; phi < 360; phi += dC) {
      const Cnext = Math.min(360, phi + dC);
      const Cmid = phi + (Cnext - phi) / 2;
      const dCr = (Cnext - phi) * (Math.PI / 180);

      const I = sampleIntensity(Cmid, Gmid);
      const dOmega = dCr * dGr * sinG;
      const lumens = I * dOmega;
      totalCalculatedLumens += lumens;
      if (Gmid > 90) upwardLumens += lumens;
    }
  }

  const UWLR = totalCalculatedLumens > 0 ? (upwardLumens / totalCalculatedLumens) * 100 : 0;
  
  // Determine maxUWLR based on category (default to SSL as per AS/NZS 1158.3.1)
  let maxUWLR;
  if (row.category === 'LATMs, roundabouts, car parks') {
    maxUWLR = 1; // SSL for LATM
  } else if (row.category === 'Subcategories PR and PP') {
    maxUWLR = 1; // SSL for PR and PP
  } else if (row.category === 'Subcategories PA and PE') {
    maxUWLR = 3; // SSL for PA and PE
  } else {
    maxUWLR = 1; // Default to strictest (SSL)
  }
  
  const uwlrStatus = UWLR <= maxUWLR ? 'Compliant' : 'Non-Compliant';

  let intensity66 = 0;
  horizontalAngles.forEach((phi) => {
    const value = sampleIntensity(phi, 66);
    if (value > intensity66) intensity66 = value;
  });

  row.complianceResults = {
    DGIP: {
      value: dgipResult ? dgipResult.valueForCompliance : 0,
      valueValid: dgipResult ? dgipResult.valueValid : 0,
      valueAbsolute: dgipResult ? dgipResult.valueAbsolute : 0,
      valueForCompliance: dgipResult ? dgipResult.valueForCompliance : 0,
      max: dgipResult ? dgipResult.max : 0,
      status: dgipResult ? dgipResult.status : 'Error',
      mountingHeight,
      LA: dgipDisplayLA,
      I_max: Math.round(dgipDisplayIntensity),
      I_66: Math.round(intensity66),
      criticalAngle: dgipDisplayCriticalAngle,
      criticalAdjustedAngle: dgipDisplayAdjustedAngle,
      maxPhiAngle: dgipDisplayPhiAngle,
      category: row.category,
      validationParams: dgipResult ? dgipResult.validationParams : null
    },
    LLI: {
      '80-90': {
        allowed: Math.round(criteria['80-90']),
        observed: Math.round(max_I_80_90),
        status: complianceStatus80_90
      },
      '90': {
        allowed: Math.round(criteria['90']),
        observed: Math.round(max_I_90),
        status: complianceStatus90
      },
      overallStatus: overallLLIStatus
    },
    UWLR: {
      value: UWLR.toFixed(2),
      max: maxUWLR,
      status: uwlrStatus
    }
  };
}
