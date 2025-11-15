// ui.js - UI interactions (tabs, dark mode, etc.)

import { state } from './globals.js';
import { applyBandHighlighting } from './dataDisplay.js';
import { fetchStoredFiles, fetchAndStoreLuminaires, loadStoredFile } from './fileOperations.js';
import { populateSpecTable } from './tableManager.js';
import { populateCategoryPTable } from './categoryP.js'; // Import Category P table population function
import { calculateCompliance } from './calculations/index.js';
import { showWarningIfNeeded } from './warnings.js';

// Main Tab Functionality
export function openTab(evt, tabName) {
  const tabcontent = document.getElementsByClassName("tabcontent");
  for (let i = 0; i < tabcontent.length; i++) {
    tabcontent[i].classList.remove("active");
    tabcontent[i].style.display = 'none';
  }
  const tablinks = document.getElementsByClassName("tablinks");
  for (let i = 0; i < tablinks.length; i++) {
    tablinks[i].classList.remove("active");
  }
  const selectedTab = document.getElementById(tabName);
  selectedTab.classList.add("active");
  selectedTab.style.display = 'block';
  evt.currentTarget.classList.add("active");

  // Show warning for incomplete tabs if needed
  showWarningIfNeeded(tabName);

  // If Stored Files tab is activated, fetch file list
  if (tabName === 'StoredFiles') {
    fetchStoredFiles();
    fetchAndStoreLuminaires();
  }
  // If Luminaire Specifications tab is activated, populate the specs table
  if (tabName === 'LuminaireSpecs') {
    populateSpecTable();
  }
  // If Methodology tab is activated, initialize nested tabs
  if (tabName === 'Methodology') {
    initializeMethodologyTabs();
  }
}

// Initialize Methodology nested tabs
function initializeMethodologyTabs() {
  // First ensure the main Methodology tab content is visible
  const methodologyTab = document.getElementById('Methodology');
  methodologyTab.style.display = 'block';
  methodologyTab.classList.add('active');
  
  // Initialize nested tabs
  const nestedTabcontents = document.getElementsByClassName("nested-tabcontent");
  const nestedTablinks = document.getElementsByClassName("nested-tablinks");
  
  // Hide all nested tab content first
  for (let i = 0; i < nestedTabcontents.length; i++) {
    nestedTabcontents[i].style.display = 'none';
    nestedTabcontents[i].classList.remove("active");
  }
  
  // Remove active class from all nested tab buttons
  for (let i = 0; i < nestedTablinks.length; i++) {
    nestedTablinks[i].classList.remove("active");
  }
  
  // Set Luminous Area tab as active by default
  const luminousAreaContent = document.getElementById('MethodLuminousArea');
  const luminousAreaTab = document.querySelector('.nested-tablinks[data-tab="MethodLuminousArea"]');
  
  if (luminousAreaContent && luminousAreaTab) {
    luminousAreaContent.style.display = 'block';
    luminousAreaContent.classList.add('active');
    luminousAreaTab.classList.add('active');
  } else {
    // Fallback to first tab if Luminous Area tab not found
    const firstNestedContent = document.getElementById('MethodDGIP');
    const firstNestedTab = document.querySelector('.nested-tablinks');
    if (firstNestedContent && firstNestedTab) {
      firstNestedContent.style.display = 'block';
      firstNestedContent.classList.add('active');
      firstNestedTab.classList.add('active');
    }
  }
}

// Nested Tab Functionality for Methodology
export function openNestedTab(evt, nestedTabName) {
  const nestedTabcontents = document.getElementsByClassName("nested-tabcontent");
  for (let i = 0; i < nestedTabcontents.length; i++) {
    nestedTabcontents[i].classList.remove("active");
    nestedTabcontents[i].style.display = 'none';
  }
  const nestedTablinks = document.getElementsByClassName("nested-tablinks");
  for (let i = 0; i < nestedTablinks.length; i++) {
    nestedTablinks[i].classList.remove("active");
  }
  const selectedContent = document.getElementById(nestedTabName);
  selectedContent.classList.add("active");
  selectedContent.style.display = 'block';
  evt.currentTarget.classList.add("active");
}

// Setup event listeners for UI elements
export function setupEventListeners() {
  // Dark mode toggle functionality
  document.getElementById('toggle-dark').addEventListener('click', function() {
    document.body.classList.toggle('dark-mode');
    this.textContent = document.body.classList.contains('dark-mode') ? 'Light Mode' : 'Dark Mode';
  });

  const bandToggles = document.querySelectorAll('input[name="band-toggle"]');
  if (bandToggles.length) {
    bandToggles.forEach(toggle => {
      toggle.addEventListener('change', () => {
        applyBandHighlighting();
      });
    });
  }

  const collapsibleToggles = document.querySelectorAll('.collapsible-card__toggle');
  if (collapsibleToggles.length) {
    collapsibleToggles.forEach((toggleBtn) => {
      const targetId = toggleBtn.getAttribute('aria-controls');
      if (!targetId) {
        return;
      }
      const section = document.getElementById(targetId);
      if (!section) {
        return;
      }
      section.setAttribute('aria-hidden', 'false');

      toggleBtn.addEventListener('click', () => {
        const isCollapsed = section.classList.toggle('collapsed');
        toggleBtn.textContent = isCollapsed ? 'Show' : 'Hide';
        toggleBtn.setAttribute('aria-expanded', (!isCollapsed).toString());
        section.setAttribute('aria-hidden', isCollapsed.toString());
      });
    });
  }
  
  // User Guide button
  document.getElementById('user-guide-btn').addEventListener('click', function() {
    document.getElementById('user-guide-modal').style.display = 'block';
  });
  
  // Licence button
  document.getElementById('licence-btn').addEventListener('click', function() {
    document.getElementById('licence-modal').style.display = 'block';
  });
  
  // Dev Lab button
  document.getElementById('dev-lab-btn')?.addEventListener('click', function() {
    window.location.href = '/dev';
  });
  
  // Close modal buttons
  const closeButtons = document.getElementsByClassName('close-modal');
  for (let i = 0; i < closeButtons.length; i++) {
    closeButtons[i].addEventListener('click', function() {
      this.closest('.modal').style.display = 'none';
    });
  }
  
  // Close modal when clicking outside
  window.addEventListener('click', function(event) {
    if (event.target.classList.contains('modal')) {
      event.target.style.display = 'none';
    }
  });

  // Event Listeners for Dropdowns to update state and trigger recalculation
  document.getElementById('mounting-height').addEventListener('change', (event) => {
    state.mountingHeightOption = event.target.value; // Update state
    calculateCompliance();
    populateSpecTable();
  });
  
  document.getElementById('luminaire-application').addEventListener('change', (event) => {
    state.luminaireApplication = event.target.value; // Update state
    calculateCompliance();
    populateSpecTable();
  });
  
  document.getElementById('light-source-type').addEventListener('change', (event) => {
    state.lightSourceType = event.target.value; // Update state
    calculateCompliance();
    populateSpecTable();
  });
  
  // Add event listener for the Compliance Checker file select dropdown
  const complianceFilesSelect = document.getElementById('compliance-files-select');
  if (complianceFilesSelect) {
    // Load the selected file first; loadStoredFile will trigger calculations after data is ready
    complianceFilesSelect.addEventListener('change', (e) => {
      const selectedFile = e.target.value;
      if (selectedFile) {
        loadStoredFile(selectedFile);
      }
    });
  } else {
    console.error("Element #compliance-files-select not found during event listener setup.");
  }

  // Calculate Compliance Button Listener (Note: May become redundant if dropdown triggers calc)
  const calculateComplianceBtn = document.getElementById('calculate-compliance');
  if (calculateComplianceBtn) {
    calculateComplianceBtn.addEventListener('click', calculateCompliance);
    // Consider hiding this button if calculation runs automatically on select change
    // calculateComplianceBtn.style.display = 'none'; 
  }

  // Add Row Button Listener for Luminaire Specifications (Glare Table)
  const addGlareRowBtn = document.getElementById('add-row');
  if (addGlareRowBtn) {
    addGlareRowBtn.addEventListener('click', function() {
      // Define the default structure for a new Glare table row
      state.specRows.push({
        symbol: '',
        quant: '',
        tilt: state.tiltAngle, // Use current global tilt or 0? Check requirements. Assuming global tilt.
        luminaireFile: '',
        complianceResults: {},
        category: '', // Default category might be needed
        mountingHeight: 6.0 // Default mounting height
      });
      populateSpecTable(); // Re-render the Glare table
    });
  } else {
    console.warn("Button #add-row not found during event listener setup.");
  }

  // Add Row Button Listener for Category P Specifications
  const addCatPRowBtn = document.getElementById('add-catp-row');
  if (addCatPRowBtn) {
    addCatPRowBtn.addEventListener('click', function() {
      // Define the default structure for a new Category P row
      // Match the structure used in globals.js initialization
      state.categoryPRows.push({
        tableRef: '',
        description: '',
        nightVehicle: '',
        pedActivity: '',
        fearCrime: '',
        enhanceAmenity: '',
        subcategory: '',
        envZone: 'Urban', // Default
        cleaningFreq: 48, // Default
        lddFactor: null,
        annualHours: 4500, // Default
        l70Hours: 100000, // Default
        maintenanceFactor: null,
        avgHorizMeasured: null,
        pointHorizMeasured: null,
        illuminanceUnifMeasured: null,
        pointVertMeasured: null,
      });
      populateCategoryPTable(); // Re-render the Category P table
    });
  } else {
     console.warn("Button #add-catp-row not found during event listener setup.");
  }

  // Refresh Stored Files List Button
  document.getElementById('refresh-files').addEventListener('click', fetchStoredFiles);
}

// Initialize UI components
export function initUI() {
  setupEventListeners();
  
  // Set up tab click handlers
  const tablinks = document.getElementsByClassName("tablinks");
  for (let i = 0; i < tablinks.length; i++) {
    tablinks[i].addEventListener('click', function(event) {
      const tabName = this.getAttribute('data-tab');
      openTab(event, tabName);
    });
  }
  
  // Set up nested tab click handlers
  const nestedTablinks = document.getElementsByClassName("nested-tablinks");
  for (let i = 0; i < nestedTablinks.length; i++) {
    nestedTablinks[i].addEventListener('click', function(event) {
      const tabName = this.getAttribute('data-tab');
      openNestedTab(event, tabName);
    });
  }
}
