// warnings.js - Module for displaying warning popups for incomplete features
// This module can be easily removed when features are completed

/**
 * Shows a warning popup for incomplete features
 * @param {string} tabName - The name of the tab being opened
 * @returns {boolean} - Whether a warning was shown
 */
export function showWarningIfNeeded(tabName) {
  // List of tabs that need warnings
  const tabsWithWarnings = {
    // Removed 'LuminaireSpecs' entry to disable the warning for that tab
    // 'CategoryP': 'Category P LTP\'s implementation is not complete and may not produce accurate results.' // Commented out to disable warning
  };
  
  // Check if the current tab needs a warning
  if (tabsWithWarnings[tabName]) {
    // Create and show the warning modal
    showWarningModal(tabsWithWarnings[tabName]);
    return true;
  }
  
  return false;
}

/**
 * Creates and displays a warning modal with the specified message
 * @param {string} message - The warning message to display
 */
function showWarningModal(message) {
  // Check if a warning modal already exists
  let warningModal = document.getElementById('warning-modal');
  
  // If not, create one
  if (!warningModal) {
    warningModal = document.createElement('div');
    warningModal.id = 'warning-modal';
    warningModal.className = 'modal warning-modal';
    
    // Create the modal content
    warningModal.innerHTML = `
      <div class="modal-content warning-modal-content">
        <span class="close-modal">&times;</span>
        <h3>Warning</h3>
        <p id="warning-message"></p>
      </div>
    `;
    
    // Add the modal to the document
    document.body.appendChild(warningModal);
    
    // Add event listener to close button
    const closeButton = warningModal.querySelector('.close-modal');
    closeButton.addEventListener('click', function() {
      warningModal.style.display = 'none';
    });
    
    // Close modal when clicking outside
    warningModal.addEventListener('click', function(event) {
      if (event.target === warningModal) {
        warningModal.style.display = 'none';
      }
    });
  }
  
  // Set the warning message
  const warningMessage = document.getElementById('warning-message');
  warningMessage.textContent = message;
  
  // Display the modal
  warningModal.style.display = 'block';
}
