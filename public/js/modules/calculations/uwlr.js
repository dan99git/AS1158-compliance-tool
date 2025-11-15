// calculations/uwlr.js - UWLR (Upward Waste Light Ratio) calculations

import { state } from '../globals.js';
import { CandelaGrid, reaimCandela } from '../tiltCalculations.js';
// Removed: import { getLuminaireApplication } from './index.js'; // Will read from state instead

// Reset UWLR-related fields
function resetUWLRFields() {
  console.log('Resetting UWLR fields');
  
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
  
  // Reset UWLR values
  resetElement('uwlr-value');
  resetElement('uwlr-max');
  resetElement('uwlr-status');
}

// Calculate UWLR (Upward Waste Light Ratio)
// Accepts iesData object containing luminaireData, angles, candelaValues
export function calculateUWLR(iesData) { 
  // Reset UWLR fields first to clear any previous data
  resetUWLRFields();

  // Check if iesData is provided
  if (!iesData || !iesData.luminaireData || !iesData.candelaValues || !iesData.verticalAngles || !iesData.horizontalAngles) {
    console.error("UWLR Calculation Error: Missing or incomplete iesData parameter.");
    // Update UI to show error or reset state
    // (Reset is handled by resetUWLRFields, maybe add specific error message to UI)
    state.complianceResults.UWLR = { value: '-', max: '-', status: 'Error' }; // Store error state
    document.getElementById('uwlr-value').textContent = '-';
    document.getElementById('uwlr-max').textContent = '-';
    document.getElementById('uwlr-status').textContent = 'Error';
    document.getElementById('uwlr-status').className = 'non-compliant';
    return; 
  }
  
  // Get application and light source type from global state (UI driven)
  const application = state.luminaireApplication || 'PA'; 
  const lightSourceType = state.lightSourceType || 'SSL'; 
  const tiltAngleT = state.tiltAngle || 0; // Use global tilt angle
  
  let upwardLumens = 0;
  let totalLumens = 0;

  // Build rotated grid and integrate on observer-fixed sphere
  const multiplier = iesData.luminaireData['Candela Multiplier'] || 1;
  const scaledValues = (iesData.candelaValues || []).map(row => row.map(v => v * multiplier));
  const origGrid = new CandelaGrid(iesData.horizontalAngles, iesData.verticalAngles, scaledValues);
  const tiltedGrid = reaimCandela(origGrid, { tiltDeg: tiltAngleT, orientDeg: 0, rollDeg: 0 });

  // Use coarse step integration for performance
  const dG = 5; // degrees
  const dC = 10; // degrees
  for (let gamma = 0; gamma <= 180; gamma += dG) {
    const Gmid = gamma + dG / 2;
    const dGr = (Math.min(180, gamma + dG) - gamma) * (Math.PI / 180);
    const sinG = Math.sin(Gmid * (Math.PI / 180));
    for (let phi = 0; phi < 360; phi += dC) {
      const Cmid = phi + dC / 2;
      const dCr = (Math.min(360, phi + dC) - phi) * (Math.PI / 180);
      const I = tiltedGrid.sampleBilinear(Cmid, Gmid) || 0;
      const dOmega = dCr * dGr * sinG;
      const lumens = I * dOmega;
      totalLumens += lumens;
      if (Gmid > 90) upwardLumens += lumens;
    }
  }
  
  // Calculate UWLR as percentage
  const UWLR = totalLumens > 0 ? (upwardLumens / totalLumens) * 100 : 0;
  
  // Determine maximum allowed UWLR based on application and light source type
  let maxUWLR;
  if (application === 'PR' || application === 'PP' || application === 'LATM') {
    // Local roads (PR and PP) and LATM (car parks, roundabouts)
    maxUWLR = lightSourceType === 'SSL' ? 1 : 4;
  } else if (application === 'PA') {
    // Public spaces (PA and PE)
    maxUWLR = lightSourceType === 'SSL' ? 3 : 5;
  } else {
    // Default to strictest requirements
    maxUWLR = lightSourceType === 'SSL' ? 1 : 4;
  }
  
  // Determine compliance status
  const complianceStatus = UWLR <= maxUWLR ? 'Compliant' : 'Non-Compliant';
  
  // Store results in state
  state.complianceResults.UWLR = {
    value: UWLR.toFixed(2),
    max: maxUWLR,
    status: complianceStatus
  };
  
  // Update UI elements
  document.getElementById('uwlr-value').textContent = UWLR.toFixed(2);
  document.getElementById('uwlr-max').textContent = maxUWLR;
  document.getElementById('uwlr-status').textContent = complianceStatus;
  document.getElementById('uwlr-status').className = complianceStatus === 'Compliant' ? 'compliant' : 'non-compliant';
}
