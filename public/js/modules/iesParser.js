// iesParser.js - IES file parsing logic

import { state } from './globals.js';
import { displayLuminaireData, displayCandelaTable, applyTilt, ensureStandardHorizontalGrid } from './dataDisplay.js';
import { CandelaGrid } from './tiltCalculations.js';
import { calculateCompliance } from './calculations/index.js';
import { populateSpecTable } from './tableManager.js';

// Parse IES file content
export function parseIESFile(text) {
  try {
    // Reset isFirstSave flag for the new file
    state.isFirstSave = true;
    
    const lines = text.split(/\r?\n/).map(line => line.trim());
    let index = 0;
    if (!lines[index].startsWith('IESNA')) {
      alert('Invalid IES file: Missing IESNA identifier.');
      return;
    }
    const iesIdentifier = lines[index++];
    if (!iesIdentifier.match(/IESNA:? ?LM-63(-)?2002/i)) {
      alert('Unsupported IES file version. This parser supports LM-63-2002.');
      return;
    }
    state.keywords = {};
    while (index < lines.length && !lines[index].startsWith('TILT=')) {
      if (lines[index].startsWith('[')) {
        const keywordLine = lines[index++];
        const match = keywordLine.match(/^\[([^\]]+)\](.*)/);
        if (match) {
          const keyword = match[1].toUpperCase();
          let value = match[2].trim();
          while (index < lines.length && lines[index].startsWith('[MORE]')) {
            value += ' ' + lines[index++].replace('[MORE]', '').trim();
          }
          state.keywords[keyword] = value;
        } else {
          index++;
        }
      } else {
        index++;
      }
    }
    if (index >= lines.length || !lines[index].startsWith('TILT=')) {
      alert('Invalid IES file: Missing TILT= line.');
      return;
    }
    let tiltLine = lines[index++];
    state.tiltData = {
      type: null,
      lampToLuminaireGeometry: null,
      numTiltAngles: null,
      tiltAngles: [],
      multiplierFactors: []
    };
    const tiltMatch = tiltLine.match(/^TILT\s*=\s*(.*)$/i);
    if (tiltMatch) {
      const tiltValue = tiltMatch[1].trim().toUpperCase();
      if (tiltValue === 'NONE') {
        state.tiltData.type = 'NONE';
      } else if (tiltValue === 'INCLUDE') {
        state.tiltData.type = 'INCLUDE';
        index = parseTiltData(lines, index, state.tiltData);
      } else {
        state.tiltData.type = 'FILE';
        state.tiltData.filename = tiltValue;
      }
    } else {
      alert('Invalid TILT= line.');
      return;
    }
    index = skipEmptyLines(lines, index);
    if (index >= lines.length) {
      alert('Unexpected end of file after TILT= line.');
      return;
    }
    const lampDataLine = lines[index++];
    const lampData = lampDataLine.trim().split(/\s+/).map(Number);
    if (lampData.length < 10) {
      alert('Invalid lamp and luminaire data line.');
      return;
    }
    const [numLamps, lumensPerLamp, candelaMultiplier, numVerticalAngles, numHorizontalAngles,
      photometricType, unitsType, width, length, height] = lampData;
    state.luminaireData = {
      'Number of Lamps': numLamps,
      'Lumens per Lamp': lumensPerLamp,
      'Candela Multiplier': candelaMultiplier,
      'Number of Vertical Angles': numVerticalAngles,
      'Number of Horizontal Angles': numHorizontalAngles,
      'Photometric Type': photometricType,
      'Units Type': unitsType,
      'Width (LP)': width,
      'Length (LR)': length,
      'Height': height
    };
    index = skipEmptyLines(lines, index);
    if (index >= lines.length) {
      alert('Unexpected end of file after lamp data.');
      return;
    }
    const ballastDataLine = lines[index++];
    const ballastData = ballastDataLine.trim().split(/\s+/).map(Number);
    if (ballastData.length < 3) {
      alert('Invalid ballast data line.');
      return;
    }
    const [ballastFactor, futureUse, inputWatts] = ballastData;
    state.luminaireData['Ballast Factor'] = ballastFactor;
    state.luminaireData['Input Watts'] = inputWatts;
    index = skipEmptyLines(lines, index);
    state.verticalAngles = [];
    index = parseAngleData(lines, index, numVerticalAngles, state.verticalAngles);
    index = skipEmptyLines(lines, index);
    state.horizontalAngles = [];
    index = parseAngleData(lines, index, numHorizontalAngles, state.horizontalAngles);
    index = skipEmptyLines(lines, index);
    state.candelaValues = [];
    const totalCandelaValues = numVerticalAngles * numHorizontalAngles;
    index = parseCandelaData(lines, index, numHorizontalAngles, numVerticalAngles, state.candelaValues);
    const candelaCount = state.candelaValues.reduce((sum, arr) => sum + arr.length, 0);
    if (candelaCount !== totalCandelaValues) {
      alert('Mismatch in total number of candela values.');
      return;
    }
    // Initialize original candela grid for CIE tilt workflow
    try {
      state.originalCandelaGrid = new CandelaGrid(state.horizontalAngles, state.verticalAngles, state.candelaValues);
      state.tiltedCandelaGrid = state.originalCandelaGrid;
    } catch (e) {
      console.warn('CandelaGrid initialization failed:', e);
    }
  
  // Ensure standard 22.5° horizontal grid (will interpolate if needed)
  // DISABLED: Keep original IES file angles for full column display
  // ensureStandardHorizontalGrid();
  
  applyTilt(state.tiltAngle);
  // Show candela table first for immediate feedback
  displayCandelaTable();
  displayLuminaireData();
    calculateCompliance();
    populateSpecTable();
    
  // Store complete IES data in global state for compliance calculations
  if (state.currentFileName) {
    state.loadedIESData[state.currentFileName] = {
      luminaireData: { ...state.luminaireData },
      verticalAngles: [...state.verticalAngles],
      horizontalAngles: [...state.horizontalAngles],
      candelaValues: state.candelaValues.map(row => [...row]),
      keywords: { ...state.keywords },
      tiltData: { ...state.tiltData }
    };
    console.log(`Stored IES data for: ${state.currentFileName}`);
  }
  } catch (error) {
    console.error(error);
    alert('An error occurred while parsing the IES file.');
  }
}

// Skip empty lines in the IES file
export function skipEmptyLines(lines, index) {
  while (index < lines.length && lines[index] === '') {
    index++;
  }
  return index;
}

// Parse tilt data section of IES file
export function parseTiltData(lines, index, tiltData) {
  index = skipEmptyLines(lines, index);
  if (index >= lines.length) throw new Error('Unexpected end of file while parsing tilt data.');
  const lampGeomLine = lines[index++];
  tiltData.lampToLuminaireGeometry = parseInt(lampGeomLine.trim());
  if (isNaN(tiltData.lampToLuminaireGeometry)) {
    throw new Error('Invalid lamp to luminaire geometry in tilt data.');
  }
  index = skipEmptyLines(lines, index);
  const numTiltAnglesLine = lines[index++];
  tiltData.numTiltAngles = parseInt(numTiltAnglesLine.trim());
  if (isNaN(tiltData.numTiltAngles)) {
    throw new Error('Invalid number of tilt angles in tilt data.');
  }
  index = skipEmptyLines(lines, index);
  tiltData.tiltAngles = [];
  index = parseAngleData(lines, index, tiltData.numTiltAngles, tiltData.tiltAngles);
  index = skipEmptyLines(lines, index);
  tiltData.multiplierFactors = [];
  index = parseAngleData(lines, index, tiltData.numTiltAngles, tiltData.multiplierFactors);
  return index;
}

// Parse angle data (vertical or horizontal angles)
export function parseAngleData(lines, index, numAngles, anglesArray) {
  let anglesParsed = 0;
  while (anglesParsed < numAngles && index < lines.length) {
    // Skip any empty lines between data rows
    index = skipEmptyLines(lines, index);
    if (index >= lines.length) break;
    const angleLine = lines[index++];
    if (!angleLine || angleLine.trim() === '') continue;
    // Split, drop empty tokens, parse numbers, and filter NaN
    const angleValues = angleLine
      .trim()
      .split(/\s+/)
      .filter(tok => tok.length > 0)
      .map(Number)
      .filter(v => Number.isFinite(v));
    if (angleValues.length > 0) {
      anglesArray.push(...angleValues);
      anglesParsed += angleValues.length;
    }
  }
  if (anglesParsed !== numAngles) {
    throw new Error(`Expected ${numAngles} angles, but found ${anglesParsed}.`);
  }
  return index;
}

// Parse candela data
export function parseCandelaData(lines, index, numHorizontalAngles, numVerticalAngles, candelaValues) {
  for (let h = 0; h < numHorizontalAngles; h++) {
    const horizontalCandela = [];
    let candelaParsed = 0;
    while (candelaParsed < numVerticalAngles && index < lines.length) {
      // Skip any empty lines
      index = skipEmptyLines(lines, index);
      if (index >= lines.length) break;
      const candelaLine = lines[index++];
      if (!candelaLine || candelaLine.trim() === '') continue;
      // Split, drop empty tokens, parse numbers, and filter NaN
      const candelaValuesLine = candelaLine
        .trim()
        .split(/\s+/)
        .filter(tok => tok.length > 0)
        .map(Number)
        .filter(v => Number.isFinite(v));
      if (candelaValuesLine.length > 0) {
        horizontalCandela.push(...candelaValuesLine);
        candelaParsed += candelaValuesLine.length;
      }
    }
    if (candelaParsed !== numVerticalAngles) {
      throw new Error(`Expected ${numVerticalAngles} candela values for horizontal angle ${h + 1}, but found ${candelaParsed}.`);
    }
    candelaValues.push(horizontalCandela);
  }
  return index;
}

// Initialize IES parser
export function initIESParser() {
  // Nothing to initialize here, but keeping the function for consistency
}
