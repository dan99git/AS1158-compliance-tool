// devFileLoader.js - File loading and stored file management for Dev Lab

import { state } from '../modules/globals.js';
import { parseIESFile } from '../modules/iesParser.js';
import { ensureStandardHorizontalGrid } from '../modules/dataDisplay.js';
import { CandelaGrid } from '../modules/tiltCalculations.js';
import { devState } from './devState.js';
import { clearPlots } from './devUtils.js';
import { updateDataExplorer } from './devDataExplorer.js';
import { renderCandelaTable } from './devCandelaTable.js';

// File Loader - Enhanced with proper API integration
export function initFileLoader() {
  const fileInput = document.getElementById('dev-file-input');
  const fileSelect = document.getElementById('dev-files-select');
  const clearBtn = document.getElementById('dev-clear-file');

  // Load stored files from API
  loadStoredFilesList();

  // File input handler - supports IES and LDT
  document.querySelector('label[for="dev-file-input"]')?.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        const extension = file.name.split('.').pop().toLowerCase();
        const firstLine = text.split(/\r?\n/)[0] || '';

        // Detect file type
        if (extension === 'ldt' || (!firstLine.match(/IES|IESNA|LM-63/i) && extension !== 'ies')) {
          console.log('Detected LDT file');
          import('../modules/ldtParser.js').then(module => {
            module.parseLDTFile(text);
            initializeGrids();
            devState.loadedFile = file.name;
            updateFileStatus(`✓ Loaded LDT: ${file.name}`, 'success');
            updateDataExplorer();
          });
        } else {
          console.log('Detected IES file');
          parseIESFile(text);
          initializeGrids();
          ensureStandardHorizontalGrid(); // Normalize to 22.5° grid if needed
          initializeGrids();
          devState.loadedFile = file.name;
          updateFileStatus(`✓ Loaded IES: ${file.name}`, 'success');
          updateDataExplorer();
          renderCandelaTable(); // Auto-render candela table
        }
      } catch (error) {
        console.error('Parse error:', error);
        updateFileStatus(`✗ Error: ${error.message}`, 'error');
      }
    };
    reader.readAsText(file);
  });

  // Select stored file - proper markdown parsing
  fileSelect.addEventListener('change', async (e) => {
    const filename = e.target.value;
    if (!filename) return;

    try {
      const response = await fetch(`/api/file/${filename}`);
      const data = await response.json();
      const content = data.content;

      // Extract JSON from markdown
      const jsonMatch = content.match(/```json([\s\S]*?)```/);
      if (jsonMatch && jsonMatch[1]) {
        const savedData = JSON.parse(jsonMatch[1]);

        // Restore state
        state.luminaireData = savedData.luminaireData || {};
        state.keywords = savedData.keywords || {};
        state.verticalAngles = savedData.verticalAngles || [];
        state.horizontalAngles = savedData.horizontalAngles || [];
        state.candelaValues = savedData.candelaValues || [];
        state.tiltAngle = savedData.tiltAngle || 0;

        // Initialize grids before normalization so interpolation uses the current file, not a previous grid
        initializeGrids();
        ensureStandardHorizontalGrid(); // Normalize to 22.5° grid if needed
        initializeGrids();

        devState.loadedFile = filename;
        updateFileStatus(`✓ Loaded stored: ${filename}`, 'success');
        updateDataExplorer();
        renderCandelaTable(); // Auto-render candela table
      } else {
        throw new Error('Invalid file format');
      }
    } catch (error) {
      console.error('Load error:', error);
      updateFileStatus(`✗ Error loading file`, 'error');
    }
  });

  // Clear button
  clearBtn.addEventListener('click', () => {
    clearFileData();
  });
}

// Load list of stored files
async function loadStoredFilesList() {
  try {
    const response = await fetch('/api/files');
    const files = await response.json();
    const fileSelect = document.getElementById('dev-files-select');

    if (!fileSelect) return;

    // Clear and repopulate
    fileSelect.innerHTML = '<option value="">Select Saved File</option>';

    files.filter(f => f.endsWith('.md')).forEach(file => {
      const option = document.createElement('option');
      option.value = file;
      option.textContent = file.replace('.md', '');
      fileSelect.appendChild(option);
    });
  } catch (error) {
    console.error('Error loading file list:', error);
  }
}

// Initialize candela grids
function initializeGrids() {
  if (state.horizontalAngles.length && state.verticalAngles.length && state.candelaValues.length) {
    devState.currentGrid = new CandelaGrid(
      state.horizontalAngles,
      state.verticalAngles,
      state.candelaValues
    );
    devState.tiltedGrid = devState.currentGrid;
    state.originalCandelaGrid = devState.currentGrid;
    state.tiltedCandelaGrid = devState.currentGrid;
  }
}

// Clear all file data
function clearFileData() {
  devState.currentGrid = null;
  devState.tiltedGrid = null;
  devState.loadedFile = null;

  state.luminaireData = {};
  state.keywords = {};
  state.verticalAngles = [];
  state.horizontalAngles = [];
  state.candelaValues = [];
  state.originalCandelaGrid = null;
  state.tiltedCandelaGrid = null;

  const fileInput = document.getElementById('dev-file-input');
  const fileSelect = document.getElementById('dev-files-select');
  if (fileInput) fileInput.value = '';
  if (fileSelect) fileSelect.value = '';

  updateFileStatus('No file loaded', 'normal');
  const inspector = document.getElementById('data-inspector');
  if (inspector) inspector.textContent = 'No data loaded';
  clearPlots();
}

function updateFileStatus(message, type = 'normal') {
  const statusDiv = document.getElementById('dev-file-status');
  if (!statusDiv) return;
  statusDiv.textContent = message;
  statusDiv.className = type === 'success' ? 'status-success' :
                        type === 'error' ? 'status-error' : '';
}
