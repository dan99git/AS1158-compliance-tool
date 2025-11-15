Below is one approach that splits the single‐file application into a structured, multifile project with a Node.js back end. In this example the front‐end files (HTML, CSS and JavaScript) reside in a public folder, while the back end (using Express) serves the static files and exposes a few API endpoints to save and load the parsed data as markdown files. The markdown files are stored in a directory (named “stored_files”) and are listed on a new “Stored Files” tab. When a stored file is clicked the application loads its content into the IES Viewer tab so that the user may make changes and then press the single “Save Changes” button to both update the back end file and refresh the view.

The following file structure is suggested:

```
project/
├── package.json
├── server.js
├── stored_files/          <-- Directory to store markdown files (create this folder)
└── public/
    ├── index.html
    ├── css/
    │   └── styles.css
    └── js/
        └── main.js
```

Below are the contents for each file.

---

### package.json

```json
{
  "name": "ies-compliance-tool",
  "version": "1.0.0",
  "description": "IES LM-63-2002 Compliance Verification Tool with backend storage",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.18.2"
  }
}
```

---

### server.js

```javascript
const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();

const PORT = process.env.PORT || 3000;
const storedFilesDir = path.join(__dirname, 'stored_files');

// Middleware to parse JSON bodies
app.use(express.json());

// Serve static files from public folder
app.use(express.static(path.join(__dirname, 'public')));

// API endpoint to get list of stored markdown files
app.get('/api/files', (req, res) => {
  fs.readdir(storedFilesDir, (err, files) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error reading stored files directory.' });
    }
    // Filter to only .md files
    const mdFiles = files.filter(file => file.endsWith('.md'));
    res.json(mdFiles);
  });
});

// API endpoint to get the content of a given file
app.get('/api/file/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(storedFilesDir, filename);
  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error reading the file.' });
    }
    res.json({ content: data });
  });
});

// API endpoint to save/update a file
app.post('/api/file', (req, res) => {
  let { filename, content } = req.body;
  if (!filename || !content) {
    return res.status(400).json({ error: 'Filename and content are required.' });
  }
  // Ensure the file has .md extension
  if (!filename.endsWith('.md')) {
    filename += '.md';
  }
  const filePath = path.join(storedFilesDir, filename);
  fs.writeFile(filePath, content, 'utf8', (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error saving the file.' });
    }
    res.json({ message: 'File saved successfully.' });
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

---

### public/index.html

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>IES LM-63-2002 Compliance Verification Tool</title>
  <link rel="stylesheet" href="css/styles.css">
</head>
<body>
  <!-- Dark Mode Toggle -->
  <button class="dark-mode-toggle" id="toggle-dark">Dark Mode</button>

  <div class="container">
    <h1>IES LM-63-2002 Compliance Verification Tool</h1>

    <!-- Main Tab Navigation -->
    <div class="tab">
      <button class="tablinks active" onclick="openTab(event, 'IESViewer')">IES Viewer</button>
      <button class="tablinks" onclick="openTab(event, 'Compliance')">Compliance Verification</button>
      <button class="tablinks" onclick="openTab(event, 'LuminaireSpecs')">Luminaire Specifications</button>
      <button class="tablinks" onclick="openTab(event, 'Methodology')">Methodology</button>
      <button class="tablinks" onclick="openTab(event, 'StoredFiles')">Stored Files</button>
    </div>

    <!-- IES Viewer Tab Content -->
    <div id="IESViewer" class="tabcontent active">
      <div id="form-buttons" style="margin-bottom:20px;">
        <!-- File name input -->
        <input type="text" id="file-name" placeholder="Enter file name" style="padding:6px; width:200px; margin-right:10px;">
        <button id="save-changes" class="action-button">Save Changes</button>
        <!-- Styled label for the file input -->
        <label for="file-input" class="file-label">Choose File</label>
        <input type="file" id="file-input" accept=".ies">
      </div>
      <div id="luminaire-data"></div>

      <!-- Tilt Angle Input -->
      <div id="tilt-input" style="margin-bottom:20px;">
        <label for="tilt-angle">Tilt Angle (degrees):</label>
        <input type="number" id="tilt-angle" value="0" step="0.1" style="padding:6px; width:100px; margin-left:10px;">
        <button id="apply-tilt" class="action-button" style="margin-left:10px;">Apply Tilt</button>
      </div>

      <div class="scroll-container">
        <table id="candela-table"></table>
      </div>
    </div>

    <!-- Compliance Verification Tab Content -->
    <div id="Compliance" class="tabcontent">
      <h2>Compliance Verification</h2>
      <div id="compliance-section">
        <!-- DGIP Calculation -->
        <div class="compliance-result" id="dgip-result">
          <h3>Discomfort Glare Index for Pedestrians (DGIP)</h3>
          <p>
            <label for="mounting-height">Mounting Height:</label>
            <select id="mounting-height" style="display:inline-block; width:auto; margin-left:10px;">
              <option value="below">Below 6m</option>
              <option value="above">6m and Above</option>
            </select>
          </p>
          <div class="scroll-container">
            <table class="compliance-table">
              <tr>
                <th>DGIP Value</th>
                <th>Maximum Allowed DGIP</th>
                <th>Compliance Status</th>
              </tr>
              <tr>
                <td id="dgip-value">-</td>
                <td id="dgip-max">-</td>
                <td id="dgip-status">-</td>
              </tr>
            </table>
          </div>
        </div>

        <!-- LLI Calculation -->
        <div class="compliance-result" id="lli-result">
          <h3>Limitation of Luminous Intensity (LLI)</h3>
          <div class="scroll-container">
            <table class="compliance-table">
              <tr>
                <th>Angle Range</th>
                <th>Allowed (cd or cd/1000 lm)</th>
                <th>Observed (cd)</th>
                <th>Compliance Status</th>
              </tr>
              <tr>
                <td>80° to &lt;90°</td>
                <td id="lli-80-90-allowed">-</td>
                <td id="lli-80-90-observed">-</td>
                <td id="lli-80-90-status">-</td>
              </tr>
              <tr>
                <td>At 90°</td>
                <td id="lli-90-allowed">-</td>
                <td id="lli-90-observed">-</td>
                <td id="lli-90-status">-</td>
              </tr>
            </table>
          </div>
          <p>
            <span>Overall Compliance Status:</span> <span id="lli-status">-</span>
          </p>
        </div>

        <!-- UWLR Calculation -->
        <div class="compliance-result" id="uwlr-result">
          <h3>Upward Waste Light Ratio (UWLR)</h3>
          <p>
            <label for="luminaire-application">Luminaire Application:</label>
            <select id="luminaire-application" style="display:inline-block; width:auto; margin-left:10px;">
              <option value="PR">Local Roads, Pathways (PR, PP, PC)</option>
              <option value="PA">Public Activity Areas (PA, PE)</option>
            </select>
          </p>
          <p>
            <label for="light-source-type">Light Source Type:</label>
            <select id="light-source-type" style="display:inline-block; width:auto; margin-left:10px;">
              <option value="Non-SSL">Non-SSL</option>
              <option value="SSL">SSL</option>
            </select>
          </p>
          <div class="scroll-container">
            <table class="compliance-table">
              <tr>
                <th>UWLR Value (%)</th>
                <th>Maximum Allowed UWLR (%)</th>
                <th>Compliance Status</th>
              </tr>
              <tr>
                <td id="uwlr-value">-</td>
                <td id="uwlr-max">-</td>
                <td id="uwlr-status">-</td>
              </tr>
            </table>
          </div>
        </div>

        <!-- Calculate Compliance Button -->
        <button id="calculate-compliance" class="action-button">Calculate Compliance</button>
      </div>
    </div>

    <!-- Luminaire Specifications Tab Content -->
    <div id="LuminaireSpecs" class="tabcontent">
      <h2>Luminaire Specifications</h2>
      <table class="spec-table" id="spec-table">
        <thead>
          <tr>
            <th colspan="7" class="header-main">Luminaire Specification in Mounted Position</th>
            <th colspan="13" class="header-main">LIGHT TECHNICAL PARAMETER</th>
          </tr>
          <tr>
            <th colspan="6" class="header-sub">Category P Application</th>
            <th rowspan="2" class="header-sub">Category P Application</th>
            <th colspan="4" class="ltp-header">3.7 CONTROL OF GLARE AND UPWARD WASTE LIGHT</th>
            <th colspan="6" class="glare-header">3.9 LIMITATION OF DISCOMFORT GLARE FOR SSL LUMINAIRES</th>
            <th colspan="2" class="intensity-header">3.8 LIMITATION OF LUMINOUS INTENSITY</th>
            <th class="uwlr-header">3.10 UWLR</th>
          </tr>
          <tr>
            <th>Luminaire Make and Model</th>
            <th>Symbol</th>
            <th>Quant.</th>
            <th>Luminous flux (Lumens)</th>
            <th>Mounting Height (M)</th>
            <th>Tilt (Deg)</th>
            <th>Intensity I (cd)</th>
            <th>Adjusted Angle of Elevation (degrees)</th>
            <th>LR</th>
            <th>LP</th>
            <th>DGIP</th>
            <th>DGIP max</th>
            <th>Any angle from 80° to less than 90°</th>
            <th>Min Req.</th>
            <th>180cd/1000 lm</th>
            <th>At 90°</th>
            <th>Min Req.</th>
            <th>Actual</th>
            <th>Min Req.</th>
            <th>UWLR</th>
          </tr>
        </thead>
        <tbody id="spec-table-body">
          <!-- Dynamic rows will be populated here -->
        </tbody>
      </table>
      <button id="add-row" class="action-button">Add Row</button>
    </div>

    <!-- Methodology Tab Content with Nested Tabs -->
    <div id="Methodology" class="tabcontent">
      <h2>Methodology</h2>
      <div class="nested-tabs">
        <button class="nested-tablinks active" onclick="openNestedTab(event, 'MethodDGIP')">DGIP</button>
        <button class="nested-tablinks" onclick="openNestedTab(event, 'MethodLLI')">LLI</button>
        <button class="nested-tablinks" onclick="openNestedTab(event, 'MethodUWLR')">UWLR</button>
      </div>
      <div id="MethodDGIP" class="nested-tabcontent active">
        <h3>DGIP Methodology</h3>
        <p>
          <strong>Formula:</strong> DGIP = I<sub>avg</sub> / √AL<br>
          <strong>Variables:</strong>
          <ul>
            <li><em>I<sub>avg</sub></em> – Average luminous intensity from the candela distribution (in cd) measured between 65° and 85° (adjusted for tilt).</li>
            <li><em>AL</em> – Luminous area (in m²) computed as: AL = (Rounded Width [LP] × Rounded Length [LR] × cos(θ)); here, θ is fixed at 75°.</li>
          </ul>
          <strong>Inputs:</strong> Lamp data (number, lumens per lamp, candela multiplier), physical dimensions (Width (LP), Length (LR)), and candela values.<br>
          <strong>Steps:</strong>
          <ol>
            <li>Round the luminaire dimensions to the nearest 0.005 m.</li>
            <li>Calculate AL using the rounded dimensions and cos(75°).</li>
            <li>Extract candela values between 65° and 85° and compute their average, I<sub>avg</sub>.</li>
            <li>Divide I<sub>avg</sub> by the square root of AL to get DGIP.</li>
            <li>Compare the computed DGIP against a maximum allowed value (which varies with mounting height and luminaire application) to determine compliance.</li>
          </ol>
        </p>
      </div>
      <div id="MethodLLI" class="nested-tabcontent">
        <h3>LLI Methodology</h3>
        <p>
          <strong>Overview:</strong> LLI evaluates the luminous intensity limits at specific vertical angles.<br>
          <strong>For 80° to &lt;90° and at 90°:</strong>
          <ul>
            <li>If the luminaire’s total luminous flux is ≤ 4000 lm, fixed intensity criteria are used (e.g. 720 cd and 300 cd respectively).</li>
            <li>If total flux exceeds 4000 lm, criteria are scaled by a cd per 1000 lm ratio (e.g. 180 cd/1000 lm and 80 cd/1000 lm).</li>
          </ul>
          <strong>Inputs:</strong> Total lumens, candela distribution data.<br>
          <strong>Steps:</strong>
          <ol>
            <li>Compute the total luminous flux based on lamp data.</li>
            <li>Determine the criteria for the two angle ranges.</li>
            <li>From the candela table, extract the maximum intensity values for the 80° to &lt;90° range and exactly at 90°.</li>
            <li>Compare these observed intensities to the respective criteria to decide compliance.</li>
          </ol>
        </p>
      </div>
      <div id="MethodUWLR" class="nested-tabcontent">
        <h3>UWLR Methodology</h3>
        <p>
          <strong>Formula:</strong> UWLR (%) = (Upward Lumens / Total Lumens) × 100<br>
          <strong>Variables:</strong>
          <ul>
            <li><em>Upward Lumens</em> – The sum of lumens emitted above the horizontal (90°) angle.</li>
            <li><em>Total Lumens</em> – The integrated lumens calculated over the entire photometric distribution.</li>
          </ul>
          <strong>Inputs:</strong> Candela distribution across vertical and horizontal angles, the angular spacing (deltaTheta).<br>
          <strong>Steps:</strong>
          <ol>
            <li>Determine the angular delta (in radians) between vertical measurement points.</li>
            <li>For each vertical angle, calculate the corresponding solid angle element using 2π sin(θ) (deltaTheta in radians).</li>
            <li>Multiply the candela value at each angle by the solid angle element to obtain lumens per segment.</li>
            <li>Sum all the lumens to get Total Lumens and separately sum the lumens for angles above 90° for Upward Lumens.</li>
            <li>Compute the UWLR percentage and compare it against a maximum allowed value based on the luminaire application and light source type.</li>
          </ol>
        </p>
      </div>
    </div>

    <!-- Stored Files Tab Content -->
    <div id="StoredFiles" class="tabcontent">
      <h2>Stored Files</h2>
      <div id="stored-files-list"></div>
      <button id="refresh-files" class="action-button">Refresh List</button>
    </div>
  </div>

  <script src="js/main.js"></script>
</body>
</html>
```

---

### public/css/styles.css

```css
/* Global Styles */
* {
  box-sizing: border-box;
}
body {
  font-family: Arial, sans-serif;
  margin: 0;
  background-color: #f9f9f9;
  color: #333;
  line-height: 1.6;
  transition: background-color 0.3s, color 0.3s;
}
body.dark-mode {
  background-color: #222;
  color: #eee;
}
.container {
  max-width: 1200px;
  margin: 20px auto;
  padding: 20px;
  background-color: #fff;
  border: 1px solid #ddd;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}
body.dark-mode .container {
  background-color: #333;
  border-color: #555;
}
h1, h2, h3 {
  margin-top: 0;
}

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

/* Main Tab Navigation */
.tab {
  display: flex;
  border-bottom: 1px solid #ccc;
  margin: 20px 0;
}
.tab button {
  flex: 1;
  background-color: #eee;
  border: none;
  padding: 12px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}
.tab button:hover {
  background-color: #ddd;
}
.tab button.active {
  background-color: #ccc;
  font-weight: bold;
}

/* Main Tab Content */
.tabcontent {
  display: none;
  animation: fadeIn 0.3s;
}
.tabcontent.active {
  display: block;
}
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* Nested Tabs for Methodology */
.nested-tabs {
  display: flex;
  border-bottom: 1px solid #aaa;
  margin: 10px 0;
}
.nested-tabs button {
  flex: 1;
  background-color: #ddd;
  border: none;
  padding: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s;
}
.nested-tabs button:hover {
  background-color: #ccc;
}
.nested-tabs button.active {
  background-color: #bbb;
  font-weight: bold;
}
.nested-tabcontent {
  display: none;
  animation: fadeIn 0.3s;
  padding: 10px;
  border: 1px solid #aaa;
  border-top: none;
}
.nested-tabcontent.active {
  display: block;
}

/* Form and Data Display */
#luminaire-data form {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-bottom: 20px;
}
.data-column {
  flex: 1;
  min-width: 300px;
  padding: 10px;
  background-color: #fafafa;
  border: 1px solid #ddd;
  border-radius: 4px;
}
body.dark-mode .data-column {
  background-color: #444;
  border-color: #666;
}
.data-column label {
  display: block;
  margin-bottom: 8px;
}
.editable-input {
  width: 100%;
  padding: 6px;
  margin-top: 4px;
  border: 1px solid #ccc;
  border-radius: 4px;
}
/* Remove inner borders from inputs in the spec table */
#spec-table input {
  border: none;
  outline: none;
  width: 90%;
}

/* Tables */
table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 20px;
}
th, td {
  border: 1px solid #ccc;
  padding: 8px;
  text-align: center;
  white-space: nowrap;
}
th {
  background-color: #f2f2f2;
}
body.dark-mode th {
  background-color: #555;
}
tr:nth-child(even) {
  background-color: #f5f7fa;
}
body.dark-mode tr:nth-child(even) {
  background-color: #444;
}

/* Compliance Result Styling */
.compliant {
  color: green;
  font-weight: bold;
}
.non-compliant {
  color: red;
  font-weight: bold;
}

/* Button Styling */
.action-button {
  padding: 8px 16px;
  min-width: 120px;
  min-height: 40px;
  border: 1px solid #ccc;
  background-color: #eee;
  color: #333;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
  display: inline-block;
  text-align: center;
  line-height: 24px;
}
.action-button:hover {
  background-color: #ddd;
}
/* File input styling: Hide the real input and style its label */
#file-input {
  display: none;
}
.file-label {
  cursor: pointer;
  padding: 8px 16px;
  min-width: 120px;
  min-height: 40px;
  border: 1px solid #ccc;
  background-color: #eee;
  color: #333;
  border-radius: 4px;
  display: inline-block;
  text-align: center;
  line-height: 24px;
  transition: background-color 0.3s;
}
.file-label:hover {
  background-color: #ddd;
}
```

---

### public/js/main.js

```javascript
// Global Variables
let verticalAngles = [];
let adjustedVerticalAngles = [];
let horizontalAngles = [];
let candelaValues = [];
let luminaireData = {};
let keywords = {};
let tiltData = {};
let tiltAngle = 0;
let complianceResults = {};
let specRows = []; // Array to hold rows for the specifications table
let currentFileName = ''; // Stores the current IES file name

// Main Tab Functionality
function openTab(evt, tabName) {
  const tabcontent = document.getElementsByClassName("tabcontent");
  for (let i = 0; i < tabcontent.length; i++) {
    tabcontent[i].classList.remove("active");
  }
  const tablinks = document.getElementsByClassName("tablinks");
  for (let i = 0; i < tablinks.length; i++) {
    tablinks[i].classList.remove("active");
  }
  document.getElementById(tabName).classList.add("active");
  evt.currentTarget.classList.add("active");

  // If Stored Files tab is activated, fetch file list
  if (tabName === 'StoredFiles') {
    fetchStoredFiles();
  }
}

// Nested Tab Functionality for Methodology
function openNestedTab(evt, nestedTabName) {
  const nestedTabcontents = document.getElementsByClassName("nested-tabcontent");
  for (let i = 0; i < nestedTabcontents.length; i++) {
    nestedTabcontents[i].classList.remove("active");
  }
  const nestedTablinks = document.getElementsByClassName("nested-tablinks");
  for (let i = 0; i < nestedTablinks.length; i++) {
    nestedTablinks[i].classList.remove("active");
  }
  document.getElementById(nestedTabName).classList.add("active");
  evt.currentTarget.classList.add("active");
}

// Dark mode toggle functionality
document.getElementById('toggle-dark').addEventListener('click', function() {
  document.body.classList.toggle('dark-mode');
  this.textContent = document.body.classList.contains('dark-mode') ? 'Light Mode' : 'Dark Mode';
});

// Event Listeners for Dropdowns to trigger recalculation
document.getElementById('mounting-height').addEventListener('change', () => {
  calculateCompliance();
  populateSpecTable();
});
document.getElementById('luminaire-application').addEventListener('change', () => {
  calculateCompliance();
  populateSpecTable();
});
document.getElementById('light-source-type').addEventListener('change', () => {
  calculateCompliance();
  populateSpecTable();
});

// File Input Event Listener
document.getElementById('file-input').addEventListener('change', function(e) {
  const file = e.target.files[0];
  if (!file) return;
  currentFileName = file.name;
  document.getElementById('file-name').value = currentFileName;
  const reader = new FileReader();
  reader.onload = function(e) {
    const text = e.target.result;
    parseIESFile(text);
  };
  reader.readAsText(file);
});

// Apply Tilt Event Listener
document.getElementById('apply-tilt').addEventListener('click', function() {
  tiltAngle = parseFloat(document.getElementById('tilt-angle').value) || 0;
  applyTilt(tiltAngle);
  calculateCompliance();
  populateSpecTable();
});

// Save Changes Event Listener - saves data to back end and updates tables
document.getElementById('save-changes').addEventListener('click', function() {
  saveLuminaireData();
  saveToMarkdown();
  calculateCompliance();
  populateSpecTable();
});

// Calculate Compliance Button Listener
document.getElementById('calculate-compliance').addEventListener('click', function() {
  calculateCompliance();
  populateSpecTable();
});

// Add Row Button Listener for Luminaire Specifications
document.getElementById('add-row').addEventListener('click', function() {
  specRows.push({ symbol: '', quant: '', tilt: tiltAngle });
  populateSpecTable();
});

// Refresh Stored Files List Button
document.getElementById('refresh-files').addEventListener('click', fetchStoredFiles);

// Fetch Stored Files from the back end
function fetchStoredFiles() {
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
function loadStoredFile(filename) {
  fetch(`/api/file/${filename}`)
    .then(response => response.json())
    .then(data => {
      const content = data.content;
      // Expect the markdown file to contain a JSON code block between ```json and ```
      const jsonMatch = content.match(/```json([\s\S]*?)```/);
      if (jsonMatch && jsonMatch[1]) {
        try {
          const savedData = JSON.parse(jsonMatch[1]);
          // Restore state from savedData
          luminaireData = savedData.luminaireData || {};
          keywords = savedData.keywords || {};
          complianceResults = savedData.complianceResults || {};
          specRows = savedData.specRows || [];
          tiltAngle = savedData.tiltAngle || 0;
          verticalAngles = savedData.verticalAngles || [];
          adjustedVerticalAngles = savedData.adjustedVerticalAngles || [];
          horizontalAngles = savedData.horizontalAngles || [];
          candelaValues = savedData.candelaValues || [];
          document.getElementById('file-name').value = filename;
          currentFileName = filename;
          displayLuminaireData();
          displayCandelaTable();
          populateSpecTable();
        } catch (err) {
          console.error(err);
          alert('Error parsing the stored file data.');
        }
      } else {
        alert('No valid JSON data found in the markdown file.');
      }
    })
    .catch(err => {
      console.error(err);
      alert('Error loading the file.');
    });
}

// Generate markdown content from the current state
function generateMarkdown() {
  const dataToSave = {
    luminaireData,
    keywords,
    complianceResults,
    specRows,
    tiltAngle,
    verticalAngles,
    adjustedVerticalAngles,
    horizontalAngles,
    candelaValues
  };
  const markdownContent = `
# IES LM-63-2002 Data

**Filename:** ${currentFileName}

Below is the saved data in JSON format:

\`\`\`json
${JSON.stringify(dataToSave, null, 2)}
\`\`\`
`;
  return markdownContent.trim();
}

// Save current data to the back end as a markdown file
function saveToMarkdown() {
  currentFileName = document.getElementById('file-name').value || currentFileName || 'untitled.ies';
  // Ensure the file name has .md extension (for storage)
  let mdFileName = currentFileName;
  if (!mdFileName.endsWith('.md')) {
    mdFileName += '.md';
  }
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
      // Optionally, refresh the stored files list
      fetchStoredFiles();
    })
    .catch(err => {
      console.error(err);
      alert('Error saving file.');
    });
}

// ---------- Parsing and Data Display Functions ----------

function parseIESFile(text) {
  try {
    const lines = text.split(/\r?\n/).map(line => line.trim());
    let index = 0;
    if (!lines[index].startsWith('IESNA')) {
      alert('Invalid IES file: Missing IESNA identifier.');
      return;
    }
    const iesIdentifier = lines[index++];
    if (!iesIdentifier.match(/IESNA:? ?LM-63(-)?2002/i)) {
      alert('Unsupported IES file version. This parser supports LM-63-2002.');
      return;
    }
    keywords = {};
    while (index < lines.length && !lines[index].startsWith('TILT=')) {
      if (lines[index].startsWith('[')) {
        const keywordLine = lines[index++];
        const match = keywordLine.match(/^\[([^\]]+)\](.*)/);
        if (match) {
          const keyword = match[1].toUpperCase();
          let value = match[2].trim();
          while (index < lines.length && lines[index].startsWith('[MORE]')) {
            value += ' ' + lines[index++].replace('[MORE]', '').trim();
          }
          keywords[keyword] = value;
        } else {
          index++;
        }
      } else {
        index++;
      }
    }
    if (index >= lines.length || !lines[index].startsWith('TILT=')) {
      alert('Invalid IES file: Missing TILT= line.');
      return;
    }
    let tiltLine = lines[index++];
    tiltData = {
      type: null,
      lampToLuminaireGeometry: null,
      numTiltAngles: null,
      tiltAngles: [],
      multiplierFactors: []
    };
    const tiltMatch = tiltLine.match(/^TILT\s*=\s*(.*)$/i);
    if (tiltMatch) {
      const tiltValue = tiltMatch[1].trim().toUpperCase();
      if (tiltValue === 'NONE') {
        tiltData.type = 'NONE';
      } else if (tiltValue === 'INCLUDE') {
        tiltData.type = 'INCLUDE';
        index = parseTiltData(lines, index, tiltData);
      } else {
        tiltData.type = 'FILE';
        tiltData.filename = tiltValue;
      }
    } else {
      alert('Invalid TILT= line.');
      return;
    }
    index = skipEmptyLines(lines, index);
    if (index >= lines.length) {
      alert('Unexpected end of file after TILT= line.');
      return;
    }
    const lampDataLine = lines[index++];
    const lampData = lampDataLine.trim().split(/\s+/).map(Number);
    if (lampData.length < 10) {
      alert('Invalid lamp and luminaire data line.');
      return;
    }
    const [numLamps, lumensPerLamp, candelaMultiplier, numVerticalAngles, numHorizontalAngles,
      photometricType, unitsType, width, length, height] = lampData;
    luminaireData = {
      'Number of Lamps': numLamps,
      'Lumens per Lamp': lumensPerLamp,
      'Candela Multiplier': candelaMultiplier,
      'Number of Vertical Angles': numVerticalAngles,
      'Number of Horizontal Angles': numHorizontalAngles,
      'Photometric Type': photometricType,
      'Units Type': unitsType,
      'Width (LP)': width,
      'Length (LR)': length,
      'Height': height
    };
    index = skipEmptyLines(lines, index);
    if (index >= lines.length) {
      alert('Unexpected end of file after lamp data.');
      return;
    }
    const ballastDataLine = lines[index++];
    const ballastData = ballastDataLine.trim().split(/\s+/).map(Number);
    if (ballastData.length < 3) {
      alert('Invalid ballast data line.');
      return;
    }
    const [ballastFactor, futureUse, inputWatts] = ballastData;
    luminaireData['Ballast Factor'] = ballastFactor;
    luminaireData['Input Watts'] = inputWatts;
    index = skipEmptyLines(lines, index);
    verticalAngles = [];
    index = parseAngleData(lines, index, numVerticalAngles, verticalAngles);
    index = skipEmptyLines(lines, index);
    horizontalAngles = [];
    index = parseAngleData(lines, index, numHorizontalAngles, horizontalAngles);
    index = skipEmptyLines(lines, index);
    candelaValues = [];
    const totalCandelaValues = numVerticalAngles * numHorizontalAngles;
    index = parseCandelaData(lines, index, numHorizontalAngles, numVerticalAngles, candelaValues);
    const candelaCount = candelaValues.reduce((sum, arr) => sum + arr.length, 0);
    if (candelaCount !== totalCandelaValues) {
      alert('Mismatch in total number of candela values.');
      return;
    }
    applyTilt(tiltAngle);
    displayLuminaireData();
    displayCandelaTable();
    calculateCompliance();
    populateSpecTable();
  } catch (error) {
    console.error(error);
    alert('An error occurred while parsing the IES file.');
  }
}

function skipEmptyLines(lines, index) {
  while (index < lines.length && lines[index] === '') {
    index++;
  }
  return index;
}

function parseTiltData(lines, index, tiltData) {
  index = skipEmptyLines(lines, index);
  if (index >= lines.length) throw new Error('Unexpected end of file while parsing tilt data.');
  const lampGeomLine = lines[index++];
  tiltData.lampToLuminaireGeometry = parseInt(lampGeomLine.trim());
  if (isNaN(tiltData.lampToLuminaireGeometry)) {
    throw new Error('Invalid lamp to luminaire geometry in tilt data.');
  }
  index = skipEmptyLines(lines, index);
  const numTiltAnglesLine = lines[index++];
  tiltData.numTiltAngles = parseInt(numTiltAnglesLine.trim());
  if (isNaN(tiltData.numTiltAngles)) {
    throw new Error('Invalid number of tilt angles in tilt data.');
  }
  index = skipEmptyLines(lines, index);
  tiltData.tiltAngles = [];
  index = parseAngleData(lines, index, tiltData.numTiltAngles, tiltData.tiltAngles);
  index = skipEmptyLines(lines, index);
  tiltData.multiplierFactors = [];
  index = parseAngleData(lines, index, tiltData.numTiltAngles, tiltData.multiplierFactors);
  return index;
}

function parseAngleData(lines, index, numAngles, anglesArray) {
  let anglesParsed = 0;
  while (anglesParsed < numAngles && index < lines.length) {
    const angleLine = lines[index++];
    const angleValues = angleLine.trim().split(/\s+/).map(Number);
    anglesArray.push(...angleValues);
    anglesParsed += angleValues.length;
  }
  if (anglesParsed !== numAngles) {
    throw new Error(`Expected ${numAngles} angles, but found ${anglesParsed}.`);
  }
  return index;
}

function parseCandelaData(lines, index, numHorizontalAngles, numVerticalAngles, candelaValues) {
  for (let h = 0; h < numHorizontalAngles; h++) {
    const horizontalCandela = [];
    let candelaParsed = 0;
    while (candelaParsed < numVerticalAngles && index < lines.length) {
      const candelaLine = lines[index++];
      const candelaValuesLine = candelaLine.trim().split(/\s+/).map(Number);
      horizontalCandela.push(...candelaValuesLine);
      candelaParsed += candelaValuesLine.length;
    }
    if (candelaParsed !== numVerticalAngles) {
      throw new Error(`Expected ${numVerticalAngles} candela values for horizontal angle ${h + 1}, but found ${candelaParsed}.`);
    }
    candelaValues.push(horizontalCandela);
  }
  return index;
}

function displayLuminaireData() {
  const container = document.getElementById('luminaire-data');
  container.innerHTML = '';
  const form = document.createElement('form');
  form.id = 'data-form';

  const keywordsColumn = document.createElement('div');
  keywordsColumn.className = 'data-column';
  const luminaireColumn = document.createElement('div');
  luminaireColumn.className = 'data-column';

  if (Object.keys(keywords).length > 0) {
    const keywordHeader = document.createElement('h3');
    keywordHeader.textContent = 'Keywords';
    keywordsColumn.appendChild(keywordHeader);
    for (const key in keywords) {
      const label = document.createElement('label');
      label.textContent = `[${key}]: `;
      const input = document.createElement('input');
      input.type = 'text';
      input.value = keywords[key];
      input.className = 'editable-input';
      input.dataset.keyword = key;
      label.appendChild(input);
      keywordsColumn.appendChild(label);
    }
  }

  const dataHeader = document.createElement('h3');
  dataHeader.textContent = 'Luminaire Data Points';
  luminaireColumn.appendChild(dataHeader);

  for (const key in luminaireData) {
    const label = document.createElement('label');
    label.textContent = `${key}: `;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = luminaireData[key];
    input.className = 'editable-input';
    input.dataset.key = key;
    label.appendChild(input);
    luminaireColumn.appendChild(label);
  }

  form.appendChild(keywordsColumn);
  form.appendChild(luminaireColumn);
  container.appendChild(form);
}

function saveLuminaireData() {
  const inputs = document.querySelectorAll('.editable-input');
  inputs.forEach(input => {
    if (input.dataset.key) {
      const key = input.dataset.key;
      luminaireData[key] = isNaN(input.value) ? input.value : parseFloat(input.value);
    } else if (input.dataset.keyword) {
      const key = input.dataset.keyword;
      keywords[key] = input.value;
    }
  });
  alert('Luminaire data and keywords updated.');
  displayCandelaTable();
}

function displayCandelaTable() {
  const table = document.getElementById('candela-table');
  table.innerHTML = '';
  const headerRow = document.createElement('tr');
  const cornerHeader = document.createElement('th');
  cornerHeader.textContent = 'Vertical \\ Horizontal';
  headerRow.appendChild(cornerHeader);

  horizontalAngles.forEach(angle => {
    const th = document.createElement('th');
    th.textContent = Math.round(angle);
    headerRow.appendChild(th);
  });
  table.appendChild(headerRow);

  for (let v = 0; v < adjustedVerticalAngles.length; v++) {
    const row = document.createElement('tr');
    const angleCell = document.createElement('th');
    angleCell.textContent = Math.round(adjustedVerticalAngles[v]);
    row.appendChild(angleCell);

    for (let h = 0; h < horizontalAngles.length; h++) {
      const cell = document.createElement('td');
      cell.textContent = Math.round(candelaValues[h][v]);
      row.appendChild(cell);
    }
    table.appendChild(row);
  }
}

function applyTilt(angle) {
  tiltAngle = angle;
  adjustedVerticalAngles = verticalAngles.map(a => a + tiltAngle);
  displayCandelaTable();
}

function calculateCompliance() {
  calculateDGIP();
  calculateLLI();
  calculateUWLR();
}

function calculateDGIP() {
  const mountingHeightOption = document.getElementById('mounting-height').value;
  const mountingHeight = mountingHeightOption === 'below' ? 5.999 : 6;
  const widthLP = parseFloat(luminaireData['Width (LP)']) || 0;
  const lengthLR = parseFloat(luminaireData['Length (LR)']) || 0;
  const roundUp = num => Math.ceil(num / 0.005) * 0.005;
  const roundedLP = roundUp(widthLP);
  const roundedLR = roundUp(lengthLR);
  const angle = 75;
  const AL = roundedLP * roundedLR * Math.cos(angle * (Math.PI / 180));
  const I_values = getCandelaInRange(65, 85);
  const I_avg = I_values.length > 0 ? I_values.reduce((a, b) => a + b, 0) / I_values.length : 0;
  const DGIP = AL > 0 ? I_avg / Math.sqrt(AL) : 0;
  let DGIPmax;
  const application = getLuminaireApplication();
  if (application === 'PA' || application === 'LATMs') {
    DGIPmax = mountingHeight < 6 ? 42000 : 50000;
  } else if (application === 'PR') {
    DGIPmax = mountingHeight < 6 ? 35000 : 40000;
  } else {
    DGIPmax = mountingHeight < 6 ? 42000 : 50000;
  }
  const complianceStatus = DGIP <= DGIPmax ? 'Compliant' : 'Non-Compliant';
  complianceResults.DGIP = {
    value: Math.round(DGIP),
    max: DGIPmax,
    status: complianceStatus,
    mountingHeight: mountingHeight
  };
  document.getElementById('dgip-value').textContent = Math.round(DGIP);
  document.getElementById('dgip-max').textContent = DGIPmax;
  document.getElementById('dgip-status').textContent = complianceStatus;
  document.getElementById('dgip-status').className = complianceStatus === 'Compliant' ? 'compliant' : 'non-compliant';
}

function getCandelaInRange(minAngle, maxAngle) {
  const indices = [];
  adjustedVerticalAngles.forEach((angle, index) => {
    if (angle >= minAngle && angle <= maxAngle) {
      indices.push(index);
    }
  });
  const I_values = [];
  indices.forEach(i => {
    for (let h = 0; h < horizontalAngles.length; h++) {
      I_values.push(candelaValues[h][i]);
    }
  });
  return I_values;
}

function getLuminaireApplication() {
  return document.getElementById('luminaire-application').value;
}

function calculateLLI() {
  const totalLumens = luminaireData['Lumens per Lamp'] * luminaireData['Number of Lamps'];
  const luminaireFlux = totalLumens;
  let criteria = {};
  if (luminaireFlux <= 4000) {
    criteria = { '80-90': 720, '90': 300 };
  } else {
    criteria = { '80-90': (180 / 1000) * luminaireFlux, '90': (80 / 1000) * luminaireFlux };
  }
  const I_80_90 = getMaxCandelaInRange(80, 90);
  const I_90 = getMaxCandelaAtAngle(90);
  const complianceStatus80_90 = I_80_90 <= criteria['80-90'] ? 'Compliant' : 'Non-Compliant';
  const complianceStatus90 = I_90 <= criteria['90'] ? 'Compliant' : 'Non-Compliant';
  const overallLLIStatus = (complianceStatus80_90 === 'Compliant' && complianceStatus90 === 'Compliant') ? 'Compliant' : 'Non-Compliant';
  complianceResults.LLI = {
    '80-90': {
      allowed: Math.round(criteria['80-90']),
      observed: Math.round(I_80_90),
      status: complianceStatus80_90
    },
    '90': {
      allowed: Math.round(criteria['90']),
      observed: Math.round(I_90),
      status: complianceStatus90
    },
    overallStatus: overallLLIStatus
  };
  document.getElementById('lli-80-90-allowed').textContent = Math.round(criteria['80-90']);
  document.getElementById('lli-80-90-observed').textContent = Math.round(I_80_90);
  document.getElementById('lli-80-90-status').textContent = complianceStatus80_90;
  document.getElementById('lli-80-90-status').className = complianceStatus80_90 === 'Compliant' ? 'compliant' : 'non-compliant';
  document.getElementById('lli-90-allowed').textContent = Math.round(criteria['90']);
  document.getElementById('lli-90-observed').textContent = Math.round(I_90);
  document.getElementById('lli-90-status').textContent = complianceStatus90;
  document.getElementById('lli-90-status').className = complianceStatus90 === 'Compliant' ? 'compliant' : 'non-compliant';
  document.getElementById('lli-status').textContent = overallLLIStatus;
  document.getElementById('lli-status').className = overallLLIStatus === 'Compliant' ? 'compliant' : 'non-compliant';
}

function getMaxCandelaInRange(minAngle, maxAngle) {
  let maxCandela = 0;
  adjustedVerticalAngles.forEach((angle, index) => {
    if (angle >= minAngle && angle < maxAngle) {
      for (let h = 0; h < horizontalAngles.length; h++) {
        if (candelaValues[h][index] > maxCandela) {
          maxCandela = candelaValues[h][index];
        }
      }
    }
  });
  return maxCandela;
}

function getMaxCandelaAtAngle(targetAngle) {
  let maxCandela = 0;
  adjustedVerticalAngles.forEach((angle, index) => {
    if (Math.abs(angle - targetAngle) < 0.001) {
      for (let h = 0; h < horizontalAngles.length; h++) {
        if (candelaValues[h][index] > maxCandela) {
          maxCandela = candelaValues[h][index];
        }
      }
    }
  });
  return maxCandela;
}

function calculateUWLR() {
  const application = document.getElementById('luminaire-application').value;
  const lightSourceType = document.getElementById('light-source-type').value;
  let upwardLumens = 0;
  let totalLumens = 0;
  const deltaTheta = adjustedVerticalAngles[1] - adjustedVerticalAngles[0];
  for (let v = 0; v < adjustedVerticalAngles.length; v++) {
    const angle = adjustedVerticalAngles[v];
    const sinTheta = Math.sin(angle * (Math.PI / 180));
    const deltaOmega = 2 * Math.PI * sinTheta * (deltaTheta * (Math.PI / 180));
    for (let h = 0; h < horizontalAngles.length; h++) {
      const cd = candelaValues[h][v];
      const lumens = cd * deltaOmega;
      totalLumens += lumens;
      if (angle > 90) {
        upwardLumens += lumens;
      }
    }
  }
  const UWLR = totalLumens > 0 ? (upwardLumens / totalLumens) * 100 : 0;
  let maxUWLR;
  if (application === 'PR') {
    maxUWLR = lightSourceType === 'SSL' ? 1 : 4;
  } else if (application === 'PA') {
    maxUWLR = lightSourceType === 'SSL' ? 3 : 5;
  } else {
    maxUWLR = lightSourceType === 'SSL' ? 3 : 5;
  }
  const complianceStatus = UWLR <= maxUWLR ? 'Compliant' : 'Non-Compliant';
  complianceResults.UWLR = {
    value: Math.round(UWLR),
    max: maxUWLR,
    status: complianceStatus
  };
  document.getElementById('uwlr-value').textContent = Math.round(UWLR);
  document.getElementById('uwlr-max').textContent = maxUWLR;
  document.getElementById('uwlr-status').textContent = complianceStatus;
  document.getElementById('uwlr-status').className = complianceStatus === 'Compliant' ? 'compliant' : 'non-compliant';
}

function populateSpecTable() {
  const tableBody = document.getElementById('spec-table-body');
  tableBody.innerHTML = '';

  // Ensure at least one row exists.
  if (specRows.length === 0) {
    specRows.push({ symbol: '', quant: '', tilt: tiltAngle });
  }

  specRows.forEach((row) => {
    const tr = document.createElement('tr');

    // Column 1: Luminaire Make and Model using parsed data from [MANUFAC] and [LAMP]
    let cell = document.createElement('td');
    let manufac = keywords['MANUFAC'] || '';
    let lamp = keywords['LAMP'] || '';
    cell.textContent = (manufac || lamp) ? manufac + ' ' + lamp : 'No Data';
    tr.appendChild(cell);

    // Column 2: Symbol (user input)
    cell = document.createElement('td');
    const symbolInput = document.createElement('input');
    symbolInput.type = 'text';
    symbolInput.value = row.symbol || '';
    symbolInput.addEventListener('change', (e) => { row.symbol = e.target.value; });
    cell.appendChild(symbolInput);
    tr.appendChild(cell);

    // Column 3: Quant. (user input)
    cell = document.createElement('td');
    const quantInput = document.createElement('input');
    quantInput.type = 'number';
    quantInput.value = row.quant || '';
    quantInput.addEventListener('change', (e) => { row.quant = e.target.value; });
    cell.appendChild(quantInput);
    tr.appendChild(cell);

    // Column 4: Luminous flux (Lumens)
    cell = document.createElement('td');
    const totalLumens = (luminaireData['Lumens per Lamp'] || 0) * (luminaireData['Number of Lamps'] || 0);
    cell.textContent = totalLumens;
    tr.appendChild(cell);

    // Column 5: Mounting Height (M)
    cell = document.createElement('td');
    cell.textContent = complianceResults.DGIP ? complianceResults.DGIP.mountingHeight : '';
    tr.appendChild(cell);

    // Column 6: Tilt (Deg) (user input)
    cell = document.createElement('td');
    const tiltInput = document.createElement('input');
    tiltInput.type = 'number';
    tiltInput.value = row.tilt || tiltAngle;
    tiltInput.addEventListener('change', (e) => { row.tilt = e.target.value; });
    cell.appendChild(tiltInput);
    tr.appendChild(cell);

    // Column 7: Intensity I (cd) - average from candela distribution
    cell = document.createElement('td');
    const I_values = getCandelaInRange(65,85);
    const I_avg = I_values.length > 0 ? I_values.reduce((a, b)=>a+b, 0) / I_values.length : 0;
    cell.textContent = Math.round(I_avg);
    tr.appendChild(cell);

    // Column 8: Adjusted Angle of Elevation (degrees)
    cell = document.createElement('td');
    const adjustedAngle = adjustedVerticalAngles.length > 0 ? (adjustedVerticalAngles.reduce((a,b)=>a+b,0)/adjustedVerticalAngles.length) : '';
    cell.textContent = adjustedAngle ? Math.round(adjustedAngle) : '';
    tr.appendChild(cell);

    // Column 9: LR
    cell = document.createElement('td');
    cell.textContent = luminaireData['Length (LR)'];
    tr.appendChild(cell);

    // Column 10: LP
    cell = document.createElement('td');
    cell.textContent = luminaireData['Width (LP)'];
    tr.appendChild(cell);

    // Column 11: DGIP
    cell = document.createElement('td');
    cell.textContent = complianceResults.DGIP ? complianceResults.DGIP.value : '';
    cell.className = complianceResults.DGIP && complianceResults.DGIP.status === 'Compliant' ? 'compliant' : 'non-compliant';
    tr.appendChild(cell);

    // Column 12: DGIP max
    cell = document.createElement('td');
    cell.textContent = complianceResults.DGIP ? complianceResults.DGIP.max : '';
    tr.appendChild(cell);

    // Column 13: Any angle from 80° to less than 90° (observed)
    cell = document.createElement('td');
    cell.textContent = complianceResults.LLI ? complianceResults.LLI['80-90'].observed : '';
    cell.className = complianceResults.LLI && complianceResults.LLI['80-90'].status === 'Compliant' ? 'compliant' : 'non-compliant';
    tr.appendChild(cell);

    // Column 14: Min Req. for 80-90
    cell = document.createElement('td');
    cell.textContent = complianceResults.LLI ? complianceResults.LLI['80-90'].allowed : '';
    tr.appendChild(cell);

    // Column 15: 180cd/1000 lm
    cell = document.createElement('td');
    cell.textContent = Math.round((180 / 1000) * totalLumens);
    tr.appendChild(cell);

    // Column 16: At 90° (observed)
    cell = document.createElement('td');
    cell.textContent = complianceResults.LLI ? complianceResults.LLI['90'].observed : '';
    cell.className = complianceResults.LLI && complianceResults.LLI['90'].status === 'Compliant' ? 'compliant' : 'non-compliant';
    tr.appendChild(cell);

    // Column 17: Min Req. for 90
    cell = document.createElement('td');
    cell.textContent = complianceResults.LLI ? complianceResults.LLI['90'].allowed : '';
    tr.appendChild(cell);

    // Column 18: Actual (for 90°)
    cell = document.createElement('td');
    cell.textContent = complianceResults.LLI ? complianceResults.LLI['90'].allowed : '';
    tr.appendChild(cell);

    // Column 19: UWLR (observed)
    cell = document.createElement('td');
    cell.textContent = complianceResults.UWLR ? complianceResults.UWLR.value + '%' : '';
    cell.className = complianceResults.UWLR && complianceResults.UWLR.status === 'Compliant' ? 'compliant' : 'non-compliant';
    tr.appendChild(cell);

    tableBody.appendChild(tr);
  });
}
```

---

### How to Run the Application

1. Make sure you have Node.js installed.

2. In the project folder run:

   ```bash
   npm install
   ```

3. Create the “stored_files” directory in the project root if it does not exist.

4. Start the server:

   ```bash
   npm start
   ```

5. Open your browser and navigate to [http://localhost:3000](http://localhost:3000).

---

This solution uses a Node.js back end with Express to serve static files and provide API endpoints for saving and loading markdown files. The front end is split into separate HTML, CSS and JavaScript files. The “Save Changes” button gathers the current parsed data, generates a markdown document (with a JSON code block containing the data) and sends it to the back end. The “Stored Files” tab displays the saved markdown files and allows the user to recall one for editing.