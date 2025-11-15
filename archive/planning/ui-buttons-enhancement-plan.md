# UI Buttons Enhancement Plan

## Overview
This document outlines the plan to enhance the UI of the Compliance Evaluation Tool by:
1. Moving the dark mode button to the top corner of the container
2. Adding "Licence" and "User Guide" buttons
3. Implementing modal dialogs for the new buttons

## HTML Changes

### 1. Move Dark Mode Button and Add New Buttons
Move the dark mode button from outside the container to inside it, and add the new buttons:

```html
<!-- BEFORE -->
<!-- Dark Mode Toggle -->
<button class="dark-mode-toggle" id="toggle-dark">Dark Mode</button>

<div class="container">
  <h1>Compliance Evaluation Tool</h1>
  <!-- rest of content -->
</div>

<!-- AFTER -->
<div class="container">
  <!-- Utility Buttons -->
  <div class="utility-buttons">
    <button class="utility-button" id="user-guide-btn">User Guide</button>
    <button class="utility-button" id="licence-btn">Licence</button>
    <button class="utility-button" id="toggle-dark">Dark Mode</button>
  </div>
  
  <h1>Compliance Evaluation Tool</h1>
  <!-- rest of content -->
</div>
```

### 2. Add Modal Dialog Elements
Add HTML for the modal dialogs at the end of the body:

```html
<!-- Modal for User Guide -->
<div id="user-guide-modal" class="modal">
  <div class="modal-content">
    <span class="close-modal">&times;</span>
    <h2>User Guide</h2>
    <div class="modal-body">
      <h3>Getting Started</h3>
      <p>This tool helps evaluate compliance with AS1158.3.1 Category P standards for control of glare and upward waste light.</p>
      
      <h3>Using the IES File Viewer</h3>
      <p>Upload an IES file using the "Choose File" button or select a previously saved file from the dropdown.</p>
      
      <h3>Compliance Checking</h3>
      <p>Navigate to the "IES File Compliance Checker" tab to verify if your luminaire meets the required standards.</p>
      
      <h3>Understanding the Results</h3>
      <p>The tool evaluates three key parameters:</p>
      <ul>
        <li>Discomfort Glare Index (DGIP)</li>
        <li>Limitation of Luminous Intensity (LLI)</li>
        <li>Upward Waste Light Ratio (UWLR)</li>
      </ul>
    </div>
  </div>
</div>

<!-- Modal for Licence -->
<div id="licence-modal" class="modal">
  <div class="modal-content">
    <span class="close-modal">&times;</span>
    <h2>Licence Information</h2>
    <div class="modal-body">
      <h3>Compliance Evaluation Tool</h3>
      <p>© 2025 AI Lighting</p>
      
      <h3>Terms of Use</h3>
      <p>This software is provided for evaluating lighting compliance with AS1158.3.1 Category P standards.</p>
      
      <h3>Disclaimer</h3>
      <p>While this tool aims to provide accurate compliance evaluation, the final responsibility for ensuring compliance with standards rests with the user. The developers make no warranties regarding the accuracy of the results.</p>
      
      <h3>Contact</h3>
      <p>For licensing inquiries, please contact support@ailighting.com</p>
    </div>
  </div>
</div>
```

## CSS Changes

### 1. Update Dark Mode Button Styling
Modify the dark mode button styling to position it within the container:

```css
/* BEFORE */
/* Dark mode toggle */
.dark-mode-toggle {
  position: fixed;
  top: 10px;
  right: 10px;
  padding: 4px 8px;
  font-size: 12px;
  cursor: pointer;
  border: 1px solid #ccc;
  background-color: #eee;
  border-radius: 4px;
  transition: background-color 0.3s;
}
body.dark-mode .dark-mode-toggle {
  background-color: #444;
  border-color: #666;
  color: #eee;
}

/* AFTER */
/* Utility Buttons Container */
.utility-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-bottom: 15px;
}

/* Utility Button Styling */
.utility-button {
  padding: 4px 8px;
  font-size: 12px;
  cursor: pointer;
  border: 1px solid #ccc;
  background-color: #eee;
  border-radius: 4px;
  transition: background-color 0.3s, color 0.3s;
}

.utility-button:hover {
  background-color: #ddd;
}

body.dark-mode .utility-button {
  background-color: #444;
  border-color: #666;
  color: #eee;
}

body.dark-mode .utility-button:hover {
  background-color: #555;
}
```

### 2. Add Modal Dialog Styling
Add or update the modal dialog styling:

```css
/* Modal Styles */
.modal {
  display: none;
  position: fixed;
  z-index: 1000;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0,0,0,0.5);
  overflow-y: auto;
}

.modal-content {
  background-color: #fefefe;
  margin: 5% auto;
  padding: 20px;
  border: 1px solid #888;
  width: 70%;
  max-width: 800px;
  border-radius: 5px;
  box-shadow: 0 4px 8px rgba(0,0,0,0.2);
}

.modal-body {
  max-height: 70vh;
  overflow-y: auto;
  padding: 10px 0;
}

body.dark-mode .modal-content {
  background-color: #333;
  color: #eee;
  border-color: #555;
}

.close-modal {
  color: #aaa;
  float: right;
  font-size: 28px;
  font-weight: bold;
  cursor: pointer;
}

.close-modal:hover {
  color: #000;
}

body.dark-mode .close-modal {
  color: #ccc;
}

body.dark-mode .close-modal:hover {
  color: #fff;
}
```

## JavaScript Changes

### 1. Add Event Listeners for New Buttons
Add event listeners for the new buttons in the `setupEventListeners` function in `ui.js`:

```javascript
// BEFORE
export function setupEventListeners() {
  // Dark mode toggle functionality
  document.getElementById('toggle-dark').addEventListener('click', function() {
    document.body.classList.toggle('dark-mode');
    this.textContent = document.body.classList.contains('dark-mode') ? 'Light Mode' : 'Dark Mode';
  });
  
  // Other event listeners...
}

// AFTER
export function setupEventListeners() {
  // Dark mode toggle functionality
  document.getElementById('toggle-dark').addEventListener('click', function() {
    document.body.classList.toggle('dark-mode');
    this.textContent = document.body.classList.contains('dark-mode') ? 'Light Mode' : 'Dark Mode';
  });
  
  // User Guide button
  document.getElementById('user-guide-btn').addEventListener('click', function() {
    document.getElementById('user-guide-modal').style.display = 'block';
  });
  
  // Licence button
  document.getElementById('licence-btn').addEventListener('click', function() {
    document.getElementById('licence-modal').style.display = 'block';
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
  
  // Other event listeners...
}
```

## Visual Mockup

```
+------------------------------------------+
| Container                                |
| [User Guide] [Licence] [Dark Mode]       |
|                                          |
| Compliance Evaluation Tool               |
| AS1158.3.1 Category P...                 |
|                                          |
| +--------------------------------------+ |
| | Tab Navigation                       | |
| +--------------------------------------+ |
|                                          |
| Content...                               |
|                                          |
+------------------------------------------+
```

## Implementation Steps

1. Update the HTML file to move the dark mode button and add new buttons
2. Add the modal dialog HTML elements
3. Update the CSS to style the utility buttons and modals
4. Add JavaScript event listeners for the new buttons and modal functionality

## Next Steps

After reviewing this plan, we should switch to Code mode to implement these changes.