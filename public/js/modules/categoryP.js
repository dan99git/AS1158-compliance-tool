// categoryP.js - Module for handling Category P tab functionality
import { state } from './globals.js'; // Import the global state

// Define LDD Factors based on Table 3.2
const lddFactors = {
  Rural: { 36: 0.95, 48: 0.94, 60: 0.93, 72: 0.92 },
  Urban: { 36: 0.90, 48: 0.88, 60: 0.86, 72: 0.84 }
};

// Define all subcategory requirements based on TABLE 3.3-3.7
const subcategoryRequirements = {
  // Road reserve subcategories
  "PR1": { 
    avgHorizIlluminance: 7, 
    pointHorizIlluminance: 2, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: null 
  },
  "PR2": { 
    avgHorizIlluminance: 3.5, 
    pointHorizIlluminance: 0.7, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: null 
  },
  "PR3": { 
    avgHorizIlluminance: 1.75, 
    pointHorizIlluminance: 0.3, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: null 
  },
  "PR4": { 
    avgHorizIlluminance: 1.3, 
    pointHorizIlluminance: 0.22, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: null 
  },
  "PR5": { 
    avgHorizIlluminance: 0.85, 
    pointHorizIlluminance: 0.14, 
    illuminanceUniformity: 10, 
    pointVertIlluminance: null 
  },
  "PR6": { 
    avgHorizIlluminance: 0.7, 
    pointHorizIlluminance: 0.07, 
    illuminanceUniformity: 10, 
    pointVertIlluminance: null 
  },
  
  // Pedestrian and cyclist path subcategories
  "PP1": { 
    avgHorizIlluminance: 10, 
    pointHorizIlluminance: 2, 
    illuminanceUniformity: 5, 
    pointVertIlluminance: 1 
  },
  "PP2": { 
    avgHorizIlluminance: 7, 
    pointHorizIlluminance: 1, 
    illuminanceUniformity: 5, 
    pointVertIlluminance: 0.3 
  },
  "PP3": { 
    avgHorizIlluminance: 3, 
    pointHorizIlluminance: 0.5, 
    illuminanceUniformity: 5, 
    pointVertIlluminance: 0.1 
  },
  "PP4": { 
    avgHorizIlluminance: 1.5, 
    pointHorizIlluminance: 0.25, 
    illuminanceUniformity: 5, 
    pointVertIlluminance: 0.05 
  },
  "PP5": { 
    avgHorizIlluminance: 0.85, 
    pointHorizIlluminance: 0.14, 
    illuminanceUniformity: 5, 
    pointVertIlluminance: 0.02 
  },
  
  // Public activity area subcategories
  "PA1": { 
    avgHorizIlluminance: 21, 
    pointHorizIlluminance: 7, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: 7 
  },
  "PA2": { 
    avgHorizIlluminance: 14, 
    pointHorizIlluminance: 4, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: 4 
  },
  "PA3": { 
    avgHorizIlluminance: 7, 
    pointHorizIlluminance: 2, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: 2 
  },
  
  // Connecting element subcategories
  "PE1": { 
    avgHorizIlluminance: 35, 
    pointHorizIlluminance: 17.5, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: 17.5 
  },
  "PE2": { 
    avgHorizIlluminance: "See Table 3.6", 
    pointHorizIlluminance: "See Table 3.6", 
    illuminanceUniformity: null, 
    pointVertIlluminance: "See Table 3.6" 
  },
  "PE3": { 
    avgHorizIlluminance: "Same as abutting areas, min. PA3", 
    pointHorizIlluminance: "Same as abutting areas, min. PP3", 
    illuminanceUniformity: null, 
    pointVertIlluminance: null 
  },
  
  // Outdoor car park subcategories
  "PC1": { 
    avgHorizIlluminance: 14, 
    pointHorizIlluminance: 3, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: 3 
  },
  "PC2": { 
    avgHorizIlluminance: 7, 
    pointHorizIlluminance: 1.5, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: 1 
  },
  "PC3": { 
    avgHorizIlluminance: 3.5, 
    pointHorizIlluminance: 0.7, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: null 
  },
  "PCD": { 
    avgHorizIlluminance: null, 
    pointHorizIlluminance: "> average & > 14", 
    illuminanceUniformity: null, 
    pointVertIlluminance: null 
  },
  "PCX": { 
    avgHorizIlluminance: 21, 
    pointHorizIlluminance: 5, 
    illuminanceUniformity: 8, 
    pointVertIlluminance: null 
  }
};

// Define all table categories and their descriptions
const categoryDescriptions = {
  "Road Reserves in Local Areas": [ // Renamed key
    "Collector roads or non-arterial roads which collect and distribute traffic in an area",
    "Local roads or streets used primarily for access to abutting properties",
    "Common area, forecourts of cluster housing"
  ],
  "Pedestrian and Cyclist Paths": [ // Renamed key
    "Pedestrian or cycle oriented pathway, e.g. footpaths, including walkways, lanes, park paths"
  ],
  "Public Activity Areas (Excluding Car Parks)": [ // Renamed key
    "Areas primarily for pedestrian use, e.g. city, town centers, shopping precincts, malls",
    "Transport terminals and interchanges, service areas"
  ],
  "Connecting Elements": [ // Renamed key
    "Subways, including associated ramps or stairways",
    "Steps and stairways, ramps, footbridges, pedestrian ways",
    "Ramps and footbridges associated with low use pathways"
  ],
  "Outdoor Car Parks": [ // Renamed key
    "Parking spaces, aisles and circulation roadways",
    "Designated parking spaces specifically intended for people with disabilities",
    "Any designated areas for pedestrians to cross"
  ]
};

// Define criteria rules by description
const criteriaRules = {
  "Parking spaces, aisles and circulation roadways": {
    defaultCriteria: {
      nightVehicle: "Low",
      pedActivity: "N/A",
      fearCrime: "Low",
      enhanceAmenity: "N/A"
    },
    criteriaCombinations: {
      "High,N/A,High,N/A": "PC1",
      "Medium,N/A,Medium,N/A": "PC2",
      "Low,N/A,Low,N/A": "PC3"
    }
  },
  "Designated parking spaces specifically intended for people with disabilities": {
    defaultCriteria: {
      nightVehicle: "N/A",
      pedActivity: "N/A",
      fearCrime: "N/A",
      enhanceAmenity: "N/A"
    },
    criteriaCombinations: {
      "N/A,N/A,N/A,N/A": "PCD"
    }
  },
  "Any designated areas for pedestrians to cross": {
    defaultCriteria: {
      nightVehicle: "N/A",
      pedActivity: "N/A",
      fearCrime: "N/A",
      enhanceAmenity: "N/A"
    },
    criteriaCombinations: {
      "N/A,N/A,N/A,N/A": "PCX"
    }
  },
  "Areas primarily for pedestrian use, e.g. city, town centers, shopping precincts, malls": {
    defaultCriteria: {
      nightVehicle: "N/A",
      pedActivity: "N/A",
      fearCrime: "High",
      enhanceAmenity: "High"
    },
    criteriaCombinations: {
      "N/A,N/A,High,High": "PA1",
      "Medium,N/A,Medium,Medium": "PA2",
      "Low,N/A,Low,N/A": "PA3"
    }
  },
  "Transport terminals and interchanges, service areas": {
    defaultCriteria: {
      nightVehicle: "High",
      pedActivity: "N/A",
      fearCrime: "High",
      enhanceAmenity: "High"
    },
    criteriaCombinations: {
      "High,N/A,High,High": "PA1",
      "Medium,N/A,Medium,Medium": "PA2",
      "Low,N/A,Low,N/A": "PA3"
    }
  },
  "Pedestrian or cycle oriented pathway, e.g. footpaths, including walkways, lanes, park paths": {
    defaultCriteria: {
      nightVehicle: "N/A",
      pedActivity: "Low",
      fearCrime: "Low",
      enhanceAmenity: "N/A"
    },
    criteriaCombinations: {
      "N/A,N/A,High,N/A": "PP1",
      "N/A,High,Medium,N/A": "PP2",
      "N/A,Medium,Medium,N/A": "PP3",
      "N/A,Medium,Low,N/A": "PP4",
      "N/A,Low,Low,N/A": "PP5"
    }
  },
  "Collector roads or non-arterial roads which collect and distribute traffic in an area": {
    defaultCriteria: {
      nightVehicle: "N/A",
      pedActivity: "Low",
      fearCrime: "Low",
      enhanceAmenity: "Low"
    },
    criteriaCombinations: {
      "N/A,N/A,High,N/A": "PR1",
      "N/A,High,Medium,High": "PR2",
      "N/A,Medium,Low,Medium": "PR3",
      "N/A,Low,Low,Low": "PR5"
    }
  },
  "Local roads or streets used primarily for access to abutting properties": {
    defaultCriteria: {
      nightVehicle: "N/A",
      pedActivity: "N/A",
      fearCrime: "N/A",
      enhanceAmenity: "N/A"
    },
    criteriaCombinations: {
      "N/A,N/A,High,N/A": "PR1",
      "N/A,High,Medium,High": "PR2",
      "N/A,Medium,Low,Medium": "PR3",
      "N/A,Low,Low,Low": "PR5",
      "N/A,N/A,N/A,N/A": "PR6"
    }
  },
  "Common area, forecourts of cluster housing": {
    defaultCriteria: {
      nightVehicle: "N/A",
      pedActivity: "Medium",
      fearCrime: "Low",
      enhanceAmenity: "Medium"
    },
    criteriaCombinations: {
      "N/A,N/A,High,N/A": "PR1",
      "N/A,High,Medium,High": "PR2",
      "N/A,Medium,Low,Medium": "PR3",
      "N/A,Low,Low,Low": "PR5"
    }
  },
  "Subways, including associated ramps or stairways": {
    defaultCriteria: {
      nightVehicle: "N/A",
      pedActivity: "N/A",
      fearCrime: "N/A",
      enhanceAmenity: "N/A"
    },
    criteriaCombinations: {
      "N/A,N/A,N/A,N/A": "PE1"
    }
  },
  "Steps and stairways, ramps, footbridges, pedestrian ways": {
    defaultCriteria: {
      nightVehicle: "N/A",
      pedActivity: "N/A",
      fearCrime: "N/A",
      enhanceAmenity: "N/A"
    },
    criteriaCombinations: {
      "N/A,N/A,N/A,N/A": "PE2"
    }
  },
  "Ramps and footbridges associated with low use pathways": {
    defaultCriteria: {
      nightVehicle: "N/A",
      pedActivity: "N/A",
      fearCrime: "N/A",
      enhanceAmenity: "N/A"
    },
    criteriaCombinations: {
      "N/A,N/A,N/A,N/A": "PE3"
    }
  }
};

// Function to initialize table options for a specific row
function updateTableOptions(index) {
  const tableRefSelect = document.getElementById(`table-ref-${index}`);
  const currentRowData = state.categoryPRows[index];

  if (!tableRefSelect) return;
  
  // Clear existing options
  tableRefSelect.innerHTML = '';
  
  const defaultOption = document.createElement('option');
  defaultOption.value = "";
  defaultOption.textContent = ""; // Changed from "Select..."
  tableRefSelect.appendChild(defaultOption);

  // Add table options
  Object.keys(categoryDescriptions).forEach(category => {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category;
    if (currentRowData && currentRowData.tableRef === category) {
      option.selected = true;
    }
    tableRefSelect.appendChild(option);
  });
  // Trigger description update if a category is pre-selected
  if (currentRowData && currentRowData.tableRef) {
    updateDescriptionOptions(index);
  }
}

// Function to update description options for a specific row when category changes
function updateDescriptionOptions(index) {
  const tableRefSelect = document.getElementById(`table-ref-${index}`);
  const descriptionSelect = document.getElementById(`description-${index}`);
  const currentRowData = state.categoryPRows[index];

  if (!tableRefSelect || !descriptionSelect || !currentRowData) return;

  const category = tableRefSelect.value;
  currentRowData.tableRef = category; // Update state

  // Clear existing options
  descriptionSelect.innerHTML = '';
  
  const defaultOption = document.createElement('option');
  defaultOption.value = "";
  defaultOption.textContent = ""; // Changed from "Select..."
  descriptionSelect.appendChild(defaultOption);

  // Add new options if a valid category is selected
  if (category && categoryDescriptions[category]) {
    const descriptions = categoryDescriptions[category];

    descriptions.forEach(desc => {
      const option = document.createElement('option');
      option.value = desc;
      option.textContent = desc;
      option.style.whiteSpace = "normal";
      option.style.wordWrap = "break-word";
      if (currentRowData.description === desc) {
        option.selected = true;
      }
      descriptionSelect.appendChild(option);
    });
  }
  // Trigger criteria update if a description is pre-selected
  if (currentRowData.description) {
     updateCriteria(index);
  } else {
     // Reset criteria if no description selected
     updateCriteria(index, true); // Pass reset flag
  }
}

// Function to update criteria options for a specific row when description changes
function updateCriteria(index, reset = false) {
  const descriptionSelect = document.getElementById(`description-${index}`);
  const nightVehicleSelect = document.getElementById(`night-vehicle-${index}`);
  const pedActivitySelect = document.getElementById(`ped-activity-${index}`);
  const fearCrimeSelect = document.getElementById(`fear-crime-${index}`);
  const enhanceAmenitySelect = document.getElementById(`enhance-amenity-${index}`);
  const currentRowData = state.categoryPRows[index];

  if (!descriptionSelect || !nightVehicleSelect || !pedActivitySelect ||
      !fearCrimeSelect || !enhanceAmenitySelect || !currentRowData) return;

  const description = descriptionSelect.value;
  currentRowData.description = description; // Update state

  const criteriaRule = criteriaRules[description];

  if (criteriaRule && !reset) {
    const defaultCriteria = criteriaRule.defaultCriteria;

    // Set criteria values from state or defaults
    nightVehicleSelect.value = currentRowData.nightVehicle || defaultCriteria.nightVehicle;
    pedActivitySelect.value = currentRowData.pedActivity || defaultCriteria.pedActivity;
    fearCrimeSelect.value = currentRowData.fearCrime || defaultCriteria.fearCrime;
    enhanceAmenitySelect.value = currentRowData.enhanceAmenity || defaultCriteria.enhanceAmenity;

    // Update state with potentially defaulted values
    currentRowData.nightVehicle = nightVehicleSelect.value;
    currentRowData.pedActivity = pedActivitySelect.value;
    currentRowData.fearCrime = fearCrimeSelect.value;
    currentRowData.enhanceAmenity = enhanceAmenitySelect.value;


    // Disable criteria fields that should be fixed based on description
    const disableCriteria = description === "Designated parking spaces specifically intended for people with disabilities" ||
                            description === "Any designated areas for pedestrians to cross" ||
                            description === "Subways, including associated ramps or stairways" ||
                            description === "Steps and stairways, ramps, footbridges, pedestrian ways" ||
                            description === "Ramps and footbridges associated with low use pathways";

    nightVehicleSelect.disabled = disableCriteria;
    pedActivitySelect.disabled = disableCriteria;
    fearCrimeSelect.disabled = disableCriteria;
    enhanceAmenitySelect.disabled = disableCriteria;

    // Update subcategory based on new criteria
    updateSubcategory(index);
  } else {
     // Reset criteria if no rule or reset flag is true
     nightVehicleSelect.value = '';
     pedActivitySelect.value = '';
     fearCrimeSelect.value = '';
     enhanceAmenitySelect.value = '';
     nightVehicleSelect.disabled = false;
     pedActivitySelect.disabled = false;
     fearCrimeSelect.disabled = false;
     enhanceAmenitySelect.disabled = false;
     updateSubcategory(index); // Update subcategory to reflect reset
  }
}

// Function to determine and update subcategory for a specific row based on criteria
function updateSubcategory(index) {
  const descriptionSelect = document.getElementById(`description-${index}`);
  const nightVehicleSelect = document.getElementById(`night-vehicle-${index}`);
  const pedActivitySelect = document.getElementById(`ped-activity-${index}`);
  const fearCrimeSelect = document.getElementById(`fear-crime-${index}`);
  const enhanceAmenitySelect = document.getElementById(`enhance-amenity-${index}`);
  const subcategoryElement = document.getElementById(`subcategory-${index}`);
  const currentRowData = state.categoryPRows[index];

  if (!descriptionSelect || !nightVehicleSelect || !pedActivitySelect ||
      !fearCrimeSelect || !enhanceAmenitySelect || !subcategoryElement || !currentRowData) return;

  const description = descriptionSelect.value;
  const nightVehicle = nightVehicleSelect.value;
  const pedActivity = pedActivitySelect.value;
  const fearCrime = fearCrimeSelect.value;
  const enhanceAmenity = enhanceAmenitySelect.value;

  // Update state
  currentRowData.nightVehicle = nightVehicle;
  currentRowData.pedActivity = pedActivity;
  currentRowData.fearCrime = fearCrime;
  currentRowData.enhanceAmenity = enhanceAmenity;

  // Create criteria key
  const criteriaKey = `${nightVehicle},${pedActivity},${fearCrime},${enhanceAmenity}`;

  // Get rules for this description
  const criteriaRule = criteriaRules[description];
  let subcategory = "N/A"; // Default if no match

  if (criteriaRule && criteriaRule.criteriaCombinations) {
    // Try to find matching subcategory
    subcategory = criteriaRule.criteriaCombinations[criteriaKey] || "N/A";
  }

  // Update subcategory display and state
  subcategoryElement.textContent = subcategory;
  currentRowData.subcategory = subcategory;

  // Update requirements based on subcategory
  updateRequirements(subcategory, index);
}


// Function to update requirements for a specific row based on subcategory
function updateRequirements(subcategory, index) {
  const reqs = subcategoryRequirements[subcategory];
  const currentRowData = state.categoryPRows[index];

  if (!currentRowData) return;

  // Update min req fields in the DOM
  const avgHorizReq = document.getElementById(`avg-horiz-req-${index}`);
  const pointHorizReq = document.getElementById(`point-horiz-req-${index}`);
  const illuminanceUnifReq = document.getElementById(`illuminance-unif-req-${index}`);
  const pointVertReq = document.getElementById(`point-vert-req-${index}`);

  if (reqs) {
    if (avgHorizReq) {
      avgHorizReq.textContent = reqs.avgHorizIlluminance !== null ? reqs.avgHorizIlluminance : '-';
    }
    if (pointHorizReq) {
      pointHorizReq.textContent = typeof reqs.pointHorizIlluminance === 'string' ?
                                  reqs.pointHorizIlluminance :
                                  (reqs.pointHorizIlluminance !== null ? reqs.pointHorizIlluminance : '-');
    }
    if (illuminanceUnifReq) {
      illuminanceUnifReq.textContent = reqs.illuminanceUniformity !== null ? reqs.illuminanceUniformity : '-';
    }
    if (pointVertReq) {
      pointVertReq.textContent = reqs.pointVertIlluminance !== null ? reqs.pointVertIlluminance : '-';
    }
  } else {
    // Clear requirements if subcategory is invalid
    if (avgHorizReq) avgHorizReq.textContent = '-';
    if (pointHorizReq) pointHorizReq.textContent = '-';
    if (illuminanceUnifReq) illuminanceUnifReq.textContent = '-';
    if (pointVertReq) pointVertReq.textContent = '-';
  }

  // Check compliance for the row
  checkCompliance(index);
}


// Function to check compliance for a specific row
function checkCompliance(index) {
  const subcategoryElement = document.getElementById(`subcategory-${index}`);
  const currentRowData = state.categoryPRows[index];

  if (!subcategoryElement || !currentRowData) return;

  const subcategory = subcategoryElement.textContent;
  const reqs = subcategoryRequirements[subcategory];

  // Get measured value elements
  const avgHorizMeasuredEl = document.getElementById(`avg-horiz-measured-${index}`);
  const pointHorizMeasuredEl = document.getElementById(`point-horiz-measured-${index}`);
  const illuminanceUnifMeasuredEl = document.getElementById(`illuminance-unif-measured-${index}`);
  const pointVertMeasuredEl = document.getElementById(`point-vert-measured-${index}`);

  // Update state with current measured values
  currentRowData.avgHorizMeasured = avgHorizMeasuredEl ? parseFloat(avgHorizMeasuredEl.value) : null;
  currentRowData.pointHorizMeasured = pointHorizMeasuredEl ? parseFloat(pointHorizMeasuredEl.value) : null;
  currentRowData.illuminanceUnifMeasured = illuminanceUnifMeasuredEl ? parseFloat(illuminanceUnifMeasuredEl.value) : null;
  currentRowData.pointVertMeasured = pointVertMeasuredEl ? parseFloat(pointVertMeasuredEl.value) : null;

  let isRowCompliant = true; // Assume compliant initially for the row

  if (reqs) {
    // Check compliance for each parameter and update visual indicators
    const checkParam = (measuredEl, measuredValue, reqValue) => {
      let isCompliant = true; // Default to compliant if req is null or not a number
      if (measuredEl && reqValue !== null && typeof reqValue === 'number' && !isNaN(measuredValue)) {
        isCompliant = measuredValue >= reqValue;
        measuredEl.parentElement.classList.remove('compliant', 'non-compliant');
        measuredEl.parentElement.classList.add(isCompliant ? 'compliant' : 'non-compliant');
      } else if (measuredEl) {
         measuredEl.parentElement.classList.remove('compliant', 'non-compliant'); // Clear if no req
      }
      return isCompliant;
    };

    const checkUniformity = (measuredEl, measuredValue, reqValue) => {
       let isCompliant = true; // Default to compliant if req is null or not a number
       if (measuredEl && reqValue !== null && typeof reqValue === 'number' && !isNaN(measuredValue)) {
         isCompliant = measuredValue <= reqValue; // Lower is better for uniformity
         measuredEl.parentElement.classList.remove('compliant', 'non-compliant');
         measuredEl.parentElement.classList.add(isCompliant ? 'compliant' : 'non-compliant');
       } else if (measuredEl) {
          measuredEl.parentElement.classList.remove('compliant', 'non-compliant'); // Clear if no req
       }
       return isCompliant;
    };

    const avgHorizCompliant = checkParam(avgHorizMeasuredEl, currentRowData.avgHorizMeasured, reqs.avgHorizIlluminance);
    const pointHorizCompliant = checkParam(pointHorizMeasuredEl, currentRowData.pointHorizMeasured, reqs.pointHorizIlluminance);
    const illumUnifCompliant = checkUniformity(illuminanceUnifMeasuredEl, currentRowData.illuminanceUnifMeasured, reqs.illuminanceUniformity);
    const pointVertCompliant = checkParam(pointVertMeasuredEl, currentRowData.pointVertMeasured, reqs.pointVertIlluminance);

    // Determine overall row compliance
    isRowCompliant = avgHorizCompliant && pointHorizCompliant && illumUnifCompliant && pointVertCompliant;

  } else {
    // If no requirements (invalid subcategory), clear compliance styles
    if (avgHorizMeasuredEl) avgHorizMeasuredEl.parentElement.classList.remove('compliant', 'non-compliant');
    if (pointHorizMeasuredEl) pointHorizMeasuredEl.parentElement.classList.remove('compliant', 'non-compliant');
    if (illuminanceUnifMeasuredEl) illuminanceUnifMeasuredEl.parentElement.classList.remove('compliant', 'non-compliant');
    if (pointVertMeasuredEl) pointVertMeasuredEl.parentElement.classList.remove('compliant', 'non-compliant');
    isRowCompliant = false; // Consider invalid subcategory as non-compliant
  }

  // Update overall compliance status display (This might need adjustment if showing per-row status)
  // For now, let's assume the global display reflects the status of the *last checked* row.
  // A better approach would be to check all rows.
  const complianceStatusDiv = document.getElementById('compliance-status');
  const overallStatusSpan = document.getElementById('overall-status');
  if (complianceStatusDiv && overallStatusSpan) {
    complianceStatusDiv.style.display = 'block';
    overallStatusSpan.textContent = isRowCompliant ? 'COMPLIANT' : 'NON-COMPLIANT';
    overallStatusSpan.className = isRowCompliant ? 'pass' : 'fail';
  }
}


// Add CSS classes for compliance indicators (can remain global)
function addComplianceStyles() {
  // Check if styles already exist
  if (!document.getElementById('compliance-styles')) {
    const styleElement = document.createElement('style');
    styleElement.id = 'compliance-styles';
    styleElement.textContent = `
      .compliant {
        background-color: #c8e6c9 !important;
      }
      .non-compliant {
        background-color: #ffcdd2 !important;
      }
    `;
    document.head.appendChild(styleElement);
  }
}

// Function to populate the Category P table body dynamically based on state.categoryPRows
function populateCategoryPTable() { // Remove export keyword here
  const tableBody = document.getElementById('catp-table-body');
  if (!tableBody) {
    console.error('Category P table body (#catp-table-body) not found.');
    return;
  }
  tableBody.innerHTML = ''; // Clear existing rows

  // Loop through the state array and create rows
  state.categoryPRows.forEach((rowData, index) => {
    const tr = document.createElement('tr');
    let cell;

    // Column 0: Item No.
    cell = document.createElement('td');
    cell.className = 'col-item-no';
    cell.textContent = index + 1;
    tr.appendChild(cell);

    // Column 1: Table Reference
    cell = document.createElement('td');
    cell.className = 'col-table-ref';
    const tableRefSelect = document.createElement('select');
    tableRefSelect.id = `table-ref-${index}`;
    tableRefSelect.className = 'table-select';
    // Options added later by updateTableOptions(index)
    cell.appendChild(tableRefSelect);
    tr.appendChild(cell);

    // Column 2 & 3: Description (colspan=2)
    cell = document.createElement('td');
    cell.colSpan = 2;
    cell.className = 'col-description';
    const descriptionSelect = document.createElement('select');
    descriptionSelect.id = `description-${index}`;
    descriptionSelect.className = 'table-select';
    // Options added later by updateDescriptionOptions(index)
    cell.appendChild(descriptionSelect);
    tr.appendChild(cell);

    // Column 4: Night Vehicle
    cell = document.createElement('td');
    cell.className = 'col-night-vehicle';
    const nightVehicleSelect = document.createElement('select');
    nightVehicleSelect.id = `night-vehicle-${index}`;
    nightVehicleSelect.className = 'criteria-select';
    ['', 'N/A', 'Low', 'Medium', 'High'].forEach(val => {
      const opt = document.createElement('option'); opt.value = val; opt.text = val || ''; // Changed from 'Select...'
      if (rowData.nightVehicle === val) opt.selected = true;
      nightVehicleSelect.appendChild(opt);
    });
    cell.appendChild(nightVehicleSelect);
    tr.appendChild(cell);

    // Column 5: Ped Activity
    cell = document.createElement('td');
    cell.className = 'col-ped-activity';
    const pedActivitySelect = document.createElement('select');
    pedActivitySelect.id = `ped-activity-${index}`;
    pedActivitySelect.className = 'criteria-select';
    ['', 'N/A', 'Low', 'Medium', 'High'].forEach(val => {
      const opt = document.createElement('option'); opt.value = val; opt.text = val || ''; // Changed from 'Select...'
      if (rowData.pedActivity === val) opt.selected = true;
      pedActivitySelect.appendChild(opt);
    });
    cell.appendChild(pedActivitySelect);
    tr.appendChild(cell);

    // Column 6: Fear Crime
    cell = document.createElement('td');
    cell.className = 'col-fear-crime';
    const fearCrimeSelect = document.createElement('select');
    fearCrimeSelect.id = `fear-crime-${index}`;
    fearCrimeSelect.className = 'criteria-select';
    ['', 'N/A', 'Low', 'Medium', 'High'].forEach(val => {
      const opt = document.createElement('option'); opt.value = val; opt.text = val || ''; // Changed from 'Select...'
      if (rowData.fearCrime === val) opt.selected = true;
      fearCrimeSelect.appendChild(opt);
    });
    cell.appendChild(fearCrimeSelect);
    tr.appendChild(cell);

    // Column 7: Enhance Amenity
    cell = document.createElement('td');
    cell.className = 'col-enhance-amenity';
    const enhanceAmenitySelect = document.createElement('select');
    enhanceAmenitySelect.id = `enhance-amenity-${index}`;
    enhanceAmenitySelect.className = 'criteria-select';
    ['', 'N/A', 'Low', 'Medium', 'High'].forEach(val => {
      const opt = document.createElement('option'); opt.value = val; opt.text = val || ''; // Changed from 'Select...'
      if (rowData.enhanceAmenity === val) opt.selected = true;
      enhanceAmenitySelect.appendChild(opt);
    });
    cell.appendChild(enhanceAmenitySelect);
    tr.appendChild(cell);

    // Column 8: Applicable Subcategory (Output)
    cell = document.createElement('td');
    cell.className = 'col-subcategory';
    cell.id = `subcategory-${index}`;
    cell.textContent = rowData.tableRef ? (rowData.subcategory || 'N/A') : ''; // Show only if tableRef selected
    tr.appendChild(cell);

    // Column 9: Environmental Zone
    cell = document.createElement('td');
    cell.className = 'col-env-zone';
    const envZoneSelect = document.createElement('select');
    envZoneSelect.id = `env-zone-${index}`;
    envZoneSelect.className = 'criteria-select';
    // Add placeholder if no tableRef selected
    if (!rowData.tableRef) {
        const ph = document.createElement('option'); ph.value = ""; ph.text = ""; ph.selected = true; envZoneSelect.appendChild(ph);
    }
    ['Urban', 'Rural'].forEach(val => {
      const opt = document.createElement('option'); opt.value = val; opt.text = val;
      // Select stored value only if tableRef is also selected
      if (rowData.tableRef && rowData.envZone === val) opt.selected = true;
      envZoneSelect.appendChild(opt);
    });
    // Set default 'Urban' only if tableRef is selected and no value exists
    if (rowData.tableRef && !rowData.envZone) {
        envZoneSelect.value = 'Urban';
        rowData.envZone = 'Urban'; // Update state
    }
    envZoneSelect.disabled = !rowData.tableRef; // Disable if no tableRef
    cell.appendChild(envZoneSelect);
    tr.appendChild(cell);

    // Column 10: Cleaning Frequency
    cell = document.createElement('td');
    cell.className = 'col-cleaning-freq';
    const cleaningFreqSelect = document.createElement('select');
    cleaningFreqSelect.id = `cleaning-freq-${index}`;
    cleaningFreqSelect.className = 'criteria-select';
    // Add placeholder if no tableRef selected
    if (!rowData.tableRef) {
        const ph = document.createElement('option'); ph.value = ""; ph.text = ""; ph.selected = true; cleaningFreqSelect.appendChild(ph);
    }
    ['36', '48', '60', '72'].forEach(val => {
      const opt = document.createElement('option'); opt.value = val; opt.text = val;
      // Select stored value only if tableRef is also selected
      if (rowData.tableRef && rowData.cleaningFreq == val) opt.selected = true;
      cleaningFreqSelect.appendChild(opt);
    });
     // Set default '48' only if tableRef is selected and no value exists
    if (rowData.tableRef && !rowData.cleaningFreq) {
        cleaningFreqSelect.value = '48';
        rowData.cleaningFreq = 48; // Update state
    }
    cleaningFreqSelect.disabled = !rowData.tableRef; // Disable if no tableRef
    cell.appendChild(cleaningFreqSelect);
    tr.appendChild(cell);

    // Column 11: LDD Factor (Output)
    cell = document.createElement('td');
    cell.className = 'col-ldd-factor';
    cell.id = `ldd-factor-${index}`;
    // Display only if tableRef selected and value exists
    cell.textContent = (rowData.tableRef && rowData.lddFactor !== null) ? rowData.lddFactor.toFixed(2) : '';
    tr.appendChild(cell);

    // Column 12: Annual Hours
    cell = document.createElement('td');
    cell.className = 'col-annual-hours';
    const annualHoursInput = document.createElement('input');
    annualHoursInput.type = 'number';
    annualHoursInput.id = `annual-hours-${index}`;
     // Set default '4500' only if tableRef is selected and no value exists
    if (rowData.tableRef && rowData.annualHours === null) {
        rowData.annualHours = 4500; // Update state with default
    }
    annualHoursInput.value = (rowData.tableRef && rowData.annualHours !== null) ? rowData.annualHours : ''; // Show value only if tableRef selected
    annualHoursInput.step = '100';
    annualHoursInput.className = 'table-input';
    annualHoursInput.disabled = !rowData.tableRef; // Disable if no tableRef
    cell.appendChild(annualHoursInput);
    tr.appendChild(cell);

    // Column 13: L70 Hours
    cell = document.createElement('td');
    cell.className = 'col-l70-hours';
    const l70HoursInput = document.createElement('input');
    l70HoursInput.type = 'number';
    l70HoursInput.id = `l70-hours-${index}`;
    // Set default '100000' only if tableRef is selected and no value exists
    if (rowData.tableRef && rowData.l70Hours === null) {
        rowData.l70Hours = 100000; // Update state with default
    }
    l70HoursInput.value = (rowData.tableRef && rowData.l70Hours !== null) ? rowData.l70Hours : ''; // Show value only if tableRef selected
    l70HoursInput.step = '1000';
    l70HoursInput.className = 'table-input';
    l70HoursInput.disabled = !rowData.tableRef; // Disable if no tableRef
    cell.appendChild(l70HoursInput);
    tr.appendChild(cell);

    // Column 14: Maintenance Factor (Output)
    cell = document.createElement('td');
    cell.className = 'col-maintenance-factor';
    cell.id = `maintenance-factor-${index}`;
    // Display only if tableRef selected and value exists
    cell.textContent = (rowData.tableRef && rowData.maintenanceFactor !== null) ? rowData.maintenanceFactor.toFixed(2) : '';
    tr.appendChild(cell);

    // Column 15: Avg Horiz Measured (Result)
    cell = document.createElement('td');
    cell.className = 'col-avg-horiz-measured'; // Keep class for potential styling/selection
    const avgHorizMeasured = document.createElement('input');
    avgHorizMeasured.type = 'number';
    avgHorizMeasured.id = `avg-horiz-measured-${index}`;
    avgHorizMeasured.value = (rowData.tableRef && rowData.avgHorizMeasured !== null) ? rowData.avgHorizMeasured : '';
    avgHorizMeasured.step = '0.1';
    avgHorizMeasured.className = 'table-input';
    avgHorizMeasured.disabled = !rowData.tableRef; // Disable if no tableRef
    cell.appendChild(avgHorizMeasured);
    tr.appendChild(cell);

    // Column 16: Avg Horiz Req (Output)
    cell = document.createElement('td');
    cell.className = 'col-avg-horiz-req'; // Keep class
    cell.id = `avg-horiz-req-${index}`;
    // Value set by updateRequirements, but only display if tableRef selected
    cell.textContent = rowData.tableRef ? (cell.textContent || '-') : ''; // Preserve calculated value if exists, else show '-' or blank
    tr.appendChild(cell);

    // Column 17: Point Horiz Measured (Result)
    cell = document.createElement('td');
    cell.className = 'col-point-horiz-measured'; // Keep class
    const pointHorizMeasured = document.createElement('input');
    pointHorizMeasured.type = 'number';
    pointHorizMeasured.id = `point-horiz-measured-${index}`;
    pointHorizMeasured.value = (rowData.tableRef && rowData.pointHorizMeasured !== null) ? rowData.pointHorizMeasured : '';
    pointHorizMeasured.step = '0.1';
    pointHorizMeasured.className = 'table-input';
    pointHorizMeasured.disabled = !rowData.tableRef; // Disable if no tableRef
    cell.appendChild(pointHorizMeasured);
    tr.appendChild(cell);

    // Column 18: Point Horiz Req (Output)
    cell = document.createElement('td');
    cell.className = 'col-point-horiz-req'; // Keep class
    cell.id = `point-horiz-req-${index}`;
    // Value set by updateRequirements, but only display if tableRef selected
    cell.textContent = rowData.tableRef ? (cell.textContent || '-') : '';
    tr.appendChild(cell);

    // Column 19: Illuminance Unif Measured (Result)
    cell = document.createElement('td');
    cell.className = 'col-illum-unif-measured'; // Keep class
    const illuminanceUnifMeasured = document.createElement('input');
    illuminanceUnifMeasured.type = 'number';
    illuminanceUnifMeasured.id = `illuminance-unif-measured-${index}`;
    illuminanceUnifMeasured.value = (rowData.tableRef && rowData.illuminanceUnifMeasured !== null) ? rowData.illuminanceUnifMeasured : '';
    illuminanceUnifMeasured.step = '0.01';
    illuminanceUnifMeasured.className = 'table-input';
    illuminanceUnifMeasured.disabled = !rowData.tableRef; // Disable if no tableRef
    cell.appendChild(illuminanceUnifMeasured);
    tr.appendChild(cell);

    // Column 20: Illuminance Unif Req (Output)
    cell = document.createElement('td');
    cell.className = 'col-illum-unif-req'; // Keep class
    cell.id = `illuminance-unif-req-${index}`;
    // Value set by updateRequirements, but only display if tableRef selected
    cell.textContent = rowData.tableRef ? (cell.textContent || '-') : '';
    tr.appendChild(cell);

    // Column 21: Point Vert Measured (Result)
    cell = document.createElement('td');
    cell.className = 'col-point-vert-measured'; // Keep class
    const pointVertMeasured = document.createElement('input');
    pointVertMeasured.type = 'number';
    pointVertMeasured.id = `point-vert-measured-${index}`;
    pointVertMeasured.value = (rowData.tableRef && rowData.pointVertMeasured !== null) ? rowData.pointVertMeasured : '';
    pointVertMeasured.step = '0.1';
    pointVertMeasured.className = 'table-input';
    pointVertMeasured.disabled = !rowData.tableRef; // Disable if no tableRef
    cell.appendChild(pointVertMeasured);
    tr.appendChild(cell);

    // Column 22: Point Vert Req (Output)
    cell = document.createElement('td');
    cell.className = 'col-point-vert-req'; // Keep class
    cell.id = `point-vert-req-${index}`;
    // Value set by updateRequirements, but only display if tableRef selected
    cell.textContent = rowData.tableRef ? (cell.textContent || '-') : '';
    tr.appendChild(cell);

    tableBody.appendChild(tr);

    // Initialize options and listeners for the newly created row elements
    updateTableOptions(index); // Populates table ref select and triggers description update
    setupRowEventListeners(index); // Setup listeners for this specific row's inputs/selects

    // Trigger initial calculations only if a tableRef is selected
    if (rowData.tableRef) {
        calculateMaintenanceFactor(index);
        // Initial subcategory/requirement update is handled via updateTableOptions -> updateDescriptionOptions -> updateCriteria chain
        checkCompliance(index); // Ensure compliance is checked based on potentially loaded state
    } else {
        // Ensure compliance styles are cleared if row is blank
        checkCompliance(index);
    }
  });
}


// Sets up event listeners for a specific row's interactive elements
function setupRowEventListeners(index) {
  const tableRefSelect = document.getElementById(`table-ref-${index}`);
  const descriptionSelect = document.getElementById(`description-${index}`);
  const nightVehicleSelect = document.getElementById(`night-vehicle-${index}`);
  const pedActivitySelect = document.getElementById(`ped-activity-${index}`);
  const fearCrimeSelect = document.getElementById(`fear-crime-${index}`);
  const enhanceAmenitySelect = document.getElementById(`enhance-amenity-${index}`);
  const avgHorizMeasured = document.getElementById(`avg-horiz-measured-${index}`);
  const pointHorizMeasured = document.getElementById(`point-horiz-measured-${index}`);
  const illuminanceUnifMeasured = document.getElementById(`illuminance-unif-measured-${index}`);
  const pointVertMeasured = document.getElementById(`point-vert-measured-${index}`);
  const envZoneSelect = document.getElementById(`env-zone-${index}`);
  const cleaningFreqSelect = document.getElementById(`cleaning-freq-${index}`);
  const annualHoursInput = document.getElementById(`annual-hours-${index}`);
  const l70HoursInput = document.getElementById(`l70-hours-${index}`);
  const currentRowData = state.categoryPRows[index]; // Get the data object for this row

  if (!currentRowData) return; // Exit if row data doesn't exist

  // Add listeners and update state on change/input
  if (tableRefSelect) tableRefSelect.addEventListener('change', () => updateDescriptionOptions(index));
  if (descriptionSelect) descriptionSelect.addEventListener('change', () => updateCriteria(index));
  if (nightVehicleSelect) nightVehicleSelect.addEventListener('change', () => updateSubcategory(index));
  if (pedActivitySelect) pedActivitySelect.addEventListener('change', () => updateSubcategory(index));
  if (fearCrimeSelect) fearCrimeSelect.addEventListener('change', () => updateSubcategory(index));
  if (enhanceAmenitySelect) enhanceAmenitySelect.addEventListener('change', () => updateSubcategory(index));

  if (avgHorizMeasured) avgHorizMeasured.addEventListener('input', (e) => {
    currentRowData.avgHorizMeasured = parseFloat(e.target.value) || null;
    checkCompliance(index);
  });
  if (pointHorizMeasured) pointHorizMeasured.addEventListener('input', (e) => {
     currentRowData.pointHorizMeasured = parseFloat(e.target.value) || null;
     checkCompliance(index);
  });
  if (illuminanceUnifMeasured) illuminanceUnifMeasured.addEventListener('input', (e) => {
     currentRowData.illuminanceUnifMeasured = parseFloat(e.target.value) || null;
     checkCompliance(index);
  });
  if (pointVertMeasured) pointVertMeasured.addEventListener('input', (e) => {
     currentRowData.pointVertMeasured = parseFloat(e.target.value) || null;
     checkCompliance(index);
  });

  if (envZoneSelect) envZoneSelect.addEventListener('change', (e) => {
    currentRowData.envZone = e.target.value;
    calculateMaintenanceFactor(index);
  });
  if (cleaningFreqSelect) cleaningFreqSelect.addEventListener('change', (e) => {
    currentRowData.cleaningFreq = parseInt(e.target.value, 10);
    calculateMaintenanceFactor(index);
  });
  if (annualHoursInput) annualHoursInput.addEventListener('input', (e) => {
    currentRowData.annualHours = parseInt(e.target.value, 10) || 0;
    calculateMaintenanceFactor(index);
  });
  if (l70HoursInput) l70HoursInput.addEventListener('input', (e) => {
    currentRowData.l70Hours = parseInt(e.target.value, 10) || 0;
    calculateMaintenanceFactor(index);
  });
}


// Initialize the module
function init() {
  addComplianceStyles();
  populateCategoryPTable(); // Populate the table dynamically based on state.categoryPRows
}

// Function to calculate LDD, LLD, and LLF for a specific row
function calculateMaintenanceFactor(index) {
  const currentRowData = state.categoryPRows[index];
  if (!currentRowData) return;

  const envZone = currentRowData.envZone || 'Urban';
  const cleaningFreq = currentRowData.cleaningFreq || 48;
  const annualHours = currentRowData.annualHours || 4500;
  const l70Hours = currentRowData.l70Hours || 100000;

  const lddFactorOutput = document.getElementById(`ldd-factor-${index}`);
  const maintenanceFactorOutput = document.getElementById(`maintenance-factor-${index}`);
  const lldNote = document.getElementById('lld-note'); // Keep global note ID

  // 1. Calculate LDD
  let ldd = 0.88; // Default fallback
  if (lddFactors[envZone] && lddFactors[envZone][cleaningFreq]) {
    ldd = lddFactors[envZone][cleaningFreq];
  }
  currentRowData.lddFactor = ldd; // Store in state
  if (lddFactorOutput) {
    lddFactorOutput.textContent = ldd.toFixed(2);
  }

  // 2. Calculate LLD (Simplified Linear)
  let lld = 1.0; // Default if calculation inputs are invalid
  if (l70Hours > 0 && annualHours >= 0 && cleaningFreq > 0) {
    const totalOperatingHours = (cleaningFreq / 12) * annualHours;
    lld = Math.max(0.7, 1.0 - (0.3 * (totalOperatingHours / l70Hours)));
  }
  // No need to store LLD in state unless required elsewhere

  // 3. Calculate LLF (Maintenance Factor)
  const llf = ldd * lld;
  currentRowData.maintenanceFactor = llf; // Store in state
  if (maintenanceFactorOutput) {
    maintenanceFactorOutput.textContent = llf.toFixed(2);
  }

  // 4. Show the note (only needs to happen once)
  if (lldNote && lldNote.style.display === 'none') {
    lldNote.style.display = 'block';
  }

  // console.log(`Row ${index} Maintenance Calc: Zone=${envZone}, Freq=${cleaningFreq}, AnnualHrs=${annualHours}, L70=${l70Hours} => LDD=${ldd.toFixed(2)}, LLD=${lld.toFixed(3)}, LLF=${llf.toFixed(2)}`);
}


export { init, populateCategoryPTable }; // Export init and the population function
