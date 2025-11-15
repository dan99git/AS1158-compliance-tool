// calculations/lli.js - LLI (Limitation of Luminous Intensity) calculations

import { state } from '../globals.js';
import { CandelaGrid, reaimCandela } from '../tiltCalculations.js';

// Reset LLI-related fields
function resetLLIFields() {
  console.log('Resetting LLI fields');
  
  // Helper function to reset an element's text content
  const resetElement = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = '-';
      // Reset class if it's a status element
      if (id.includes('status')) {
        element.className = '';
      }
    }
  };
  
  // Reset LLI values
  resetElement('lli-80-90-allowed');
  resetElement('lli-80-90-observed');
  resetElement('lli-80-90-status');
  resetElement('lli-90-allowed');
  resetElement('lli-90-observed');
  resetElement('lli-90-status');
  resetElement('lli-status');
}

// Calculate LLI (Limitation of Luminous Intensity)
// Accepts iesData object containing luminaireData, angles, candelaValues
export function calculateLLI(iesData) { 
  // Reset LLI fields first to clear any previous data
  resetLLIFields();

  // Check if iesData is provided
  if (!iesData || !iesData.luminaireData || !iesData.candelaValues || !iesData.verticalAngles || !iesData.horizontalAngles) {
      console.error("LLI Calculation Error: Missing or incomplete iesData parameter.");
      // Update UI elements to show '-' or error message
      const errorResult = {
          '80-90': { allowed: '-', observed: '-', status: 'Error' },
          '90': { allowed: '-', observed: '-', status: 'Error' },
          overallStatus: 'Error'
      };
      state.complianceResults.LLI = errorResult; // Store error state
      // Update UI elements to show '-' or error message
      document.getElementById('lli-80-90-allowed').textContent = '-';
      document.getElementById('lli-80-90-observed').textContent = '-';
      document.getElementById('lli-80-90-status').textContent = 'Error';
      document.getElementById('lli-80-90-status').className = 'non-compliant';
      document.getElementById('lli-90-allowed').textContent = '-';
      document.getElementById('lli-90-observed').textContent = '-';
      document.getElementById('lli-90-status').textContent = 'Error';
      document.getElementById('lli-90-status').className = 'non-compliant';
      document.getElementById('lli-status').textContent = 'Error';
      document.getElementById('lli-status').className = 'non-compliant';
      return; // Exit if data is missing
  }

  // Use luminaire data from the passed iesData
  const totalLumens = (iesData.luminaireData['Lumens per Lamp'] || 0) * (iesData.luminaireData['Number of Lamps'] || 0);
  const luminaireFlux = totalLumens;
  let criteria = {};

  // Determine criteria based on total luminous flux
  if (luminaireFlux <= 4000) {
    criteria = { '80-90': 720, '90': 300 };
  } else {
    criteria = { '80-90': (180 / 1000) * luminaireFlux, '90': (80 / 1000) * luminaireFlux };
  }

  // Special case for LATM applications
  const application = state.luminaireApplication || 'PA'; // Read global state for UI selection
  if (application === 'LATM') {
    // For 80-90°: Use the HIGHER of 2700 cd absolute and the flux-based limit
    criteria['80-90'] = Math.max(2700, (180 / 1000) * luminaireFlux);
    // The 90° criteria remains unchanged as per standard limits
  }

  // --- CIE Tilt Logic ---
  let max_I_80_90 = 0;
  let max_I_90 = 0;
  const tiltAngleT = state.tiltAngle || 0; // Get global tilt angle from state
  const multiplier = iesData.luminaireData['Candela Multiplier'] || 1;
  const scaledValues = (iesData.candelaValues || []).map(row => row.map(v => v * multiplier));
  const origGrid = new CandelaGrid(iesData.horizontalAngles, iesData.verticalAngles, scaledValues);
  const tiltedGrid = reaimCandela(origGrid, { tiltDeg: tiltAngleT, orientDeg: 0, rollDeg: 0 });

  // Sample observer-fixed ranges
  const sampleGammas = iesData.verticalAngles; // use available gammas for scanning
  sampleGammas.forEach((gamma, vIndex) => {
    if (gamma >= 80) {
      iesData.horizontalAngles.forEach((phi) => {
        const I = tiltedGrid.sampleBilinear(phi, gamma) || 0;
        if (gamma >= 80 && gamma < 90 && I > max_I_80_90) max_I_80_90 = I;
      });
    }
  });
  // For exactly 90°, use closest available gamma to 90
  let closest90 = 90;
  let minDiff = Infinity;
  sampleGammas.forEach((g) => { const d = Math.abs(g - 90); if (d < minDiff) { minDiff = d; closest90 = g; } });
  iesData.horizontalAngles.forEach((phi) => {
    const I = tiltedGrid.sampleBilinear(phi, closest90) || 0;
    if (I > max_I_90) max_I_90 = I;
  });
  // --- End CIE Tilt Logic ---

  // Determine compliance status for each angle range using the new max values
  const complianceStatus80_90 = max_I_80_90 <= criteria['80-90'] ? 'Compliant' : 'Non-Compliant';
  const complianceStatus90 = max_I_90 <= criteria['90'] ? 'Compliant' : 'Non-Compliant';

  // Overall compliance requires both ranges to be compliant
  const overallLLIStatus = (complianceStatus80_90 === 'Compliant' && complianceStatus90 === 'Compliant')
    ? 'Compliant'
    : 'Non-Compliant';

  // Store results in state
  state.complianceResults.LLI = {
    '80-90': {
      allowed: Math.round(criteria['80-90']),
      observed: Math.round(max_I_80_90), // Use new max value
      status: complianceStatus80_90
    },
    '90': {
      allowed: Math.round(criteria['90']),
      observed: Math.round(max_I_90), // Use new max value
      status: complianceStatus90
    },
    overallStatus: overallLLIStatus
  };

  // Update UI elements
  document.getElementById('lli-80-90-allowed').textContent = Math.round(criteria['80-90']);
  document.getElementById('lli-80-90-observed').textContent = Math.round(max_I_80_90); // Use new max value
  document.getElementById('lli-80-90-status').textContent = complianceStatus80_90;
  document.getElementById('lli-80-90-status').className = complianceStatus80_90 === 'Compliant' ? 'compliant' : 'non-compliant';

  document.getElementById('lli-90-allowed').textContent = Math.round(criteria['90']);
  document.getElementById('lli-90-observed').textContent = Math.round(max_I_90); // Use new max value
  document.getElementById('lli-90-status').textContent = complianceStatus90;
  document.getElementById('lli-90-status').className = complianceStatus90 === 'Compliant' ? 'compliant' : 'non-compliant';

  document.getElementById('lli-status').textContent = overallLLIStatus;
  document.getElementById('lli-status').className = overallLLIStatus === 'Compliant' ? 'compliant' : 'non-compliant';
}

// --- REMOVED OLD HELPER FUNCTIONS ---
// // Get maximum candela value in a specific angle range
// export function getMaxCandelaInRange(minAngle, maxAngle) { ... }
// // Get maximum candela value at a specific angle
// export function getMaxCandelaAtAngle(targetAngle) { ... }
