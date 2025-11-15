// dataDisplay.js - Functions to display luminaire data and tables

import { state } from './globals.js';

// Display luminaire data in the form
export function displayLuminaireData() {
  const container = document.getElementById('luminaire-data');
  container.innerHTML = '';
  const form = document.createElement('form');
  form.id = 'data-form';

  // Create Keywords Section
  if (Object.keys(state.keywords).length > 0) {
    const keywordsSection = document.createElement('div');
    keywordsSection.className = 'keywords-section';
    
    // Add section header
    const keywordHeader = document.createElement('div');
    keywordHeader.className = 'section-header';
    keywordHeader.textContent = 'Keywords';
    keywordsSection.appendChild(keywordHeader);
    
    // Create row for keywords
    const keywordsRow = document.createElement('div');
    keywordsRow.className = 'row';
    
    // Add each keyword as a field in a column
    for (const key in state.keywords) {
      const column = document.createElement('div');
      column.className = 'column';
      
      const fieldContainer = document.createElement('div');
      fieldContainer.className = 'field-container';
      
      const label = document.createElement('label');
      label.className = 'field-label';
      
      // Create a span for the field name with special styling
      const fieldName = document.createElement('span');
      fieldName.className = 'field-name';
      fieldName.textContent = `[${key}]:`;
      label.appendChild(fieldName);
      
      const input = document.createElement('input');
      input.type = 'text';
      input.value = state.keywords[key];
      input.className = 'field-input';
      input.dataset.keyword = key;
      
      fieldContainer.appendChild(label);
      fieldContainer.appendChild(input);
      column.appendChild(fieldContainer);
      keywordsRow.appendChild(column);
    }
    
    keywordsSection.appendChild(keywordsRow);
    form.appendChild(keywordsSection);
  }

  // Create Luminaire Data Points Section
  const luminaireSection = document.createElement('div');
  luminaireSection.className = 'luminaire-section';
  
  // Add section header
  const dataHeader = document.createElement('div');
  dataHeader.className = 'section-header';
  dataHeader.textContent = 'Luminaire Data Points';
  luminaireSection.appendChild(dataHeader);
  
  // Create row for luminaire data
  const luminaireRow = document.createElement('div');
  luminaireRow.className = 'row';
  
  // Add each luminaire data point as a field in a column
  for (const key in state.luminaireData) {
    const column = document.createElement('div');
    column.className = 'column';
    
    const fieldContainer = document.createElement('div');
    fieldContainer.className = 'field-container';
    
    const label = document.createElement('label');
    label.className = 'field-label';
    label.textContent = key + ':';
    
    const input = document.createElement('input');
    input.type = 'text';
    input.value = state.luminaireData[key];
    input.className = 'field-input';
    input.dataset.key = key;
    
    fieldContainer.appendChild(label);
    fieldContainer.appendChild(input);
    column.appendChild(fieldContainer);
    luminaireRow.appendChild(column);
  }
  
  luminaireSection.appendChild(luminaireRow);
  form.appendChild(luminaireSection);
  
  container.appendChild(form);
}

// Save luminaire data from form inputs
export function saveLuminaireData() {
  const inputs = document.querySelectorAll('.field-input');
  inputs.forEach(input => {
    if (input.dataset.key) {
      const key = input.dataset.key;
      state.luminaireData[key] = isNaN(input.value) ? input.value : parseFloat(input.value);
    } else if (input.dataset.keyword) {
      const key = input.dataset.keyword;
      state.keywords[key] = input.value;
    }
  });
  alert('Luminaire data and keywords updated.');
  displayCandelaTable();
}

// Apply proper header highlighting for DGIP neutral range (65-85 degrees) and tilt-adjusted cell highlighting
function fixTableHeaderHighlighting() {
  // Get all the row headers in the table
  const rowHeaders = document.querySelectorAll('#candela-table th:first-child');
  
  // Apply the correct highlighting only to the headers between 65-85
  rowHeaders.forEach(header => {
    const angle = parseInt(header.textContent);
    if (angle >= 65 && angle <= 85) {
      header.style.backgroundColor = document.body.classList.contains('dark-mode') ? '#004d00' : 'lightgreen';
      header.title = `DGIP neutral angle: ${angle}°`;
    } else {
      header.style.backgroundColor = '';
      header.classList.remove('angle-range-65-85');
    }
  });
  
  // Now apply curved shaded area based on tilt
  // Safely access the tilt angle input, defaulting to state.tiltAngle if element not found
  /* const tiltAngleInput = document.getElementById('tilt-angle');
  const tiltAngle = tiltAngleInput ? parseFloat(tiltAngleInput.value) || 0 : state.tiltAngle || 0;
  
  // Always apply the highlighting regardless of tilt value to ensure it's shown
  {
    // Apply tilt-adjusted highlighting to cells
    const rows = document.querySelectorAll('#candela-table tr');
    
    // First, remove any existing highlighting from all cells
    const allCells = document.querySelectorAll('#candela-table td');
    allCells.forEach(cell => {
      cell.classList.remove('tilt-adjusted-cell', 'tilt-adjusted-negative', 'tilt-adjusted-positive', 'tilt-adjusted-neutral');
      cell.title = '';
    });
    
    // Now apply highlighting to rows within the target range (65-85°)
    const MIN_ANGLE = 65;
    const MAX_ANGLE = 85;
    
    rows.forEach((row, rowIndex) => {
      if (rowIndex === 0) return; // Skip header row
      
      const gamma = parseFloat(row.querySelector('th').textContent);
      const cells = Array.from(row.querySelectorAll('td'));
      
      // Process all cells in this row
      cells.forEach((cell, colIndex) => {
        // Get the horizontal angle (phi)
        const phi = state.horizontalAngles[colIndex];
        
        // Calculate the effective angle: γ_eff = γ - T × cos(φ)
        const cosPhi = Math.cos(phi * Math.PI / 180);
        const effectiveAngle = gamma - tiltAngle * cosPhi;
        
        // Original ranges
        const inOriginalRange = (gamma >= MIN_ANGLE && gamma <= MAX_ANGLE);
        
        // Effective ranges (after tilt)
        const inEffectiveRange = (effectiveAngle >= MIN_ANGLE && effectiveAngle <= MAX_ANGLE);
        
        // If tilt angle is close to zero, just highlight the original range
        if (Math.abs(tiltAngle) < 0.001) {
          if (inOriginalRange) {
            cell.classList.add('tilt-adjusted-neutral');
            cell.title = `Vertical angle ${gamma}° in range ${MIN_ANGLE}°-${MAX_ANGLE}°`;
          }
        }
        // If there's a non-zero tilt, apply directional coloring
        else if (inEffectiveRange) {
          // Calculate angle difference to determine direction
          const angleDiff = effectiveAngle - gamma;
          
          if (Math.abs(angleDiff) < 0.5) {
            // Intersection point - minimal movement
            cell.classList.add('tilt-adjusted-neutral');
            cell.title = `Minimal shift: ${effectiveAngle.toFixed(1)}° (Original: ${gamma}°)`;
          }
          else if (angleDiff < 0) {
            // Negative direction - moved from higher to lower
            cell.classList.add('tilt-adjusted-negative');
            cell.title = `Negative shift: ${effectiveAngle.toFixed(1)}° (Original: ${gamma}°)`;
          }
          else {
            // Positive direction - moved from lower to higher
            cell.classList.add('tilt-adjusted-positive');
            cell.title = `Positive shift: ${effectiveAngle.toFixed(1)}° (Original: ${gamma}°)`;
          }
        }
      });
    });
  } */
}

// Display candela table
export function displayCandelaTable() {
  const table = document.getElementById('candela-table');
  table.innerHTML = '';
  const headerRow = document.createElement('tr');
  const cornerHeader = document.createElement('th');
  cornerHeader.textContent = 'Vertical \\ Horizontal';
  headerRow.appendChild(cornerHeader);

  state.horizontalAngles.forEach(angle => {
    const th = document.createElement('th');
    th.textContent = Math.round(angle);
    headerRow.appendChild(th);
  });
  table.appendChild(headerRow);

  // Find global maximum intensity
  let globalMaxValue = 0;
  let globalMaxRow = -1;
  let globalMaxCol = -1;

  // First pass to find maximum values
  for (let v = 0; v < state.adjustedVerticalAngles.length; v++) {
    for (let h = 0; h < state.horizontalAngles.length; h++) {
      const value = state.candelaValues[h][v];
      if (value > globalMaxValue) {
        globalMaxValue = value;
        globalMaxRow = v;
        globalMaxCol = h;
      }
    }
  }

  // Find maximum value per row and track duplicates
  const rowMaxValues = [];
  for (let v = 0; v < state.adjustedVerticalAngles.length; v++) {
    let rowMax = 0;
    let rowMaxCols = []; // Track all columns with max value
    
    // First pass to find the maximum value
    for (let h = 0; h < state.horizontalAngles.length; h++) {
      const value = state.candelaValues[h][v];
      if (value > rowMax) {
        rowMax = value;
      }
    }
    
    // Second pass to collect all columns with max value
    for (let h = 0; h < state.horizontalAngles.length; h++) {
      const value = state.candelaValues[h][v];
      // Include a small tolerance for floating point comparisons
      if (Math.abs(value - rowMax) < 0.001) {
        rowMaxCols.push(h);
      }
    }
    
    rowMaxValues.push({
      value: rowMax,
      cols: rowMaxCols
    });
  }

  // Create table rows with highlighting
  for (let v = 0; v < state.adjustedVerticalAngles.length; v++) {
    const row = document.createElement('tr');
    const angleCell = document.createElement('th');
    // Use original vertical angles for display, not the tilt-adjusted ones
    const verticalAngle = Math.round(state.verticalAngles[v]);
    angleCell.textContent = verticalAngle;
    
    // Remove all previous styling classes from the row to avoid conflicts
    row.className = '';
    
    // Check if the original vertical angle is between 65° and 85°
    const originalGamma = state.verticalAngles[v];
    
    // Only highlight row headers for angles between 65° and 85° regardless of tilt
    if (originalGamma >= 65 && originalGamma <= 85) {
      // Apply inline style to ensure it overrides all other styles
      angleCell.style.backgroundColor = document.body.classList.contains('dark-mode') ? '#004d00' : 'lightgreen';
      angleCell.title = `DGIP neutral angle: ${originalGamma}°`;
    } else {
      // Ensure other headers have regular background
      angleCell.style.backgroundColor = document.body.classList.contains('dark-mode') ? '#444' : '#f2f2f2';
    }
    
    row.appendChild(angleCell);

    for (let h = 0; h < state.horizontalAngles.length; h++) {
      const cell = document.createElement('td');
      const value = state.candelaValues[h][v];
      cell.textContent = Math.round(value);
      
      // Calculate the effective angle for this specific angle combination
      // We'll still calculate these for the tooltips, but won't highlight based on them
      const phi = state.horizontalAngles[h];
      const directionFactor = Math.cos(phi * Math.PI / 180);
      const tiltEffect = state.tiltAngle * directionFactor;
      const originalGamma = state.verticalAngles[v];
      const effectiveGamma = originalGamma + tiltEffect;
      
      // Remove old highlighting class but keep any tilt-adjusted-cell class
      cell.classList.remove('angle-range-65-85');
      
      // Still highlighting maximum values in the row, but not restricted to 65-85 range
      if (rowMaxValues[v].cols.includes(h)) {
        cell.classList.add('imax-value');
        cell.title = `Row maximum: ${value} cd`;
      }
      
      // Special highlight for global maximum
      if (v === globalMaxRow && h === globalMaxCol) {
        cell.classList.add('global-imax');
        cell.title = `Global maximum: ${value} cd`;
      }
      
      row.appendChild(cell);
    }
    table.appendChild(row);
  }
  
  // Call the function to fix header highlighting after table is fully generated
  fixTableHeaderHighlighting();
  
  // Add event listener to update highlighting when tilt angle changes
  // We'll check if the element exists, and if not, we'll try to add the listener later
  // This handles cases where the DOM isn't fully loaded yet
  const tiltAngleInput = document.getElementById('tilt-angle');
  if (tiltAngleInput) {
    // Remove any existing listeners to avoid duplicates
    tiltAngleInput.removeEventListener('input', fixTableHeaderHighlighting);
    tiltAngleInput.addEventListener('input', fixTableHeaderHighlighting);
  } else {
    // If the element isn't available yet, add a listener to the window load event
    window.addEventListener('DOMContentLoaded', function() {
      const delayedInput = document.getElementById('tilt-angle');
      if (delayedInput) {
        delayedInput.removeEventListener('input', fixTableHeaderHighlighting);
        delayedInput.addEventListener('input', fixTableHeaderHighlighting);
      }
    });
  }
}

// Apply tilt to vertical angles
export function applyTilt(angle) {
  // Update the state
  state.tiltAngle = angle;
  state.adjustedVerticalAngles = state.verticalAngles.map(a => a + state.tiltAngle);
  
  // Update displays
  displayCandelaTable();
  displayComplianceIESData(); // Update IES data in Compliance tab
  
  console.log('Applied tilt angle:', angle);
}

// Reset all IES data fields in the Compliance tab to their default state
export function resetComplianceIESData() {
  console.log('Resetting compliance IES data fields');
  
  // Helper function to reset an element's text content
  const resetElement = (id) => {
    const element = document.getElementById(id);
    if (element) element.textContent = '-';
  };
  
  // Reset keyword fields
  resetElement('ies-test');
  resetElement('ies-testlab');
  resetElement('ies-testdate');
  resetElement('ies-issuedate');
  resetElement('ies-nearfield');
  resetElement('ies-lampposition');
  resetElement('ies-other');
  resetElement('ies-manufac');
  resetElement('ies-lamp');
  
  // Reset luminaire data fields
  resetElement('ies-num-lamps');
  resetElement('ies-lumens-per-lamp');
  resetElement('ies-candela-multiplier');
  resetElement('ies-num-vertical-angles');
  resetElement('ies-num-horizontal-angles');
  resetElement('ies-photometric-type');
  resetElement('ies-units-type');
  resetElement('ies-width-lp');
  resetElement('ies-length-lr');
  resetElement('ies-height');
  resetElement('ies-ballast-factor');
  resetElement('ies-input-watts');
}

// Display IES data in the Compliance tab
export function displayComplianceIESData() {
  // First reset all fields to ensure old data is cleared
  resetComplianceIESData();
  
  // Helper function to update an element's text content
  const updateElement = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };
  
  // Update IES data in the Compliance tab
  if (Object.keys(state.keywords).length > 0) {
    // Update keyword fields
    updateElement('ies-test', state.keywords['TEST'] || '-');
    updateElement('ies-testlab', state.keywords['TESTLAB'] || '-');
    updateElement('ies-testdate', state.keywords['TESTDATE'] || '-');
    updateElement('ies-issuedate', state.keywords['ISSUEDATE'] || '-');
    updateElement('ies-nearfield', state.keywords['NEARFIELD'] || '-');
    updateElement('ies-lampposition', state.keywords['LAMPPOSITION'] || '-');
    updateElement('ies-other', state.keywords['OTHER'] || '-');
    updateElement('ies-manufac', state.keywords['MANUFAC'] || '-');
    updateElement('ies-lamp', state.keywords['LAMP'] || '-');
  }

  // Update luminaire data fields
  if (Object.keys(state.luminaireData).length > 0) {
    updateElement('ies-num-lamps', state.luminaireData['Number of Lamps'] || '-');
    updateElement('ies-lumens-per-lamp', state.luminaireData['Lumens per Lamp'] || '-');
    updateElement('ies-candela-multiplier', state.luminaireData['Candela Multiplier'] || '-');
    updateElement('ies-num-vertical-angles', state.verticalAngles.length || '-');
    updateElement('ies-num-horizontal-angles', state.horizontalAngles.length || '-');
    updateElement('ies-photometric-type', state.luminaireData['Photometric Type'] || '-');
    updateElement('ies-units-type', state.luminaireData['Units Type'] || '-');
    updateElement('ies-width-lp', state.luminaireData['Width (LP)'] || '-');
    updateElement('ies-length-lr', state.luminaireData['Length (LR)'] || '-');
    updateElement('ies-height', state.luminaireData['Height'] || '-');
    updateElement('ies-ballast-factor', state.luminaireData['Ballast Factor'] || '-');
    updateElement('ies-input-watts', state.luminaireData['Input Watts'] || '-');
  }
}

// Initialize data display
export function initDataDisplay() {
  // Initialize the IES data display in the Compliance tab
  displayComplianceIESData();
}
