// globals.js - Global variables and state

// Global state object
export const state = {
  verticalAngles: [],
  adjustedVerticalAngles: [],
  horizontalAngles: [],
  candelaValues: [],
  luminaireData: {},
  keywords: {},
  tiltData: {},
  tiltAngle: 0,
  luminaireApplication: 'LATM',
  // CIE tilt algorithm state
  currentTiltParams: { tiltDeg: 0, orientDeg: 0, rollDeg: 0 },
  originalCandelaGrid: null,
  tiltedCandelaGrid: null,
  validationResults: {},
  useCIEAlgorithm: true,
  complianceResults: {},
  loadedIESData: {}, // Store full IES data keyed by filename
  specRows: [], // Array to hold rows for the specifications table
  categoryPRows: [], // Array to hold rows for the Category P table
  currentFileName: '', // Stores the current IES file name
  availableLuminaires: [],
  isFirstSave: true // Track if this is the first save for the current file
};

// Initialize specRows with default values
export function initializeSpecRows() {
  // Initialize specRows (Glare/UWL table)
  if (state.specRows.length === 0) {
    for (let i = 0; i < 5; i++) {
      state.specRows.push({
        symbol: '',
        quant: '',
        tilt: state.tiltAngle,
        luminaireFile: '', // Reference to the key in state.loadedIESData
        // Removed duplicated fields: luminaireData, keywords, verticalAngles, horizontalAngles, candelaValues
        complianceResults: {},
        category: '',
        mountingHeight: 6.0 // Default mounting height
      });
    }
  }
  // Initialize categoryPRows (Category P table)
  if (state.categoryPRows.length === 0) {
    for (let i = 0; i < 5; i++) {
      // Define the default structure for a Category P row
      // Initialize most fields as empty/null to appear blank initially
      state.categoryPRows.push({
        tableRef: '', // This is the key trigger
        description: '',
        nightVehicle: '',
        pedActivity: '',
        fearCrime: '',
        enhanceAmenity: '',
        subcategory: '', // Calculated
        envZone: null, // Start blank
        cleaningFreq: null, // Start blank
        lddFactor: null, // Calculated
        annualHours: null, // Start blank
        l70Hours: null, // Start blank
        maintenanceFactor: null, // Calculated
        avgHorizMeasured: null, // User input
        pointHorizMeasured: null, // User input
        illuminanceUnifMeasured: null, // User input
        pointVertMeasured: null, // User input
        // Compliance results could be stored here if needed per row
      });
    }
  }
}

// Initialize the global state
export function initGlobals() {
  initializeSpecRows(); // This now initializes both specRows and categoryPRows
}
// Helper accessors for active photometry grids
export function getActiveCandelaGrid() {
  return state.tiltedCandelaGrid || state.originalCandelaGrid;
}

export function hasActiveCandelaGrid() {
  return Boolean(getActiveCandelaGrid());
}
