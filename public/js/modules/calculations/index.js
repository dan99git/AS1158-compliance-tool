// calculations/index.js - Exports all calculation modules

import { calculateDGIP } from './dgip.js';
import { calculateLLI } from './lli.js';
import { calculateUWLR } from './uwlr.js';
import { state } from '../globals.js';

// Reset all compliance-related fields
export function resetComplianceData() {
  console.log('Resetting all compliance data');
  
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
  
  // Reset any additional fields not covered by the individual calculation resets
  // This is a safety measure to ensure all fields are reset
}

// Calculate all compliance metrics based on selected file in Compliance Checker tab
export function calculateCompliance() {
  console.log('Calculating all compliance metrics for Compliance Checker tab');

  const selectedFilename = (document.getElementById('compliance-files-select')?.value || '').trim();

  // Reset all fields first
  resetComplianceData(); // Ensure DGIP, LLI, UWLR fields are reset visually
  // Also reset the main calculation results in the state
  state.complianceResults = { DGIP: null, LLI: null, UWLR: null }; 

  if (!selectedFilename) {
    console.log('No file selected in Compliance Checker tab. Skipping calculations.');
    // Ensure UI reflects no data/selection
    // Reset functions called within individual calculators should handle UI reset.
    return; 
  }

  // Resolve iesData by trying multiple key variants
  let iesData = null;
  if (selectedFilename) {
    // Try exact match
    iesData = state.loadedIESData[selectedFilename];
    // Try with .md extension
    if (!iesData && !selectedFilename.endsWith('.md')) {
      iesData = state.loadedIESData[`${selectedFilename}.md`];
    }
    // Try without .md extension
    if (!iesData && selectedFilename.endsWith('.md')) {
      const base = selectedFilename.replace(/\.md$/i, '');
      iesData = state.loadedIESData[base] || iesData;
    }
  }
  // Fallback to current top-level state if nothing resolved
  if (!iesData && state.verticalAngles?.length && state.horizontalAngles?.length && state.candelaValues?.length) {
    iesData = {
      luminaireData: state.luminaireData,
      keywords: state.keywords,
      verticalAngles: state.verticalAngles,
      horizontalAngles: state.horizontalAngles,
      candelaValues: state.candelaValues
    };
  }

  if (!iesData || !iesData.luminaireData || !iesData.verticalAngles || !iesData.horizontalAngles || !iesData.candelaValues || iesData.candelaValues.length === 0) {
    console.error(`LLI Calculation Error: Missing required state data (luminaireData, verticalAngles, horizontalAngles, or candelaValues) for selected file key: "${selectedFilename}". Available keys: ${Object.keys(state.loadedIESData || {}).join(', ')}`);
    alert(`Error: Could not load complete data for ${selectedFilename}. Please re-select or re-upload the file.`);
    // Reset functions called within individual calculators should handle UI reset.
    return;
  }

  console.log(`Calculating compliance for: ${selectedFilename}`);
  
  // Pass the specific iesData to each calculation function
  calculateDGIP(iesData);
  calculateLLI(iesData);
  calculateUWLR(iesData);
}

// Initialize calculations
export function initCalculations() {
  // Nothing to initialize here, but keeping the function for consistency
}

// Helper function to get luminaire application
export function getLuminaireApplication() {
  return document.getElementById('luminaire-application').value;
}

// Export all calculation functions
export {
  calculateDGIP,
  calculateLLI,
  calculateUWLR
};
