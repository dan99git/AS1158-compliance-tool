// tableManager.js - Spec table population and management

import { state } from './globals.js';
import { calculateRowCompliance } from './rowCalculations.js';

// Populate the specification table
export function populateSpecTable() {
  const tableBody = document.getElementById('spec-table-body');
  tableBody.innerHTML = '';

  // Ensure at least one row exists and initialize with the correct, leaner structure
  if (state.specRows.length === 0) {
    for (let i = 0; i < 5; i++) {
      state.specRows.push({
        symbol: '',
        quant: '',
        tilt: state.tiltAngle,
        luminaireFile: '', // Reference to the key in state.loadedIESData
        complianceResults: {},
        category: '',
        mountingHeight: 6.0 // Default mounting height
      });
    }
  }

  state.specRows.forEach((row, index) => {
    const tr = document.createElement('tr');
    let cell;

    // Column 0: Item No.
    cell = document.createElement('td');
    cell.className = 'col-item-no';
    cell.textContent = index + 1; // Line item number (1-based index)
    tr.appendChild(cell); // 0th col

    // Column 1: Luminaire Make and Model
    cell = document.createElement('td');
    cell.className = 'col-make-model';
    const selectElement = document.createElement('select');
    selectElement.className = 'luminaire-select';
    // Add a class to hide the arrow if no selection
    if (!row.luminaireFile) {
      selectElement.classList.add('no-arrow');
    }
    
    // Add default empty option (blank text for printing)
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = ''; // Changed from 'Select Luminaire'
    selectElement.appendChild(defaultOption);
    
    // Add options for each available luminaire
    state.availableLuminaires.forEach(file => {
      const option = document.createElement('option');
      option.value = file;
      // Clean up the display name
      const displayName = file.replace('.md', '');
      option.textContent = displayName;
      if (row.luminaireFile === file) {
        option.selected = true;
      }
      selectElement.appendChild(option);
    });

    // Add change event listener
    selectElement.addEventListener('change', function(e) {
      const selectedFile = e.target.value;
      if (selectedFile) {
        // Set default category to "LATMs, roundabouts, car parks" if none exists
        if (!row.category) {
          row.category = 'LATMs, roundabouts, car parks';
        }
        loadStoredFileIntoRow(selectedFile, index);
      } else {
        // If cleared, re-render to update UI
        row.luminaireFile = '';
        populateSpecTable();
      }
    });

    cell.appendChild(selectElement);
    tr.appendChild(cell); // 1st col

    // If no luminaire is selected, render all data cells as empty
    if (!row.luminaireFile) {
      // Adjusted loop: Generate 19 empty cells (for columns 2 to 20) to match the 21 headers after column removal
      for (let i = 2; i <= 20; i++) { 
        cell = document.createElement('td');
        cell.textContent = '';
        tr.appendChild(cell);
      }
      tableBody.appendChild(tr);
      return; // Stop processing this row
    }

    // Column 2: Symbol
    cell = document.createElement('td');
    cell.className = 'col-symbol';
    const symbolInput = document.createElement('input');
    symbolInput.type = 'text';
    symbolInput.value = row.symbol || '';
    symbolInput.addEventListener('change', (e) => { row.symbol = e.target.value; });
    cell.appendChild(symbolInput);
    tr.appendChild(cell); // 2nd col

    // Column 3: Quant.
    cell = document.createElement('td');
    cell.className = 'col-quant';
    const quantInput = document.createElement('input');
    quantInput.type = 'number';
    quantInput.value = row.quant || '';
    quantInput.addEventListener('change', (e) => { row.quant = e.target.value; });
    cell.appendChild(quantInput);
    tr.appendChild(cell); // 3rd col

    // Column 4: Luminous flux
    cell = document.createElement('td');
    cell.className = 'col-lumens';
    // Fetch data from loadedIESData using the row's luminaireFile reference
    const luminaireFileRef = row.luminaireFile;
    const iesData = luminaireFileRef ? state.loadedIESData[luminaireFileRef] : null;
    const luminaireData = iesData ? iesData.luminaireData : null;
    const totalLumens = luminaireData ? 
      (luminaireData['Lumens per Lamp'] || 0) * (luminaireData['Number of Lamps'] || 0) : 0;
    cell.textContent = totalLumens.toFixed(1);
    tr.appendChild(cell); // 4th col

    // Column 5: Mounting Height
    cell = document.createElement('td');
    cell.className = 'col-height';
    const heightInput = document.createElement('input');
    heightInput.type = 'number';
    heightInput.step = '0.1';
    heightInput.value = row.mountingHeight || 6.0; // Default to 6.0 meters
    heightInput.addEventListener('change', function(e) {
      row.mountingHeight = parseFloat(e.target.value) || 6.0;
      calculateRowCompliance(index);
      populateSpecTable();
    });
    cell.appendChild(heightInput);
    tr.appendChild(cell); // 5th col

    // Column 6: Tilt
    cell = document.createElement('td');
    cell.className = 'col-tilt';
    const tiltInput = document.createElement('input');
    tiltInput.type = 'number';
    tiltInput.value = row.tilt || 0;
    tiltInput.addEventListener('change', function(e) {
      row.tilt = parseFloat(e.target.value) || 0;
      // Recalculate compliance when tilt changes
      calculateRowCompliance(index);
      populateSpecTable();
    });
    cell.appendChild(tiltInput);
    tr.appendChild(cell); // 6th col

    // Column 7: Category P Application
    cell = document.createElement('td');
    cell.className = 'col-category';
    const categoryInput = document.createElement('select');
    const options = ['', 'LATMs, roundabouts, car parks', 'Subcategories PR and PP', 'Subcategories PA and PE'];
    options.forEach(optionValue => {
      const option = document.createElement('option');
      option.value = optionValue;
      option.text = optionValue;
      if (row.category === optionValue) {
        option.selected = true;
      }
      categoryInput.appendChild(option);
    });

    // Add change listener to update calculations when category changes
    categoryInput.addEventListener('change', function(e) {
      row.category = e.target.value;
      calculateRowCompliance(index);
      populateSpecTable();
    });

    cell.appendChild(categoryInput);
    tr.appendChild(cell); // 7th col

    // Removed DGIP Lower Angle (65°) data cell generation
    
    // Removed DGIP Upper Angle (85°) data cell generation
    
    // Column: DGIP Max Angle
    cell = document.createElement('td');
    cell.className = 'col-dgip-max-angle';
    if (row.complianceResults && row.complianceResults.DGIP && row.complianceResults.DGIP.criticalAngle) {
      const criticalAngle = row.complianceResults.DGIP.criticalAngle;
      cell.textContent = criticalAngle;
    }
    tr.appendChild(cell);
    
    // Column: I max (cd)
    cell = document.createElement('td');
    cell.className = 'col-intensity';
    const imax = row.complianceResults && row.complianceResults.DGIP ? row.complianceResults.DGIP.I_max : '';
    cell.textContent = imax !== '' ? Math.round(imax) : '';
    tr.appendChild(cell);

    // Column 12: LR
    cell = document.createElement('td');
    cell.className = 'col-lr';
    // Fetch LR from loadedIESData
    cell.textContent = luminaireData ? (luminaireData['Length (LR)'] || '') : '';
    tr.appendChild(cell);

    // Column 13: LP
    cell = document.createElement('td');
    cell.className = 'col-lp';
    // Fetch LP from loadedIESData
    cell.textContent = luminaireData ? (luminaireData['Width (LP)'] || '') : '';
    tr.appendChild(cell);

    // Column 14: LA (M2)
    cell = document.createElement('td');
    cell.className = 'col-al';
    cell.textContent = row.complianceResults && row.complianceResults.DGIP ? row.complianceResults.DGIP.LA.toFixed(2) : '';
    tr.appendChild(cell);

    // Column 15: DGIP
    cell = document.createElement('td');
    cell.className = 'col-dgip ' + (row.complianceResults && row.complianceResults.DGIP && row.complianceResults.DGIP.status === 'Compliant' ? 'compliant' : 'non-compliant');
    cell.textContent = row.complianceResults && row.complianceResults.DGIP ? row.complianceResults.DGIP.value : '';
    tr.appendChild(cell);

    // Column 16: DGIP max
    cell = document.createElement('td');
    cell.className = 'col-dgip-max';
    cell.textContent = row.complianceResults && row.complianceResults.DGIP ? row.complianceResults.DGIP.max : '';
    tr.appendChild(cell);
    
    // Column 17: Any angle from 80° to less than 90°
    cell = document.createElement('td');
    const lli8090Status = row.complianceResults && row.complianceResults.LLI && row.complianceResults.LLI['80-90'] ? row.complianceResults.LLI['80-90'].status : '';
    cell.className = 'col-any-angle ' + (lli8090Status === 'Compliant' ? 'compliant' : (lli8090Status === 'Non-Compliant' ? 'non-compliant' : ''));
    cell.textContent = row.complianceResults && row.complianceResults.LLI ? row.complianceResults.LLI['80-90'].observed : '';
    tr.appendChild(cell);

    // Column 18: Min Req. for 80° to < 90°
    cell = document.createElement('td');
    cell.className = 'col-min-req';
    cell.textContent = row.complianceResults && row.complianceResults.LLI ? row.complianceResults.LLI['80-90'].allowed : '';
    tr.appendChild(cell);

    // Column 19: At 90°
    cell = document.createElement('td');
    const lli90Status = row.complianceResults && row.complianceResults.LLI && row.complianceResults.LLI['90'] ? row.complianceResults.LLI['90'].status : '';
    cell.className = 'col-at-90 ' + (lli90Status === 'Compliant' ? 'compliant' : (lli90Status === 'Non-Compliant' ? 'non-compliant' : ''));
    cell.textContent = row.complianceResults && row.complianceResults.LLI && row.complianceResults.LLI['90'] ? row.complianceResults.LLI['90'].observed : '';
    tr.appendChild(cell);

    // Column 20: Min Req. for 90°
    cell = document.createElement('td');
    cell.className = 'col-min-req';
    cell.textContent = row.complianceResults && row.complianceResults.LLI && row.complianceResults.LLI['90'] ? row.complianceResults.LLI['90'].allowed : '';
    tr.appendChild(cell);

    // Column 21: Actual UWLR
    cell = document.createElement('td');
    cell.className = 'col-actual ' + (row.complianceResults && row.complianceResults.UWLR && row.complianceResults.UWLR.status === 'Compliant' ? 'compliant' : 'non-compliant');
    cell.textContent = row.complianceResults && row.complianceResults.UWLR ? row.complianceResults.UWLR.value + '%' : '';
    tr.appendChild(cell);

    // Column 22: Min Req. for UWLR
    cell = document.createElement('td');
    cell.className = 'col-min-req';
    cell.textContent = row.complianceResults && row.complianceResults.UWLR ? row.complianceResults.UWLR.max + '%' : '';
    tr.appendChild(cell);

    tableBody.appendChild(tr);
  });
  
  // Call the adjustColumnWidths function after populating the table
  setTimeout(adjustColumnWidths, 0);
}

// Function to adjust column widths based on content
export function adjustColumnWidths() {
  // Get all cells in the make-model column
  const makeModelCells = document.querySelectorAll('.col-make-model');
  // const categoryCells = document.querySelectorAll('.col-category'); // Removed category width calculation
  
  // Find the maximum content width
  let maxMakeModelWidth = 200; // Start with minimum width
  // let maxCategoryWidth = 180; // Removed category width calculation
  
  makeModelCells.forEach(cell => {
    // Create a temporary span to measure text width
    const tempSpan = document.createElement('span');
    tempSpan.style.visibility = 'hidden';
    tempSpan.style.position = 'absolute';
    tempSpan.style.whiteSpace = 'nowrap';
    tempSpan.style.fontSize = '11px'; // Match the font size in the table
    
    // Get the text content - for select elements, get the selected option text
    let textContent = '';
    if (cell.querySelector('select')) {
      const select = cell.querySelector('select');
      const selectedOption = select.options[select.selectedIndex];
      textContent = selectedOption ? selectedOption.textContent : '';
    } else {
      textContent = cell.textContent;
    }
    
    tempSpan.textContent = textContent;
    document.body.appendChild(tempSpan);
    
    const contentWidth = tempSpan.offsetWidth;
    maxMakeModelWidth = Math.max(maxMakeModelWidth, contentWidth + 40); // Increased padding buffer
    
    document.body.removeChild(tempSpan);
  });
  
  // Removed category width calculation loop
  
  // Apply the widths using inline styles to override any CSS
  makeModelCells.forEach(cell => {
    cell.style.width = `${maxMakeModelWidth}px`;
    cell.style.minWidth = `${maxMakeModelWidth}px`;
  });
  
  // Removed category width application
}

// Helper function to update a luminaire select
export function updateLuminaireSelect(selectElement) {
  // Clear existing options
  selectElement.innerHTML = '';
  
  // Add default empty option
  const defaultOption = document.createElement('option');
  defaultOption.value = '';
  defaultOption.textContent = 'Select Luminaire';
  selectElement.appendChild(defaultOption);
  
  // Add options for each available luminaire
  state.availableLuminaires.forEach(file => {
    const option = document.createElement('option');
    option.value = file;
    // Clean up the display name
    const displayName = file.replace('.md', '');
    option.textContent = displayName;
    selectElement.appendChild(option);
  });
}

// Load stored file data into a specific row
function loadStoredFileIntoRow(filename, rowIndex) {
  fetch(`/api/file/${filename}`)
    .then(response => response.json())
    .then(data => {
      const content = data.content;
      const jsonMatch = content.match(/```json([\s\S]*?)```/);
      if (jsonMatch && jsonMatch[1]) {
        try {
          const savedData = JSON.parse(jsonMatch[1]);

          // Store the full dataset in loadedIESData if not already present
          if (!state.loadedIESData[filename]) {
            state.loadedIESData[filename] = {
              luminaireData: savedData.luminaireData || {},
              keywords: savedData.keywords || {},
              verticalAngles: savedData.verticalAngles || [],
              horizontalAngles: savedData.horizontalAngles || [],
              candelaValues: savedData.candelaValues || []
            };
          }
          
          // Update the specific row's data with reference and row-specific settings
          state.specRows[rowIndex] = {
            ...state.specRows[rowIndex], // Preserve existing row-specific data like symbol, quant, tilt
            luminaireFile: filename, // Set the reference to the loaded data
            // Remove direct copies of large datasets: luminaireData, keywords, verticalAngles, horizontalAngles, candelaValues
            complianceResults: {}, // Reset compliance results for recalculation
            // Update category and mountingHeight from saved data if available, otherwise keep existing or default
            category: savedData.category || state.specRows[rowIndex].category || 'LATMs, roundabouts, car parks',
            mountingHeight: savedData.mountingHeight || state.specRows[rowIndex].mountingHeight || 6.0
          };
          
          calculateRowCompliance(rowIndex);
          
          populateSpecTable();
        } catch (err) {
          console.error('Error parsing stored file data:', err);
          alert('Error parsing the stored file data.');
        }
      } else {
        alert('No valid JSON data found in the markdown file.');
      }
    })
    .catch(err => {
      console.error('Error loading file:', err);
      alert('Error loading the file.');
    });
}

// Initialize table manager
export function initTableManager() {
  // Nothing to initialize here, but keeping the function for consistency
}
