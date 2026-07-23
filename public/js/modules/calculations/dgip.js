// calculations/dgip.js - DGIP calculations

import { state } from '../globals.js';
import { CandelaGrid, reaimCandela } from '../tiltCalculations.js';


// Reset DGIP-related fields
function resetDGIPFields() {
  console.log('Resetting DGIP fields');
  
  // Helper function to reset an element's text content
  const resetElement = (id) => {
    const element = document.getElementById(id);
    if (element) element.textContent = '-';
  };
  
  // Reset main DGIP values
  resetElement('dgip-value');
  resetElement('dgip-max');
  resetElement('dgip-status');
  
  // Reset formula components
  resetElement('dgip-lr');
  resetElement('dgip-lp');
  resetElement('dgip-la');
  resetElement('dgip-imax');
  
  // Reset DGIP max details
  resetElement('dgip-max-c-angle');
  resetElement('dgip-max-g-angle');
  resetElement('dgip-max-intensity');
  resetElement('dgip-max-projected-area');
  
  // Reset critical angle display if element exists
  resetElement('dgip-critical-angle');
  resetElement('dgip-adjusted-angle');
}

// Calculate DGIP (Discomfort Glare Index for Pedestrians)
// Accepts iesData object containing luminaireData, angles, candelaValues
export function calculateDGIP(iesData, options = {}) { 
  const {
    updateUI = true,
    tiltAngle = state.tiltAngle || 0,
    mountingHeight: explicitMountingHeight = null,
    mountingHeightOption = state.mountingHeightOption || 'below',
    application: applicationInput = state.luminaireApplication || 'PA',
    evaluationHorizontalAngles = null
  } = options;

  // Reset DGIP fields first to clear any previous data
  if (updateUI) {
    resetDGIPFields();
  }

  // Initialize validation variables at function scope
  let isValidForMaxDGIP = false;
  
  // Check if iesData is provided
  if (!iesData || !iesData.luminaireData || !iesData.candelaValues || !iesData.verticalAngles || !iesData.horizontalAngles) {
    console.error("DGIP Calculation Error: Missing or incomplete iesData parameter.");
    // Update UI to show error or reset state
    // (Reset is handled by resetDGIPFields, maybe add specific error message to UI)
    return; 
  }

  // Get mounting height and application from global state (these are UI driven)
  const mountingHeight = Number.isFinite(explicitMountingHeight)
    ? explicitMountingHeight
    : (mountingHeightOption === 'below' ? 5.999 : 6);
  const normalizeApplication = (value) => {
    const text = String(value || '').toUpperCase();
    if (text.includes('PR') || text.includes('PP')) return 'PR';
    if (text.includes('LATM') || text.includes('ROUNDABOUT') || text.includes('CAR PARK')) return 'LATM';
    if (text.includes('PA') || text.includes('PE')) return 'PA';
    return value || 'PA';
  };
  const application = normalizeApplication(applicationInput); 
  const tiltAngleT = tiltAngle; // Use explicit row/main tilt angle

  // Log for debugging
  console.log('Calculating DGIP with mounting height:', mountingHeight, ' Tilt:', tiltAngleT);
  
  // Use dimensions from the passed iesData
  const widthLP = parseFloat(iesData.luminaireData['Width (LP)']) || 0;
  const lengthLR = parseFloat(iesData.luminaireData['Length (LR)']) || 0;
  const roundUp = num => Math.ceil(num / 0.005) * 0.005;
  const roundedLP = roundUp(widthLP);
  const roundedLR = roundUp(lengthLR);
  const tiltDirectionPhi0 = 0; // Keep original for analysis
  
  // Initialize variables to track maximum DGIP
  let maxDGIP = 0;
  let maxIntensity = 0;
  let criticalAngle = 0;
  let criticalAdjustedAngle = 0;
  let criticalLA = 0;
  let maxPhiAngle = 0;
  
  // Initialize calculation counter and steps array
  let dgipCalculationCount = 0;
  const calculationSteps = [];
  
  // Step 2: Define Evaluation Ranges (use 65-85 degrees for gamma)
  const verticalAnglesGamma = Array.from({ length: 21 }, (_, i) => 65 + i); 
  const horizontalAnglesPhiRaw = (Array.isArray(evaluationHorizontalAngles) && evaluationHorizontalAngles.length)
    ? evaluationHorizontalAngles
    : (Array.isArray(iesData.horizontalAngles) ? iesData.horizontalAngles : []);

  const normalizeAngle = (angle) => ((angle % 360) + 360) % 360;
  const isForwardHemisphere = (angle, reference = 0) => {
    const relative = normalizeAngle(angle - reference);
    return relative <= 90 || relative >= 270;
  };

  let horizontalAnglesPhi = horizontalAnglesPhiRaw;
  let filteredHorizontalAngles = [];

  if (tiltAngleT !== 0) {
    filteredHorizontalAngles = horizontalAnglesPhiRaw.filter((angle) => isForwardHemisphere(angle, 0));
    horizontalAnglesPhi = filteredHorizontalAngles;

    if (!horizontalAnglesPhi.length && horizontalAnglesPhiRaw.length) {
      console.warn('DGIP: No horizontal angles within forward hemisphere (C270–C90); falling back to full horizontal set.');
      horizontalAnglesPhi = horizontalAnglesPhiRaw;
    }
  }

  const dgipHorizontalFilterInfo = {
    usingFilteredRange: tiltAngleT !== 0 && Boolean(filteredHorizontalAngles.length),
    applied: tiltAngleT !== 0 && filteredHorizontalAngles.length > 0 && filteredHorizontalAngles.length < horizontalAnglesPhiRaw.length,
    fallbackToFullSet: tiltAngleT === 0 || (tiltAngleT !== 0 && !filteredHorizontalAngles.length),
    usedAnglesCount: horizontalAnglesPhi.length,
    totalAvailable: horizontalAnglesPhiRaw.length,
    forwardSectorDescription: tiltAngleT !== 0 ? 'C270–C90 (±90° around C0)' : 'All azimuths (0° tilt)'
  };
  
  // Build rotated candela grid using CIE tilt algorithm
  const multiplier = iesData.luminaireData['Candela Multiplier'] || 1;
  const scaledValues = (iesData.candelaValues || []).map(row => row.map(v => v * multiplier));
  const origGrid = new CandelaGrid(iesData.horizontalAngles, iesData.verticalAngles, scaledValues);
  const tiltedGrid = reaimCandela(origGrid, { tiltDeg: tiltAngleT, orientDeg: 0, rollDeg: 0 });
  
  // Build baseline (untilted) grid for intensity comparison
  const baselineGrid = new CandelaGrid(iesData.horizontalAngles, iesData.verticalAngles, scaledValues);
  
  // Intensity uplift validation parameters (configurable, adjusted for tilt magnitude)
  const INTENSITY_UPLIFT_ALPHA = Math.max(0.03, 0.07 * (tiltAngleT / 15)); // Scale requirement with tilt angle
  const INTENSITY_GAIN_MIN = Math.max(5, 10 * (tiltAngleT / 15));        // Scale minimum gain with tilt
  const INTENSITY_MIN = Math.max(40, 0.015 * Math.max(...scaledValues.flat())); // Dynamic signal floor
  const AREA_MIN = 0.001;               // Reduced to 0.001 m² for better coverage
  const FORWARD_HEMISPHERE_ENABLED = tiltAngleT !== 0; // Enforce hemisphere validation only when tilted
  
  // Tracking variables for dual reporting
  let maxDGIPValid = 0;      // Maximum DGIP meeting all validation criteria
  let maxDGIPAbsolute = 0;   // Maximum DGIP regardless of validation
  let maxIntensityValid = 0;
  let maxIntensityAbsolute = 0;
  let criticalAngleValid = 0;
  let criticalAngleAbsolute = 0;
  let criticalAdjustedAngleValid = 0;
  let criticalAdjustedAngleAbsolute = 0;
  let criticalLAValid = 0;
  let criticalLAAbsolute = 0;
  let maxPhiAngleValid = 0;
  let maxPhiAngleAbsolute = 0;
  
  // Step 4: Loop Over Vertical Angles (65-85 range)  
  for (const gamma of verticalAnglesGamma) {
    // Using rotated grid: intensity is sampled at observer-fixed (phi, gamma)
    // Step 5: Loop Over Horizontal Angles
    for (const phi of horizontalAnglesPhi) {
      
      // Increment calculation counter
      dgipCalculationCount++;
      
      // For reporting only
      const directionFactor = Math.cos((phi - tiltDirectionPhi0) * Math.PI / 180);
      const gammaEff = gamma - (tiltAngleT * directionFactor);

      let calculationDetail = {}; // Object to store details for each calculation
      calculationDetail.gamma = gamma;
      calculationDetail.phi = phi;
      calculationDetail.gammaEff = gammaEff;
      calculationDetail.directionFactor = directionFactor;
      calculationDetail.tiltEffect = tiltAngleT * directionFactor;
      
      // Step 6: Calculate Projected Luminous Area (AL) with proper tilt formula
      const sinT = Math.sin(tiltAngleT * Math.PI / 180);
      const cosT = Math.cos(tiltAngleT * Math.PI / 180);
      const sinGamma = Math.sin(gamma * Math.PI / 180);
      const cosGamma = Math.cos(gamma * Math.PI / 180);
      const cosPhiPhi0 = Math.cos((phi - tiltDirectionPhi0) * Math.PI / 180);
      let AL = roundedLR * roundedLP * Math.abs(sinT * sinGamma * cosPhiPhi0 + cosT * cosGamma);
      
      calculationDetail.AL = AL;
      
      // Step 7: Retrieve Intensity from tilted and baseline grids
      const intensityTilted = tiltedGrid.sampleBilinear(phi, gamma) || 0;
      const intensityBaseline = baselineGrid.sampleBilinear(phi, gamma) || 0;
      
      calculationDetail.intensityTilted = intensityTilted;
      calculationDetail.intensityBaseline = intensityBaseline;
      
      // Calculate DGIP for this angle combination
      let dgipValue = 0;
      if (AL > 0.00001) { // Prevent division by very small numbers
        dgipValue = intensityTilted / Math.sqrt(AL);
      } else {
        dgipValue = 0;
        console.warn(`Very small projected area detected: ${AL.toExponential(6)} m² at γ=${gamma}°, φ=${phi}°`);
      }
      calculationDetail.dgipValue = dgipValue;
      
      // Prevent unreasonable DGIP values from corrupting results
      const MAX_REASONABLE_DGIP = 1000000; // 1M DGIP limit
      if (dgipValue > MAX_REASONABLE_DGIP) {
        console.warn(`Capping extremely high DGIP: ${dgipValue.toFixed(0)} -> ${MAX_REASONABLE_DGIP} at γ=${gamma}°, φ=${phi}°`);
        dgipValue = MAX_REASONABLE_DGIP;
        calculationDetail.dgipValue = dgipValue;
      }
      
      // Intensity Uplift Validation Gates
      const intensityUpliftRatio = intensityBaseline > 0 ? intensityTilted / intensityBaseline : 0;
      const intensityGain = intensityTilted - intensityBaseline;
      const forwardHemisphere = FORWARD_HEMISPHERE_ENABLED ? 
        isForwardHemisphere(phi, tiltDirectionPhi0) : true;
      
      // Declare validation variables outside if/else for scope access
      let passesIntensityUplift = false, passesSignalFloor = false, passesAreaFloor = false, 
          passesHemisphere = false, isProblematicAngle = false;
      
      // Gate validations - FOR 0° TILT, BYPASS ALL VALIDATION GATES
      if (tiltAngleT === 0) {
        // For 0° tilt, only exclude true zeros/invalid data
        const passesBasicCheck = intensityTilted > 0 && AL > 0.00001 && !isNaN(intensityTilted) && !isNaN(AL);
        
  passesIntensityUplift = true; // Always pass uplift for 0° tilt
  passesSignalFloor = passesBasicCheck;
  passesAreaFloor = passesBasicCheck;
  passesHemisphere = true;
  isProblematicAngle = false;
  isValidForMaxDGIP = passesBasicCheck;
      } else {
        // Original validation logic for tilted cases
        passesIntensityUplift = 
          (intensityTilted >= intensityBaseline * (1 + INTENSITY_UPLIFT_ALPHA) && intensityGain >= INTENSITY_GAIN_MIN);
        passesSignalFloor = intensityTilted >= INTENSITY_MIN;
        passesAreaFloor = AL >= AREA_MIN;
  passesHemisphere = forwardHemisphere;
        
        // Additional exclusion for extreme angles with small areas (the problematic cases)
        isProblematicAngle = (intensityUpliftRatio <= 0.90) && gamma >= 80 && AL < 0.002;
        
        isValidForMaxDGIP = passesIntensityUplift && passesSignalFloor && 
                           passesAreaFloor && passesHemisphere && !isProblematicAngle;
      }
      
      // Store validation details (now accessible for both cases)
      calculationDetail.intensityUpliftRatio = intensityUpliftRatio;
      calculationDetail.intensityGain = intensityGain;
      calculationDetail.passesIntensityUplift = passesIntensityUplift;
      calculationDetail.passesSignalFloor = passesSignalFloor;
      calculationDetail.passesAreaFloor = passesAreaFloor;
      calculationDetail.passesHemisphere = passesHemisphere;
      calculationDetail.isProblematicAngle = isProblematicAngle;
      calculationDetail.isValidForMaxDGIP = isValidForMaxDGIP;
      
      // Track absolute maximum (no validation) but with reasonable limits
      if (dgipValue > maxDGIPAbsolute && dgipValue <= MAX_REASONABLE_DGIP && AL > 0.00001) {
        maxDGIPAbsolute = dgipValue;
        maxIntensityAbsolute = intensityTilted;
        criticalAngleAbsolute = gamma;
        criticalAdjustedAngleAbsolute = gammaEff;
        criticalLAAbsolute = AL;
        maxPhiAngleAbsolute = phi;
      }
      
      // Track valid maximum (with validation gates)
      if (isValidForMaxDGIP && dgipValue > maxDGIPValid) {
        maxDGIPValid = dgipValue;
        maxIntensityValid = intensityTilted;
        criticalAngleValid = gamma;
        criticalAdjustedAngleValid = gammaEff;
        criticalLAValid = AL;
        maxPhiAngleValid = phi;
      }
      
      // Store calculation details
      calculationSteps.push(calculationDetail);
    }
  }
  
  // Determine compliance threshold based on mounting height and application
  let DGIPmax;
  if (application === 'PA' || application === 'LATM') {
    // DG Class 1
    DGIPmax = mountingHeight < 6 ? 42000 : 50000;
  } else if (application === 'PR' || application === 'PP') {
    // DG Class 2
    DGIPmax = mountingHeight < 6 ? 35000 : 40000;
  } else {
    // Default to strictest requirements (DG Class 2)
    DGIPmax = mountingHeight < 6 ? 35000 : 40000;
  }
  
  // Use valid DGIP for compliance assessment with better fallback logic
  let dgipForCompliance = 0;
  
  if (maxDGIPValid > 0) {
    // Use valid maximum if available
    dgipForCompliance = maxDGIPValid;
  } else if (tiltAngleT > 0) {
    // For tilted cases with no valid results, find best reasonable alternative
    // Look for maximum DGIP in forward hemisphere with reasonable area
    let bestAlternative = 0;
    let bestAlternativeDetails = {};
    
    for (const step of calculationSteps) {
  const isForwardHemisphereAlt = FORWARD_HEMISPHERE_ENABLED ? isForwardHemisphere(step.phi, tiltDirectionPhi0) : true;
      const hasReasonableArea = step.AL >= 0.001; // 1mm² minimum
      const isReasonableDGIP = step.dgipValue <= 100000; // Reasonable upper limit
      
      if (isForwardHemisphereAlt && hasReasonableArea && isReasonableDGIP && step.dgipValue > bestAlternative) {
        bestAlternative = step.dgipValue;
        bestAlternativeDetails = step;
      }
    }
    
    if (bestAlternative > 0) {
      dgipForCompliance = bestAlternative;
      // Update display values to match the alternative
      maxDGIPAbsolute = bestAlternative;
      maxIntensityAbsolute = bestAlternativeDetails.intensityTilted;
      criticalAngleAbsolute = bestAlternativeDetails.gamma;
      criticalAdjustedAngleAbsolute = bestAlternativeDetails.gammaEff;
      criticalLAAbsolute = bestAlternativeDetails.AL;
      maxPhiAngleAbsolute = bestAlternativeDetails.phi;
    } else {
      dgipForCompliance = maxDGIPAbsolute;
    }
  } else {
    // For untilted cases, use absolute maximum
    dgipForCompliance = maxDGIPAbsolute;
  }
  
  const complianceStatus = dgipForCompliance <= DGIPmax ? 'Compliant' : 'Non-Compliant';
  
  // Store results with both valid and absolute values
  const dgipResult = {
    valueValid: Math.round(maxDGIPValid),
    valueAbsolute: Math.round(maxDGIPAbsolute),
    valueForCompliance: Math.round(dgipForCompliance),
    max: DGIPmax,
    status: complianceStatus,
    mountingHeight: mountingHeight,
    LAValid: criticalLAValid,
    LAAbsolute: criticalLAAbsolute,
    I_maxValid: maxIntensityValid,
    I_maxAbsolute: maxIntensityAbsolute,
    criticalAngleValid: criticalAngleValid,
    criticalAngleAbsolute: criticalAngleAbsolute,
    criticalAdjustedAngleValid: criticalAdjustedAngleValid,
    criticalAdjustedAngleAbsolute: criticalAdjustedAngleAbsolute,
    maxPhiAngleValid: maxPhiAngleValid,
    maxPhiAngleAbsolute: maxPhiAngleAbsolute,
    validationParams: {
      intensityUpliftAlpha: INTENSITY_UPLIFT_ALPHA,
      intensityGainMin: INTENSITY_GAIN_MIN,
      intensityMin: INTENSITY_MIN,
      areaMin: AREA_MIN,
      forwardHemisphereEnabled: FORWARD_HEMISPHERE_ENABLED
    }
  };

  if (!updateUI) {
    return {
      result: dgipResult,
      calculationSteps,
      calculationCount: dgipCalculationCount,
      filterInfo: dgipHorizontalFilterInfo
    };
  }

  state.complianceResults.DGIP = dgipResult;
  state.dgipCalculationCount = dgipCalculationCount;
  state.calculationSteps = calculationSteps;
  state.dgipHorizontalFilterInfo = dgipHorizontalFilterInfo;
  
  // Update UI - with null checks to handle cases where elements might not be found
  const updateElement = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };
  
  // Log for debugging
  console.log('DGIP calculation results:', {
    maxDGIPValid: Math.round(maxDGIPValid),
    maxDGIPAbsolute: Math.round(maxDGIPAbsolute),
    dgipForCompliance: Math.round(dgipForCompliance),
    DGIPmax,
    complianceStatus,
    roundedLR,
    roundedLP,
    validationEnabled: maxDGIPValid > 0
  });
  
  // Update main DGIP values - show valid DGIP if available, otherwise absolute
  const displayValue = maxDGIPValid > 0 ? Math.round(maxDGIPValid) : Math.round(maxDGIPAbsolute);
  updateElement('dgip-value', displayValue);
  updateElement('dgip-max', DGIPmax);
  updateElement('dgip-status', complianceStatus);
  
  // Update status class if element exists
  const statusElement = document.getElementById('dgip-status');
  if (statusElement) {
    statusElement.className = complianceStatus === 'Compliant' ? 'compliant' : 'non-compliant';
  }
  
  // Update formula components - use valid values if available, but ensure we have meaningful data
  updateElement('dgip-lr', roundedLR.toFixed(3));
  updateElement('dgip-lp', roundedLP.toFixed(3));
  
  // Calculate base LA (simple rectangular area, no tilt)
  const LA_base = roundedLR * roundedLP;
  updateElement('dgip-la-base', LA_base.toFixed(4));
  
  // Calculate projected areas at 65° and 85° to show tilt effect
  // Note: tiltAngleT already declared at top of function (line 60)
  
  // At 65° observation angle
  const gamma65 = 65;
  const phi65 = maxPhiAngleAbsolute || 0; // Use worst-case C-plane
  const sinT = Math.sin(tiltAngleT * Math.PI / 180);
  const cosT = Math.cos(tiltAngleT * Math.PI / 180);
  const sinGamma65 = Math.sin(gamma65 * Math.PI / 180);
  const cosGamma65 = Math.cos(gamma65 * Math.PI / 180);
  const cosPhiPhi0_65 = Math.cos((phi65 - tiltDirectionPhi0) * Math.PI / 180);
  const LA_65 = roundedLR * roundedLP * Math.abs(sinT * sinGamma65 * cosPhiPhi0_65 + cosT * cosGamma65);
  
  // Effective angle at 65° (accounting for tilt direction)
  const directionFactor65 = Math.cos((phi65 - tiltDirectionPhi0) * Math.PI / 180);
  const effectiveAngle65 = gamma65 - (tiltAngleT * directionFactor65);
  
  updateElement('dgip-angle-65', effectiveAngle65.toFixed(1) + '°');
  updateElement('dgip-la-65', LA_65.toFixed(4));
  
  // At 85° observation angle
  const gamma85 = 85;
  const phi85 = maxPhiAngleAbsolute || 0;
  const sinGamma85 = Math.sin(gamma85 * Math.PI / 180);
  const cosGamma85 = Math.cos(gamma85 * Math.PI / 180);
  const cosPhiPhi0_85 = Math.cos((phi85 - tiltDirectionPhi0) * Math.PI / 180);
  const LA_85 = roundedLR * roundedLP * Math.abs(sinT * sinGamma85 * cosPhiPhi0_85 + cosT * cosGamma85);
  
  const directionFactor85 = Math.cos((phi85 - tiltDirectionPhi0) * Math.PI / 180);
  const effectiveAngle85 = gamma85 - (tiltAngleT * directionFactor85);
  
  updateElement('dgip-angle-85', effectiveAngle85.toFixed(1) + '°');
  updateElement('dgip-la-85', LA_85.toFixed(4));
  
  // For display, prioritize valid values but fallback gracefully
  let displayLA = criticalLAAbsolute; // Always use absolute as fallback
  let displayIntensity = maxIntensityAbsolute;
  
  // Only use valid values if they exist and are meaningful
  if (maxDGIPValid > 0 && criticalLAValid > 0) {
    displayLA = criticalLAValid;
    displayIntensity = maxIntensityValid;
  }
  
  updateElement('dgip-la', displayLA.toFixed(4));
  updateElement('dgip-imax', Math.round(displayIntensity));
  
  // Update DGIP max details table - use valid values if available, but ensure we have meaningful data
  let displayPhiAngle = maxPhiAngleAbsolute;
  let displayCriticalAngle = criticalAngleAbsolute;
  
  // Only use valid values if they exist and are meaningful
  if (maxDGIPValid > 0 && criticalLAValid > 0) {
    displayPhiAngle = maxPhiAngleValid;
    displayCriticalAngle = criticalAngleValid;
  }
  
  updateElement('dgip-max-c-angle', displayPhiAngle);
  updateElement('dgip-max-g-angle', displayCriticalAngle);
  updateElement('dgip-max-intensity', Math.round(displayIntensity));
  updateElement('dgip-max-projected-area', displayLA.toFixed(4));
  
  // Update critical angle display if element exists
  if (document.getElementById('dgip-critical-angle')) {
    const displayAdjustedAngle = maxDGIPValid > 0 ? criticalAdjustedAngleValid : criticalAdjustedAngleAbsolute;
    document.getElementById('dgip-critical-angle').textContent = displayCriticalAngle + '°';
    document.getElementById('dgip-adjusted-angle').textContent = displayAdjustedAngle.toFixed(1) + '°';
  }
  
  // Update intensity validation summary in UI
  updateElement('dgip-value-valid', maxDGIPValid > 0 ? Math.round(maxDGIPValid).toLocaleString() : 'N/A');
  updateElement('dgip-value-absolute', Math.round(maxDGIPAbsolute).toLocaleString());
  updateElement('dgip-value-compliance', Math.round(dgipForCompliance).toLocaleString());
  
  // Update validation summary visibility
  const validationSummary = document.getElementById('dgip-validation-summary');
  if (validationSummary) {
    validationSummary.style.display = tiltAngleT > 0 ? 'block' : 'none';
  }
  
  // Display calculation details
  displayDGIPCalculationTable(state.calculationSteps);
  
}

// Function to display DGIP calculation details
function displayDGIPCalculationTable(calculationSteps) {
  // Log for debugging
  console.log('Displaying DGIP calculation table with', calculationSteps.length, 'steps');
  
  const stepsContainer = document.getElementById('dgip-calculation-steps');
  if (!stepsContainer) {
    console.log('Element with ID "dgip-calculation-steps" not found - skipping table display');
    return;
  }
  
  try {
  stepsContainer.innerHTML = '';

  const filterInfo = state.dgipHorizontalFilterInfo || {};

  const table = document.createElement('table');
    table.className = 'compliance-table calculation-table';

    // Create table header
    let headerRow = table.insertRow();
    let headers = [
      'Vertical Angle (deg)',
      'Horizontal Angle (deg)',
      'Projected Area A_L (m²)',
      'I_Tilted (cd)',
      'I_Baseline (cd)',
      'Intensity Ratio',
      'DGIP = I / √(A_L)',
      'Validation Status'
    ];
    headers.forEach(headerText => {
      let header = document.createElement('th');
      header.textContent = headerText;
      headerRow.appendChild(header);
    });

    // Create table rows for each calculation step
    calculationSteps.forEach(step => {
      let row = table.insertRow();
      
      // Vertical Angle (deg)
      let cellGamma = row.insertCell();
      cellGamma.textContent = step.gamma;
      
      // Horizontal Angle (deg)
      let cellPhi = row.insertCell();
      cellPhi.textContent = step.phi;
      
      // Projected Area A_L
      let cellAL = row.insertCell();
      if (step.AL < 0.0001) {
        cellAL.textContent = '<0.0001';
        cellAL.style.fontStyle = 'italic';
        cellAL.style.color = '#888';
      } else {
        cellAL.textContent = step.AL.toFixed(4);
      }
      
      // I_Tilted
      let cellIntensityTilted = row.insertCell();
      cellIntensityTilted.textContent = step.intensityTilted.toFixed(1);
      
      // I_Baseline
      let cellIntensityBaseline = row.insertCell();
      cellIntensityBaseline.textContent = step.intensityBaseline.toFixed(1);
      
      // Intensity Ratio
      let cellRatio = row.insertCell();
      if (step.intensityBaseline > 0) {
        const ratio = step.intensityUpliftRatio;
        cellRatio.textContent = ratio.toFixed(2);
        // Color code based on uplift requirement
        if (ratio >= 1.07) { // Meets 7% uplift
          cellRatio.style.color = '#28a745'; // Green
          cellRatio.style.fontWeight = 'bold';
        } else if (ratio >= 1.0) {
          cellRatio.style.color = '#ffc107'; // Yellow
        } else {
          cellRatio.style.color = '#dc3545'; // Red
        }
      } else {
        cellRatio.textContent = 'N/A';
        cellRatio.style.color = '#888';
      }
      
      // DGIP
      let cellDGIP = row.insertCell();
      if (step.dgipValue > 500000) {
        cellDGIP.textContent = `${step.dgipValue.toFixed(0)}*`;
        cellDGIP.style.color = '#ff6600';
        cellDGIP.title = 'High DGIP value - may indicate edge case geometry';
      } else {
        cellDGIP.textContent = step.dgipValue.toFixed(2);
      }
      
      // Validation Status
      let cellStatus = row.insertCell();
      if (step.isValidForMaxDGIP) {
        cellStatus.textContent = 'VALID';
        cellStatus.style.color = '#28a745';
        cellStatus.style.fontWeight = 'bold';
        // Highlight the row if this is a valid maximum contributor
        if (step.dgipValue > 0 && step.dgipValue === Math.max(...calculationSteps.filter(s => s.isValidForMaxDGIP).map(s => s.dgipValue))) {
          row.style.backgroundColor = '#d4f6d4';
        }
      } else {
        const reasons = [];
        if (!step.passesIntensityUplift) reasons.push('No intensity uplift');
        if (!step.passesSignalFloor) reasons.push('Low signal');
        if (!step.passesAreaFloor) reasons.push('Small area');
        if (!step.passesHemisphere) reasons.push('Rear hemisphere');
        if (step.isProblematicAngle) reasons.push('Intensity decrease + small area');
        
        cellStatus.textContent = 'EXCLUDED';
        cellStatus.style.color = '#dc3545';
        cellStatus.style.fontStyle = 'italic';
        cellStatus.title = reasons.join(', ');
        row.style.backgroundColor = '#f8f9fa';
      }
    });

    stepsContainer.appendChild(table);
    
    // Add comprehensive validation summary
    const summaryDiv = document.createElement('div');
    summaryDiv.className = 'dgip-validation-summary';
    summaryDiv.style.cssText = 'background: #f8f9fa; border-radius: 8px; padding: 15px; margin-top: 15px; border-left: 4px solid #007bff;';
    
    const validationResults = state.complianceResults.DGIP;
    summaryDiv.innerHTML = `
      <h4 style="margin: 0 0 10px 0; color: #007bff;">Intensity Uplift Validation Results</h4>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 15px;">
        <div>
          <h5 style="margin: 0 0 8px 0;">Maximum DGIP Values</h5>
          <p style="margin: 5px 0;"><strong>Valid Maximum:</strong> ${validationResults.valueValid.toLocaleString()} 
            ${validationResults.valueValid > 0 ? '<span style="color: #28a745;">✓</span>' : '<span style="color: #6c757d;">N/A</span>'}</p>
          <p style="margin: 5px 0;"><strong>Absolute Maximum:</strong> ${validationResults.valueAbsolute.toLocaleString()}</p>
          <p style="margin: 5px 0;"><strong>Used for Compliance:</strong> ${validationResults.valueForCompliance.toLocaleString()} 
            <span style="color: ${validationResults.status === 'Compliant' ? '#28a745' : '#dc3545'};">${validationResults.status}</span></p>
        </div>
        <div>
          <h5 style="margin: 0 0 8px 0;">Validation Parameters</h5>
          <p style="margin: 3px 0; font-size: 14px;">• Intensity uplift threshold: ${(validationResults.validationParams.intensityUpliftAlpha * 100).toFixed(1)}%</p>
          <p style="margin: 3px 0; font-size: 14px;">• Minimum intensity gain: ${validationResults.validationParams.intensityGainMin} cd</p>
          <p style="margin: 3px 0; font-size: 14px;">• Signal floor: ${validationResults.validationParams.intensityMin.toFixed(1)} cd</p>
          <p style="margin: 3px 0; font-size: 14px;">• Area threshold: ${validationResults.validationParams.areaMin.toFixed(3)} m²</p>
          <p style="margin: 3px 0; font-size: 14px;">• Forward hemisphere: ${validationResults.validationParams.forwardHemisphereEnabled ? 'Enabled' : 'Disabled'}</p>
        </div>
      </div>
    `;
    stepsContainer.appendChild(summaryDiv);
    
    // Add explanation note
    const noteDiv = document.createElement('div');
    noteDiv.className = 'calculation-note';
    const filterMessage = filterInfo.usingFilteredRange
      ? `Horizontal angles limited to ${filterInfo.forwardSectorDescription} (evaluated ${filterInfo.usedAnglesCount} of ${filterInfo.totalAvailable}).`
      : 'Horizontal angles evaluated across full azimuth set.';
    noteDiv.innerHTML = `
      <p><small>
        <strong>Validation Legend:</strong> 
        <span style="color: #28a745; font-weight: bold;">VALID</span> = Meets all criteria for compliance assessment | 
        <span style="color: #dc3545; font-style: italic;">EXCLUDED</span> = Fails validation gates (hover for details)
        <br><strong>Intensity Ratio Colors:</strong> 
        <span style="color: #28a745; font-weight: bold;">Green ≥1.07</span> (passes uplift) | 
        <span style="color: #ffc107;">Yellow ≥1.00</span> (neutral) | 
        <span style="color: #dc3545;">Red &lt;1.00</span> (decreases)
        <br><strong>Horizontal Range:</strong> ${filterMessage}
        <br><strong>Methodology:</strong> Only angles where tilt increases intensity over baseline photometered position contribute to maximum DGIP assessment, ensuring results reflect genuine glare enhancement rather than geometric artifacts.
      </small></p>
    `;
    stepsContainer.appendChild(noteDiv);
    
    // Update calculation count
    const countElement = document.getElementById('dgip-calculation-count');
    if (countElement) {
      countElement.textContent = state.dgipCalculationCount;
    }
    
    // Display the calculation details section
    const detailsElement = document.getElementById('dgip-calculation-details');
    if (detailsElement) {
      detailsElement.style.display = 'block';
    }
  } catch (error) {
    console.error('Error displaying DGIP calculation table:', error);
  }
}

// Helper function to get maximum intensity at a specific vertical angle across all azimuths
export function getMaxIntensityAtAngle(angle) {
  // Find the closest vertical angle in our data
  let closestIndex = -1;
  let minDiff = Infinity;
  
  for (let i = 0; i < state.verticalAngles.length; i++) {
    const diff = Math.abs(state.verticalAngles[i] - angle);
    if (diff < minDiff) {
      minDiff = diff;
      closestIndex = i;
    }
  }
  
  // If we couldn't find a close angle, return 0
  if (closestIndex === -1) return 0;
  
  // Find maximum intensity across all horizontal angles at this vertical angle
  let maxIntensity = 0;
  for (let h = 0; h < state.horizontalAngles.length; h++) {
    const intensity = state.candelaValues[h][closestIndex];
    if (intensity > maxIntensity) {
      maxIntensity = intensity;
    }
  }
  
  return maxIntensity;
}

// Helper function to get candela values in a specific angle range
export function getCandelaInRange(minAngle, maxAngle) {
  const indices = [];
  state.adjustedVerticalAngles.forEach((angle, index) => {
    if (angle >= minAngle && angle <= maxAngle) {
      indices.push(index);
    }
  });
  const I_values = [];
  indices.forEach(i => {
    for (let h = 0; h < state.horizontalAngles.length; h++) {
      I_values.push(state.candelaValues[h][i]);
    }
  });
  return I_values;
}





