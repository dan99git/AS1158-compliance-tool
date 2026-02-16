# Plan for Displaying IES File Data in the Container

## Overview

The task is to display all the IES file data in the remaining space of the container, below the dropdown and tilt angle controls that are now aligned in one row at the top.

## IES File Data to Display

Based on the image provided, the IES file data includes:

**Left Column:**
1. [TEST]
2. [TESTLAB]
3. [TESTDATE]
4. [ISSUEDATE]
5. [NEARFIELD]
6. [LAMPPOSITION]
7. [OTHER]
8. [MANUFAC]
9. [LAMP]

**Right Column:**
10. Number of Lamps
11. Lumens per Lamp
12. Candela Multiplier
13. Number of Vertical Angles
14. Number of Horizontal Angles
15. Photometric Type
16. Units Type
17. Width (LP)
18. Length (LR)
19. Height
20. Ballast Factor
21. Input Watts

## Design Approach

We'll create a two-column layout to display the IES file data in a neat and organized way:

1. Add a new div container below the existing controls
2. Use CSS Grid or Flexbox to create a two-column layout
3. Display the data in a clean, readable format with labels and values
4. Ensure the layout is responsive and maintains proper alignment

## HTML Structure

```html
<div class="compliance-result" id="placeholder-box">
  <h3>IES File Controls</h3>
  <!-- Existing controls in one row -->
  <div style="display:flex; align-items:center; flex-wrap:nowrap;">
    <select id="stored-files-select" style="padding:8px; margin-right:20px; min-width:200px;">
      <option value="">Select Saved File</option>
    </select>
    <label for="tilt-angle" style="margin-right:10px;">Tilt Angle (degrees):</label>
    <input type="number" id="tilt-angle" value="0" step="0.1" style="padding:6px; width:100px; margin-right:10px;">
    <button id="apply-tilt" class="action-button">Apply Tilt</button>
  </div>
  
  <!-- New container for IES file data -->
  <div id="ies-data-container" style="margin-top:20px; display:grid; grid-template-columns:1fr 1fr; gap:20px;">
    <!-- Left Column -->
    <div class="ies-data-column">
      <div class="data-item">
        <label>[TEST]:</label>
        <div id="ies-test" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>[TESTLAB]:</label>
        <div id="ies-testlab" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>[TESTDATE]:</label>
        <div id="ies-testdate" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>[ISSUEDATE]:</label>
        <div id="ies-issuedate" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>[NEARFIELD]:</label>
        <div id="ies-nearfield" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>[LAMPPOSITION]:</label>
        <div id="ies-lampposition" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>[OTHER]:</label>
        <div id="ies-other" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>[MANUFAC]:</label>
        <div id="ies-manufac" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>[LAMP]:</label>
        <div id="ies-lamp" class="data-value">-</div>
      </div>
    </div>
    
    <!-- Right Column -->
    <div class="ies-data-column">
      <div class="data-item">
        <label>Number of Lamps:</label>
        <div id="ies-num-lamps" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Lumens per Lamp:</label>
        <div id="ies-lumens-per-lamp" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Candela Multiplier:</label>
        <div id="ies-candela-multiplier" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Number of Vertical Angles:</label>
        <div id="ies-num-vertical-angles" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Number of Horizontal Angles:</label>
        <div id="ies-num-horizontal-angles" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Photometric Type:</label>
        <div id="ies-photometric-type" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Units Type:</label>
        <div id="ies-units-type" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Width (LP):</label>
        <div id="ies-width-lp" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Length (LR):</label>
        <div id="ies-length-lr" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Height:</label>
        <div id="ies-height" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Ballast Factor:</label>
        <div id="ies-ballast-factor" class="data-value">-</div>
      </div>
      <div class="data-item">
        <label>Input Watts:</label>
        <div id="ies-input-watts" class="data-value">-</div>
      </div>
    </div>
  </div>
</div>
```

## CSS Styling

We'll add the following CSS styles to make the data display clean and organized:

```css
.ies-data-column {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.data-item {
  display: flex;
  align-items: center;
}

.data-item label {
  min-width: 180px;
  font-weight: bold;
  margin-right: 10px;
}

.data-value {
  flex: 1;
  padding: 5px 10px;
  background-color: #f5f5f5;
  border-radius: 4px;
  min-height: 20px;
}

body.dark-mode .data-value {
  background-color: #444;
  color: #eee;
}
```

## JavaScript Updates

We'll need to update the JavaScript code to populate the IES file data when a file is selected. We'll modify the `displayLuminaireData` function in the `dataDisplay.js` file to update these new elements with the IES file data.

The key changes will be:
1. Add code to populate the IES data fields when a file is loaded
2. Ensure the data is updated when switching between files
3. Clear the data fields when no file is selected

This approach will create a clean, organized display of the IES file data in the container, while maintaining the existing functionality.