// fileOperations.js - File loading, saving, API interactions

import { state } from './globals.js';
import { CandelaGrid } from './tiltCalculations.js';
import { displayLuminaireData, displayCandelaTable, saveLuminaireData, applyTilt, displayComplianceIESData } from './dataDisplay.js';
import { parseIESFile } from './iesParser.js';
import { parseLDTFile } from './ldtParser.js';
import { calculateCompliance } from './calculations/index.js';
import { populateSpecTable, updateLuminaireSelect } from './tableManager.js';
import { initIESExporter } from './iesExporter.js';

// Fetch Stored Files from the back end
export function fetchStoredFiles() {
  fetch('/api/files')
    .then(response => response.json())
    .then(files => {
      const listContainer = document.getElementById('stored-files-list');
      listContainer.innerHTML = '';
      if (files.length === 0) {
        listContainer.textContent = 'No stored files found.';
        return;
      }
      const ul = document.createElement('ul');
      files.forEach(file => {
        const li = document.createElement('li');
        li.textContent = file;
        li.style.cursor = 'pointer';
        li.addEventListener('click', () => {
          loadStoredFile(file);
        });
        ul.appendChild(li);
      });
      listContainer.appendChild(ul);
    })
    .catch(err => {
      console.error(err);
      alert('Error fetching stored files.');
    });
}

// Load a stored file and parse its content
export function loadStoredFile(filename) {
  fetch(`/api/file/${filename}`)
    .then(response => response.json())
    .then(data => {
      const content = data.content;
      const jsonMatch = content.match(/```json([\s\S]*?)```/);
      if (jsonMatch && jsonMatch[1]) {
        try {
          const savedData = JSON.parse(jsonMatch[1]);
          
          // Store the full dataset in loadedIESData, keyed by filename
          state.loadedIESData[filename] = {
            luminaireData: savedData.luminaireData || {},
            keywords: savedData.keywords || {},
            verticalAngles: savedData.verticalAngles || [],
            horizontalAngles: savedData.horizontalAngles || [],
            candelaValues: savedData.candelaValues || []
            // Note: adjustedVerticalAngles and complianceResults are not stored here
            // as they are derived/calculated based on runtime state (tilt, etc.)
          };
          
          // Update top-level state with loaded data for viewer and calculations
          state.luminaireData = state.loadedIESData[filename].luminaireData;
          state.keywords = state.loadedIESData[filename].keywords;
          state.verticalAngles = state.loadedIESData[filename].verticalAngles;
          state.horizontalAngles = state.loadedIESData[filename].horizontalAngles;
          state.candelaValues = state.loadedIESData[filename].candelaValues;
          state.tiltAngle = savedData.tiltAngle || 0;
          state.adjustedVerticalAngles = (state.verticalAngles || []).map(a => a + state.tiltAngle);
          // Initialize original and tilted grids for CIE tilt
          try {
            state.originalCandelaGrid = new CandelaGrid(state.horizontalAngles, state.verticalAngles, state.candelaValues);
            state.tiltedCandelaGrid = state.originalCandelaGrid;
          } catch (e) {
            console.warn('CandelaGrid init (stored) failed:', e);
          }
          
          // Update current file name and UI element
          document.getElementById('file-name').value = filename;
          state.currentFileName = filename;
          
          // This is a stored file, so it's not the first save
          state.isFirstSave = false;
          
          // Update all matching luminaire selects
          const selects = document.querySelectorAll('.luminaire-select');
          selects.forEach(select => {
            if (select.value !== filename) {
              select.value = filename;
            }
          });
          
          // Update all stored files dropdowns
          const iesViewerSelect = document.getElementById('ies-viewer-files-select');
          if (iesViewerSelect && iesViewerSelect.value !== filename) {
            iesViewerSelect.value = filename;
          }
          
          const complianceSelect = document.getElementById('compliance-files-select');
          if (complianceSelect && complianceSelect.value !== filename) {
            complianceSelect.value = filename;
          }
          
          // Apply saved tilt, then render candela table first
          applyTilt(state.tiltAngle);
          displayCandelaTable();
          // Then update the rest of the UI
          displayLuminaireData();
          displayComplianceIESData(); // Update IES data in Compliance tab
          
          // Update tilt angle inputs manually to avoid circular dependencies
          const iesViewerTiltInput = document.getElementById('tilt-angle');
          const complianceTiltInput = document.getElementById('compliance-tilt-angle');
          
          if (iesViewerTiltInput) iesViewerTiltInput.value = state.tiltAngle;
          if (complianceTiltInput) complianceTiltInput.value = state.tiltAngle;
          
          // Calculate compliance to update DGIP and other compliance results
          import('./calculations/index.js').then(module => {
            module.calculateCompliance();
          }).catch(err => {
            console.error('Error importing calculations module:', err);
          });
          
          populateSpecTable();
        } catch (err) {
          console.error('Error parsing stored file data:', err);
          console.error('File content:', content);
          console.error('JSON match:', jsonMatch ? jsonMatch[1].substring(0, 100) + '...' : 'No match');
          alert('Error parsing the stored file data. See console for details.');
        }
      }
    })
    .catch(err => {
      console.error('Error loading file:', err);
      console.error('Filename:', filename);
      alert(`Error loading the file: ${filename}. See console for details.`);
    });
}

// Generate markdown content from the current state
export function generateMarkdown() {
  const dataToSave = {
    luminaireData: state.luminaireData,
    keywords: state.keywords,
    complianceResults: state.complianceResults,
    tiltAngle: state.tiltAngle,
    verticalAngles: state.verticalAngles,
    adjustedVerticalAngles: state.adjustedVerticalAngles,
    horizontalAngles: state.horizontalAngles,
    candelaValues: state.candelaValues
  };
  const markdownContent = `
# IES LM-63-2002 Data

**Filename:** ${state.currentFileName}

Below is the saved data in JSON format:

\`\`\`json
${JSON.stringify(dataToSave, null, 2)}
\`\`\`
  `;
  return markdownContent.trim();
}

// Save current data to the back end as a markdown file
export function saveToMarkdown() {
  state.currentFileName = document.getElementById('file-name').value || state.currentFileName || 'untitled.ies';
  // Ensure the file name has .md extension (for storage)
  let mdFileName = state.currentFileName;
  if (!mdFileName.endsWith('.md')) {
    mdFileName += '.md';
  }
  
  // Check if LR or LP values are 0
  const lr = parseFloat(state.luminaireData['Length (LR)']) || 0;
  const lp = parseFloat(state.luminaireData['Width (LP)']) || 0;
  
  if (lr === 0 || lp === 0) {
    alert('Error: LR and LP values cannot be zero. Please enter valid dimensions before saving.');
    
    // Focus on the LR or LP input that is zero
    const inputToFocus = lr === 0 ? 'Length (LR)' : 'Width (LP)';
    const input = document.querySelector(`input[data-key="${inputToFocus}"]`);
    if (input) {
      input.focus();
      input.scrollIntoView({ behavior: 'smooth' });
    }
    return; // Stop here and don't save
  }
  
  // Check if this is the first save for this file
  if (state.isFirstSave) {
    // Show the verification modal
    document.getElementById('lr-lp-verification-modal').style.display = 'block';
    return; // Stop here and wait for user response
  }
  
  // If not first save or user has verified, proceed with saving
  proceedWithSave(mdFileName);
}

// Function to handle the actual save operation
function proceedWithSave(mdFileName) {
  const markdown = generateMarkdown();
  fetch('/api/file', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ filename: mdFileName, content: markdown })
  })
    .then(response => response.json())
    .then(result => {
      alert(result.message || 'File saved.');
      // Mark as not first save anymore
      state.isFirstSave = false;
      // Optionally, refresh the stored files list
      fetchStoredFiles();
    })
    .catch(err => {
      console.error(err);
      alert('Error saving file.');
    });
}

// Fetch and store available luminaires
export function fetchAndStoreLuminaires() {
  fetch('/api/files')
    .then(response => response.json())
    .then(files => {
      console.log('All files:', files); // Debug: see all files
      // Only include .md files (stored/parsed IES files)
      state.availableLuminaires = files.filter(file => file.endsWith('.md'));
      console.log('Available luminaires:', state.availableLuminaires); // Debug: see final list
      
      // Update any existing luminaire selects
      const selects = document.querySelectorAll('.luminaire-select');
      selects.forEach(select => updateLuminaireSelect(select));
      
      // Update all dropdowns with class 'stored-files-select'
      const storedFilesSelects = document.querySelectorAll('.stored-files-select');
      storedFilesSelects.forEach(storedFilesSelect => {
        if (storedFilesSelect) {
          // Clear existing options
          storedFilesSelect.innerHTML = '';
          
          // Add default empty option
          const defaultOption = document.createElement('option');
          defaultOption.value = '';
          defaultOption.textContent = 'Select Saved File';
          storedFilesSelect.appendChild(defaultOption);
          
          // Add options for each available luminaire
          state.availableLuminaires.forEach(file => {
            const option = document.createElement('option');
            option.value = file;
            // Clean up the display name
            const displayName = file.replace('.md', '');
            option.textContent = displayName;
            if (state.currentFileName === file) {
              option.selected = true;
            }
            storedFilesSelect.appendChild(option);
          });
        }
      });
    })
    .catch(err => {
      console.error('Error fetching luminaire files:', err);
    });
}

// Delete a stored file
export function deleteLuminaireFile() {
  const filename = state.currentFileName;
  if (!filename) {
    alert('No file selected to delete.');
    return;
  }

  // Ensure the file name has .md extension (for storage)
  let mdFileName = filename;
  if (!mdFileName.endsWith('.md')) {
    mdFileName += '.md';
  }

  // Confirm before deleting
  if (!confirm(`Are you sure you want to delete "${mdFileName}"?`)) {
    return;
  }

  fetch(`/api/file/${mdFileName}`, {
    method: 'DELETE'
  })
    .then(response => response.json())
    .then(result => {
      alert(result.message || 'File deleted.');
      // Clear current file data
      state.luminaireData = {};
      state.keywords = {};
      state.verticalAngles = [];
      state.adjustedVerticalAngles = [];
      state.horizontalAngles = [];
      state.candelaValues = [];
      state.tiltAngle = 0;
      state.currentFileName = '';
      document.getElementById('file-name').value = '';
      
      // Clear displays
      displayLuminaireData();
      displayCandelaTable();
      
      // Refresh the stored files list
      fetchStoredFiles();
      fetchAndStoreLuminaires();
    })
    .catch(err => {
      console.error(err);
      alert('Error deleting file.');
    });
}

// Setup file input event listener
export function setupFileInputListener() {
  document.getElementById('file-input').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    state.currentFileName = file.name;
    document.getElementById('file-name').value = state.currentFileName;
    const reader = new FileReader();
    reader.onload = function(e) {
      const text = e.target.result;
      
      // Detect file type and route to appropriate parser
      const extension = file.name.split('.').pop().toLowerCase();
      const firstLine = text.split(/\r?\n/)[0] || '';
      
      if (extension === 'ldt' || (!firstLine.match(/IES|IESNA|LM-63/i) && extension !== 'ies')) {
        console.log('Detected LDT file, using LDT parser');
        parseLDTFile(text);
      } else {
        console.log('Detected IES file, using IES parser');
        parseIESFile(text);
      }
    };
    reader.readAsText(file);
  });

  // Function to synchronize tilt angle inputs
  function syncTiltAngleInputs(value) {
    // Update both tilt angle inputs
  const iesViewerTiltInput = document.getElementById('tilt-angle');
    const complianceTiltInput = document.getElementById('compliance-tilt-angle');
    
    if (iesViewerTiltInput) iesViewerTiltInput.value = value;
    if (complianceTiltInput) complianceTiltInput.value = value;
    
    // Use applyTilt to properly handle CIE tilt parameters and display updates
    applyTilt(value);

    
    // Calculate compliance
    import('./calculations/index.js').then(module => {
      module.calculateCompliance();
    }).catch(err => {
      console.error('Error importing calculations module:', err);
    });
    
    populateSpecTable();
    
    console.log('Synchronized tilt angle:', value);
  }

  // Tilt Angle Input Event Listeners - change sensitive
  const iesTiltEl = document.getElementById('tilt-angle');
  if (iesTiltEl) {
    iesTiltEl.addEventListener('input', function() {
      const tiltValue = parseFloat(this.value) || 0;
      syncTiltAngleInputs(tiltValue);
    });
  }
  
  const complianceTiltEl = document.getElementById('compliance-tilt-angle');
  if (complianceTiltEl) {
    complianceTiltEl.addEventListener('input', function() {
      const tiltValue = parseFloat(this.value) || 0;
      syncTiltAngleInputs(tiltValue);
    });
  }

  // Save Changes Event Listener - saves data to back end and updates tables
  const saveBtn = document.getElementById('save-changes');
  if (saveBtn) {
    saveBtn.addEventListener('click', function() {
      saveLuminaireData();
      saveToMarkdown();
      calculateCompliance();
      populateSpecTable();
    });
  }
  
  // Delete Luminaire Event Listener
  const deleteBtn = document.getElementById('delete-luminaire');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', function() {
      deleteLuminaireFile();
    });
  }
  
  // Set up verification modal buttons
  const verifyYes = document.getElementById('verify-yes');
  if (verifyYes) verifyYes.addEventListener('click', function() {
    // Hide the modal
    document.getElementById('lr-lp-verification-modal').style.display = 'none';
    // Proceed with save
    const mdFileName = state.currentFileName.endsWith('.md') ? 
      state.currentFileName : state.currentFileName + '.md';
    proceedWithSave(mdFileName);
  });

  const verifyBack = document.getElementById('verify-go-back');
  if (verifyBack) verifyBack.addEventListener('click', function() {
    // Hide the modal
    document.getElementById('lr-lp-verification-modal').style.display = 'none';
    // Focus on the LR and LP inputs in the form
    const lrInput = document.querySelector('input[data-key="Length (LR)"]');
    if (lrInput) {
      lrInput.focus();
      lrInput.scrollIntoView({ behavior: 'smooth' });
    }
  });

  const verifyNotSure = document.getElementById('verify-not-sure');
  if (verifyNotSure) verifyNotSure.addEventListener('click', function() {
    // Hide the verification modal
    document.getElementById('lr-lp-verification-modal').style.display = 'none';
    // Show the information modal
    document.getElementById('lr-lp-info-modal').style.display = 'block';
  });

  // Close button for the information modal
  const closeInfo = document.querySelector('.close-modal');
  if (closeInfo) closeInfo.addEventListener('click', function() {
    document.getElementById('lr-lp-info-modal').style.display = 'none';
  });

  // Also close modals when clicking outside
  window.addEventListener('click', function(event) {
    const verifyModal = document.getElementById('lr-lp-verification-modal');
    const infoModal = document.getElementById('lr-lp-info-modal');
    if (event.target === verifyModal) {
      verifyModal.style.display = 'none';
    }
    if (event.target === infoModal) {
      infoModal.style.display = 'none';
    }
  });
}

// Stored Files Select Event Listener
function setupStoredFilesSelectListener() {
  // Use querySelectorAll to get all elements with class 'stored-files-select'
  const storedFilesSelects = document.querySelectorAll('.stored-files-select');
  
  // Add event listener to each dropdown
  storedFilesSelects.forEach(storedFilesSelect => {
    if (storedFilesSelect) {
      storedFilesSelect.addEventListener('change', function(e) {
        const selectedFile = e.target.value;
        if (selectedFile) {
          loadStoredFile(selectedFile);
          
          // Update all other dropdowns to show the same selection
          storedFilesSelects.forEach(otherSelect => {
            if (otherSelect !== e.target && otherSelect.value !== selectedFile) {
              otherSelect.value = selectedFile;
            }
          });
        }
      });
    }
  });
}

// Clear all loaded file data and reset state
function clearLoadedFile() {
  // Reset state
  state.currentFileName = null;
  state.iesData = null;
  state.luminaireData = {};
  state.keywords = {};
  state.verticalAngles = [];
  state.horizontalAngles = [];
  state.candelaValues = [];
  state.originalCandelaGrid = null;
  state.tiltedCandelaGrid = null;
  state.tiltAngle = 0;
  state.complianceResults = { DGIP: null, LLI: null, UWLR: null };
  state.calculationSteps = [];
  state.horizontalRotationOffset = 0;
  
  // Clear UI displays
  document.getElementById('luminaire-data').innerHTML = '<p>No file loaded.</p>';
  
  const candelaTableContainer = document.getElementById('candela-table-section');
  if (candelaTableContainer) {
    candelaTableContainer.innerHTML = '<p>Load an IES file to view candela table.</p>';
  }
  
  // Reset file input
  const fileInput = document.getElementById('file-input');
  if (fileInput) {
    fileInput.value = '';
  }
  
  // Reset tilt input
  const tiltInput = document.getElementById('tilt-angle');
  if (tiltInput) {
    tiltInput.value = '0';
  }
  
  // Clear compliance results
  const dgipValue = document.getElementById('dgip-value');
  const dgipMax = document.getElementById('dgip-max');
  const dgipStatus = document.getElementById('dgip-status');
  const lli8090Allowed = document.getElementById('lli-80-90-allowed');
  const lli8090Observed = document.getElementById('lli-80-90-observed');
  const lli8090Status = document.getElementById('lli-80-90-status');
  const lli90Allowed = document.getElementById('lli-90-allowed');
  const lli90Observed = document.getElementById('lli-90-observed');
  const lli90Status = document.getElementById('lli-90-status');
  const lliStatus = document.getElementById('lli-status');
  const uwlrValue = document.getElementById('uwlr-value');
  const uwlrMax = document.getElementById('uwlr-max');
  const uwlrStatus = document.getElementById('uwlr-status');

  if (dgipValue) dgipValue.textContent = '-';
  if (dgipMax) dgipMax.textContent = '-';
  if (dgipStatus) {
    dgipStatus.textContent = '-';
    dgipStatus.className = '';
  }

  if (lli8090Allowed) lli8090Allowed.textContent = '-';
  if (lli8090Observed) lli8090Observed.textContent = '-';
  if (lli8090Status) {
    lli8090Status.textContent = '-';
    lli8090Status.className = '';
  }

  if (lli90Allowed) lli90Allowed.textContent = '-';
  if (lli90Observed) lli90Observed.textContent = '-';
  if (lli90Status) {
    lli90Status.textContent = '-';
    lli90Status.className = '';
  }

  if (lliStatus) {
    lliStatus.textContent = '-';
    lliStatus.className = '';
  }

  if (uwlrValue) uwlrValue.textContent = '-';
  if (uwlrMax) uwlrMax.textContent = '-';
  if (uwlrStatus) {
    uwlrStatus.textContent = '-';
    uwlrStatus.className = '';
  }
  
  console.log('File cleared from memory');
}

// Delete a stored file from the server
function deleteStoredFile() {
  const filename = state.currentFileName;
  if (!filename) {
    alert('No file is currently loaded to delete.');
    return;
  }
  
  if (!confirm(`Are you sure you want to permanently delete "${filename}" from the server?`)) {
    return;
  }
  
  fetch(`/api/file/${filename}`, { method: 'DELETE' })
    .then(response => response.json())
    .then(data => {
      alert(`File "${filename}" has been deleted.`);
      clearLoadedFile();
      fetchStoredFiles(); // Refresh the stored files list
      // Refresh all luminaire select dropdowns
      const selects = document.querySelectorAll('.stored-files-select');
      selects.forEach(select => updateLuminaireSelect(select));
    })
    .catch(err => {
      console.error('Error deleting file:', err);
      alert('Failed to delete file.');
    });
}

// Initialize file operations
export function initFileOperations() {
  setupFileInputListener();
  setupStoredFilesSelectListener();
  fetchAndStoreLuminaires();
  initIESExporter();
  
  // Setup clear file button (clears from memory only)
  const clearButton = document.getElementById('clear-file');
  if (clearButton) {
    clearButton.addEventListener('click', () => {
      if (state.currentFileName) {
        if (confirm(`Clear "${state.currentFileName}" from memory?`)) {
          clearLoadedFile();
        }
      } else {
        clearLoadedFile();
      }
    });
  }
  
  // Setup delete file button (permanently deletes from server)
  const deleteButton = document.getElementById('delete-file');
  if (deleteButton) {
    deleteButton.addEventListener('click', () => {
      deleteStoredFile();
    });
  }
}

// No need for placeholder functions as they are now properly imported
