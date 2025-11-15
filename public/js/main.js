// main.js - Main entry point for the application

import { state, initGlobals } from './modules/globals.js';
import { initUI, openTab, openNestedTab } from './modules/ui.js';
import { initFileOperations } from './modules/fileOperations.js';
import { initDataDisplay } from './modules/dataDisplay.js';
import { initIESParser } from './modules/iesParser.js';
import { initLDTParser } from './modules/ldtParser.js';
import { initCalculations } from './modules/calculations/index.js';
import { initTableManager } from './modules/tableManager.js';
import { init as initCategoryP } from './modules/categoryP.js'; // Correctly import 'init' and alias if needed, or just use 'init'
import { initLuminousArea } from './modules/luminousArea.js';
import { initDGIPMethodology } from './modules/dgipMethodology.js';
import { initLLIMethodology } from './modules/lliMethodology.js';
import { initUWLRMethodology } from './modules/uwlrMethodology.js';
import { rotateIESData, analyzeC0Direction, createCorrectionUI } from './modules/iesCorrection.js';

// Make functions available globally for inline onclick handlers and IES correction
window.openNestedTab = openNestedTab;
window.openTab = openTab;
window.rotateIESData = rotateIESData;
window.analyzeC0Direction = analyzeC0Direction;

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  console.log('Initializing IES Tool application...');
  
  // Initialize all modules
  initGlobals();
  initUI();
  initFileOperations();
  initDataDisplay();
  initIESParser();
  initLDTParser();
  initCalculations();
  initTableManager();
  initCategoryP(); // Call the imported function (which is now categoryP.js's init)
  initLuminousArea();
  initDGIPMethodology();
  initLLIMethodology();
  initUWLRMethodology();
  
  console.log('IES Tool application initialized successfully.');
  
  // Set the first tab as active by default
  const firstTab = document.querySelector('.tablinks');
  if (firstTab) {
    const tabName = firstTab.getAttribute('data-tab');
    const tabEvent = { currentTarget: firstTab };
    // Import the openTab function from ui.js
    import('./modules/ui.js').then(module => {
      module.openTab(tabEvent, tabName);
    });
  }
});
