// iesCorrection.js - Tools for correcting IES file orientation and C0 direction

/**
 * Rotates the photometric data by adjusting horizontal angles
 * @param {Object} iesData - Parsed IES data structure
 * @param {number} rotationDegrees - Rotation in degrees (90, 180, 270, or -90, -180, -270)
 * @returns {Object} - Corrected IES data structure
 */
export function rotateIESData(iesData, rotationDegrees) {
  if (!iesData || !iesData.horizontalAngles || !iesData.verticalAngles || !iesData.candelaValues) {
    throw new Error('Invalid IES data structure');
  }

  // Normalize rotation to 0-360 range
  const normalizedRotation = ((rotationDegrees % 360) + 360) % 360;
  
  // Clone the original data to avoid mutation
  const correctedData = JSON.parse(JSON.stringify(iesData));
  
  // Rotate horizontal angles
  correctedData.horizontalAngles = iesData.horizontalAngles.map(angle => {
    const newAngle = ((angle + normalizedRotation) % 360);
    return newAngle;
  });
  
  // Create mapping from old indices to new indices based on sorted angles
  const angleIndexPairs = correctedData.horizontalAngles.map((angle, index) => ({
    angle: angle,
    originalIndex: index
  }));
  
  // Sort by new angles to maintain proper order
  angleIndexPairs.sort((a, b) => a.angle - b.angle);
  
  // Reorder the candela values based on the new angle ordering
  const newCandelaValues = [];
  for (let i = 0; i < angleIndexPairs.length; i++) {
    const originalIndex = angleIndexPairs[i].originalIndex;
    newCandelaValues[i] = iesData.candelaValues[originalIndex];
  }
  
  // Update the horizontal angles to be in sorted order
  correctedData.horizontalAngles = angleIndexPairs.map(pair => pair.angle);
  correctedData.candelaValues = newCandelaValues;
  
  // Add metadata about the correction
  correctedData.correctionApplied = {
    type: 'rotation',
    degrees: rotationDegrees,
    timestamp: new Date().toISOString(),
    reason: `Rotated C0 direction by ${rotationDegrees}°`
  };
  
  return correctedData;
}

/**
 * Detects likely C0 direction based on intensity patterns
 * @param {Object} iesData - Parsed IES data structure
 * @returns {Object} - Analysis of likely C0 direction and recommendations
 */
export function analyzeC0Direction(iesData) {
  if (!iesData || !iesData.horizontalAngles || !iesData.candelaValues) {
    return { error: 'Invalid IES data structure' };
  }
  
  const horizontalAngles = iesData.horizontalAngles;
  const verticalAngles = iesData.verticalAngles;
  const candelaValues = iesData.candelaValues;
  
  // Find nadir angle (gamma = 0° or closest to it)
  let nadirIndex = 0;
  let minGamma = Math.abs(verticalAngles[0]);
  for (let i = 1; i < verticalAngles.length; i++) {
    const gamma = Math.abs(verticalAngles[i]);
    if (gamma < minGamma) {
      minGamma = gamma;
      nadirIndex = i;
    }
  }
  
  // Analyze intensity distribution at nadir across horizontal angles
  const nadirIntensities = [];
  for (let h = 0; h < horizontalAngles.length; h++) {
    const intensity = candelaValues[h] ? candelaValues[h][nadirIndex] : 0;
    nadirIntensities.push({
      angle: horizontalAngles[h],
      intensity: intensity || 0
    });
  }
  
  // Find maximum intensity direction
  let maxIntensity = -1;
  let maxAngle = 0;
  nadirIntensities.forEach(data => {
    if (data.intensity > maxIntensity) {
      maxIntensity = data.intensity;
      maxAngle = data.angle;
    }
  });
  
  // Analyze symmetry patterns
  const symmetryAnalysis = analyzeSymmetry(nadirIntensities);
  
  // Determine recommended correction
  let recommendedRotation = 0;
  let confidence = 'low';
  let reasoning = 'Unable to determine clear pattern';
  
  // If maximum intensity is at 90°, likely European convention (rotate -90° to US)
  if (Math.abs(maxAngle - 90) < 15) {
    recommendedRotation = -90;
    confidence = 'medium';
    reasoning = 'Maximum intensity at ~90°, likely European convention. Rotate -90° for US standard.';
  }
  // If maximum intensity is at 270°, opposite European (rotate 90°)
  else if (Math.abs(maxAngle - 270) < 15) {
    recommendedRotation = 90;
    confidence = 'medium';  
    reasoning = 'Maximum intensity at ~270°, likely inverted European convention. Rotate 90° for US standard.';
  }
  // If maximum intensity is at 180°, rotate -180°
  else if (Math.abs(maxAngle - 180) < 15) {
    recommendedRotation = 180;
    confidence = 'high';
    reasoning = 'Maximum intensity at ~180°, opposite direction. Rotate 180° to correct.';
  }
  // If maximum intensity is already at 0°, likely correct
  else if (Math.abs(maxAngle) < 15 || Math.abs(maxAngle - 360) < 15) {
    recommendedRotation = 0;
    confidence = 'high';
    reasoning = 'Maximum intensity at ~0°, likely already correctly oriented.';
  }
  
  return {
    currentMaxAngle: maxAngle,
    currentMaxIntensity: maxIntensity,
    recommendedRotation: recommendedRotation,
    confidence: confidence,
    reasoning: reasoning,
    symmetryAnalysis: symmetryAnalysis,
    nadirGamma: verticalAngles[nadirIndex],
    intensityDistribution: nadirIntensities
  };
}

/**
 * Analyzes symmetry patterns in intensity distribution
 */
function analyzeSymmetry(intensityData) {
  // Calculate symmetry about different axes
  const symmetries = [];
  
  // Check 2-fold symmetry (180°)
  const sym180 = calculateSymmetryScore(intensityData, 180);
  symmetries.push({ type: '2-fold (180°)', score: sym180 });
  
  // Check 4-fold symmetry (90°)  
  const sym90 = calculateSymmetryScore(intensityData, 90);
  symmetries.push({ type: '4-fold (90°)', score: sym90 });
  
  // Sort by symmetry score
  symmetries.sort((a, b) => b.score - a.score);
  
  return {
    bestSymmetry: symmetries[0],
    allSymmetries: symmetries
  };
}

/**
 * Calculates symmetry score for given fold angle
 */
function calculateSymmetryScore(intensityData, foldAngle) {
  let totalDiff = 0;
  let comparisons = 0;
  
  for (let i = 0; i < intensityData.length; i++) {
    const angle1 = intensityData[i].angle;
    const intensity1 = intensityData[i].intensity;
    
    // Find corresponding angle after rotation
    const angle2 = (angle1 + foldAngle) % 360;
    
    // Find closest match in data
    const match = intensityData.find(data => Math.abs(data.angle - angle2) < 5);
    if (match) {
      const diff = Math.abs(intensity1 - match.intensity);
      const avg = (intensity1 + match.intensity) / 2;
      if (avg > 0) {
        totalDiff += diff / avg; // Relative difference
        comparisons++;
      }
    }
  }
  
  // Return symmetry score (1 = perfect symmetry, 0 = no symmetry)
  return comparisons > 0 ? Math.max(0, 1 - (totalDiff / comparisons)) : 0;
}

/**
 * Creates UI controls for IES correction
 */
export function createCorrectionUI() {
  const correctionPanel = document.createElement('div');
  correctionPanel.id = 'ies-correction-panel';
  correctionPanel.className = 'correction-panel';
  correctionPanel.style.cssText = `
    background: #f8f9fa;
    border: 1px solid #dee2e6;
    border-radius: 8px;
    padding: 15px;
    margin: 10px 0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  `;
  
  correctionPanel.innerHTML = `
    <h4 style="margin: 0 0 10px 0; color: #495057;">IES File C0 Direction Correction</h4>
    
    <div id="analysis-results" style="margin-bottom: 15px; padding: 10px; background: #fff; border-radius: 4px; border-left: 4px solid #007bff;">
      <strong>Analysis:</strong> <span id="analysis-text">Click "Analyze" to detect C0 direction issues</span>
    </div>
    
    <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center;">
      <button id="analyze-c0" style="background: #007bff; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer;">
        Analyze C0 Direction
      </button>
      
      <label style="font-weight: 500;">Manual Rotation:</label>
      <select id="rotation-select" style="padding: 6px; border: 1px solid #ced4da; border-radius: 4px;">
        <option value="0">No Rotation (0°)</option>
        <option value="90">Rotate 90° (European→US)</option>
        <option value="-90">Rotate -90° (US→European)</option>
        <option value="180">Rotate 180° (Reverse)</option>
        <option value="270">Rotate 270°</option>
      </select>
      
      <button id="apply-rotation" style="background: #28a745; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer;">
        Apply Rotation
      </button>
      
      <button id="reset-rotation" style="background: #6c757d; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer;">
        Reset to Original
      </button>
    </div>
    
    <div id="correction-status" style="margin-top: 10px; font-size: 0.9em;"></div>
  `;
  
  return correctionPanel;
}