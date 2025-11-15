// ldtParser.js - EULUMDAT (LDT) file parsing logic

import { state } from './globals.js';
import { displayLuminaireData, displayCandelaTable, applyTilt, ensureStandardHorizontalGrid } from './dataDisplay.js';
import { CandelaGrid } from './tiltCalculations.js';
import { calculateCompliance } from './calculations/index.js';
import { populateSpecTable } from './tableManager.js';

// Safe conversion utilities
function safeInt(value, fallback = 0) {
  const num = parseInt(value, 10);
  return isNaN(num) ? fallback : num;
}

function safeFloat(value, fallback = 0) {
  const num = parseFloat(value);
  return isNaN(num) ? fallback : num;
}

// Parse LDT file content
export function parseLDTFile(text) {
  try {
    // Reset isFirstSave flag for the new file
    state.isFirstSave = true;
    
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line);
    let lineIndex = 0;

    // Parse header and metadata
    const header = lines[lineIndex++] || '';
    const typeIndicator = safeInt(lines[lineIndex++]);
    const symmetryIndicator = safeInt(lines[lineIndex++]);
    const numberOfCPlanes = safeInt(lines[lineIndex++]);
    const distanceBetweenCPlanes = safeFloat(lines[lineIndex++]);
    const numberOfIntensities = safeInt(lines[lineIndex++]);
    const distanceBetweenIntensities = safeFloat(lines[lineIndex++]);
    const measurementReport = lines[lineIndex++] || '';
    const luminaireName = lines[lineIndex++] || '';
    const luminaireNumber = lines[lineIndex++] || '';
    const fileName = lines[lineIndex++] || '';
    const dateAndUser = lines[lineIndex++] || '';
    const lengthOfLuminaire = safeFloat(lines[lineIndex++]);
    const widthOfLuminaire = safeFloat(lines[lineIndex++]);
    const heightOfLuminaire = safeFloat(lines[lineIndex++]);
    const lengthOfLuminousArea = safeFloat(lines[lineIndex++]);
    const widthOfLuminousArea = safeFloat(lines[lineIndex++]);
    const heightOfLuminousAreaC0 = safeFloat(lines[lineIndex++]);
    const heightOfLuminousAreaC90 = safeFloat(lines[lineIndex++]);
    const heightOfLuminousAreaC180 = safeFloat(lines[lineIndex++]);
    const heightOfLuminousAreaC270 = safeFloat(lines[lineIndex++]);
    const dffPercent = safeFloat(lines[lineIndex++]);
    const lorPercent = safeFloat(lines[lineIndex++]);
    const conversionFactor = safeFloat(lines[lineIndex++]);
    const tilt = safeFloat(lines[lineIndex++]);
    const numberOfLampSets = safeInt(lines[lineIndex++]);

    // Extract lamp sets
    const lampSets = [];
    for (let i = 0; i < numberOfLampSets; i++) {
      lampSets.push({
        numberOfLamps: safeInt(lines[lineIndex++]),
        typeOfLamp: lines[lineIndex++] || '',
        totalLumens: safeFloat(lines[lineIndex++]),
        lightColor: lines[lineIndex++] || '',
        cri: lines[lineIndex++] || '',
        wattage: safeFloat(lines[lineIndex++])
      });
    }

    // Skip direct ratios for room indices (10 values)
    for (let i = 0; i < 10; i++) {
      lineIndex++;
    }

    // Parse C angles (horizontal)
    const cAngles = [];
    for (let i = 0; i < numberOfCPlanes; i++) {
      cAngles.push(safeFloat(lines[lineIndex++]));
    }

    // Parse gamma angles (vertical)
    const gammaAngles = [];
    for (let i = 0; i < numberOfIntensities; i++) {
      gammaAngles.push(safeFloat(lines[lineIndex++]));
    }

    // Parse intensity values
    const intensities = [];
    while (lineIndex < lines.length) {
      const intensity = safeFloat(lines[lineIndex++]);
      if (intensity !== null) {
        intensities.push(intensity);
      }
    }

    // Convert to state structure compatible with IES format
    convertLDTToState({
      header,
      typeIndicator,
      symmetryIndicator,
      numberOfCPlanes,
      numberOfIntensities,
      measurementReport,
      luminaireName,
      luminaireNumber,
      fileName,
      dateAndUser,
      lengthOfLuminaire,
      widthOfLuminaire,
      heightOfLuminaire,
      lengthOfLuminousArea,
      widthOfLuminousArea,
      heightOfLuminousAreaC0,
      dffPercent,
      lorPercent,
      conversionFactor,
      tilt,
      lampSets,
      cAngles,
      gammaAngles,
      intensities
    });

    // Initialize grids and display
    state.originalCandelaGrid = new CandelaGrid(state.horizontalAngles, state.verticalAngles, state.candelaValues);
    state.tiltedCandelaGrid = state.originalCandelaGrid;
    
    // DISABLED: Keep original LDT file angles for full column display
    // ensureStandardHorizontalGrid();
    applyTilt(state.tiltAngle);
    displayCandelaTable();
    displayLuminaireData();
    calculateCompliance();
    populateSpecTable();

    // Store complete data
    if (state.currentFileName) {
      state.loadedIESData[state.currentFileName] = {
        luminaireData: { ...state.luminaireData },
        verticalAngles: [...state.verticalAngles],
        horizontalAngles: [...state.horizontalAngles],
        candelaValues: state.candelaValues.map(row => [...row]),
        keywords: { ...state.keywords },
        tiltData: { ...state.tiltData }
      };
      console.log(`Stored LDT data for: ${state.currentFileName}`);
    }
  } catch (error) {
    console.error('LDT parsing error:', error);
    alert('An error occurred while parsing the LDT file.');
  }
}

function convertLDTToState(ldtData) {
  // Map LDT data to IES-compatible state structure
  
  // Keywords (metadata)
  state.keywords = {
    'TEST': ldtData.fileName || '',
    'TESTLAB': ldtData.measurementReport || '',
    'ISSUEDATE': ldtData.dateAndUser || '',
    'MANUFAC': ldtData.header || '',
    'LUMCAT': ldtData.luminaireNumber || '',
    'LUMINAIRE': ldtData.luminaireName || '',
    'FILEFORMAT': 'LDT/EULUMDAT'
  };

  // Calculate total lumens and lamps
  const totalLamps = ldtData.lampSets.reduce((sum, lamp) => sum + (lamp.numberOfLamps || 0), 0);
  const totalLumens = ldtData.lampSets.reduce((sum, lamp) => 
    sum + (lamp.totalLumens || 0) * (lamp.numberOfLamps || 1), 0
  );
  const lumensPerLamp = totalLamps > 0 ? totalLumens / totalLamps : totalLumens;
  const totalWattage = ldtData.lampSets.reduce((sum, lamp) => 
    sum + (lamp.wattage || 0) * (lamp.numberOfLamps || 1), 0
  );

  // Luminaire data
  state.luminaireData = {
    'Number of Lamps': totalLamps,
    'Lumens per Lamp': lumensPerLamp,
    'Candela Multiplier': ldtData.conversionFactor || 1,
    'Number of Vertical Angles': ldtData.numberOfIntensities,
    'Number of Horizontal Angles': ldtData.numberOfCPlanes,
    'Photometric Type': 3, // Generic type for LDT
    'Units Type': 1, // LDT uses millimeters, convert to meters
    'Width (LP)': (ldtData.widthOfLuminousArea || 0) / 1000, // mm to m
    'Length (LR)': (ldtData.lengthOfLuminousArea || 0) / 1000, // mm to m
    'Height': (ldtData.heightOfLuminousAreaC0 || 0) / 1000, // mm to m
    'Ballast Factor': 1,
    'Input Watts': totalWattage,
    'DFF (%)': ldtData.dffPercent,
    'LOR (%)': ldtData.lorPercent
  };

  // Tilt data
  state.tiltData = {
    type: 'NONE',
    lampToLuminaireGeometry: null,
    numTiltAngles: null,
    tiltAngles: [],
    multiplierFactors: []
  };

  // Angles
  state.verticalAngles = [...ldtData.gammaAngles];
  state.horizontalAngles = [...ldtData.cAngles];

  // Candela values - reshape from linear array to [horizontal][vertical] grid
  state.candelaValues = [];
  let intensityIndex = 0;
  
  for (let h = 0; h < ldtData.numberOfCPlanes; h++) {
    const row = [];
    for (let v = 0; v < ldtData.numberOfIntensities; v++) {
      if (intensityIndex < ldtData.intensities.length) {
        row.push(ldtData.intensities[intensityIndex++]);
      } else {
        row.push(0);
      }
    }
    state.candelaValues.push(row);
  }

  console.log('LDT file successfully converted to state structure');
}

// Initialize LDT parser
export function initLDTParser() {
  // No specific initialization needed
  console.log('LDT parser initialized');
}
