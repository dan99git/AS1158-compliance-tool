// lliMethodology.js - Functionality for the LLI Methodology tab
import { state } from './globals.js';

// Function to initialize the LLI Methodology tab
export function initLLIMethodology() {
  // Populate the tab content
  populateLLIMethodologyTab();
  
  // Set up any event listeners if needed
  setupEventListeners();
}

// Function to populate the LLI Methodology tab with content
function populateLLIMethodologyTab() {
  const lliMethodologyTab = document.getElementById('MethodLLI');
  
  if (!lliMethodologyTab) {
    console.error('LLI Methodology tab element not found');
    return;
  }
  
  // Set the HTML content
  lliMethodologyTab.innerHTML = getTabContent();
  
  // Apply any additional styling or class adjustments if needed
  applyAdditionalStyling();
}

// Function to apply any additional styling or class adjustments
function applyAdditionalStyling() {
  // Ensure all tables have the proper styling
  const tables = document.querySelectorAll('#MethodLLI table');
  tables.forEach(table => {
    if (!table.closest('.table-container')) {
      // If table is not already in a table-container, wrap it
      const wrapper = document.createElement('div');
      wrapper.className = 'table-container';
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    }
  });
  
  // Ensure all formulas have proper styling
  const formulas = document.querySelectorAll('#MethodLLI .formula');
  formulas.forEach(formula => {
    // Add text-align center if not already present
    if (!formula.style.textAlign) {
      formula.style.textAlign = 'center';
    }
  });
}

// Function to set up any event listeners
function setupEventListeners() {
  // Add any event listeners specific to the LLI tab if needed
}

// Function to get the tab content HTML
function getTabContent() {
  return `
    <h1>Luminous Intensity Limitation</h1>
    <p class="paragraph">
      This guide explains the luminous intensity requirements as specified in AS/NZS 1158.3.1:2020.
      It provides details on intensity limits for luminaires used in Category P applications (e.g., car parks, pedestrian areas).
      These limits are crucial for managing glare and ensuring safe, comfortable lighting.
    </p>

    <h2>Purpose and Design Intent</h2>
    <div class="info-box">
      <p>
        The standard, AS/NZS 1158.3.1:2020, aims to control glare in pedestrian areas by limiting the maximum luminous intensity of luminaires. The key purposes and design intents are:
      </p>
      <ul>
        <li><strong>Glare Reduction:</strong> To minimise discomfort and disability glare, which can impair visibility.</li>
        <li><strong>Pedestrian Comfort and Safety:</strong> To create a comfortable visual environment for pedestrians, improving safety.</li>
        <li><strong>Controlled Light Distribution:</strong> To promote the use of luminaires with controlled light, such as asymmetric fittings. These fittings direct light efficiently and reduce spill light.</li>
        <li><strong>Preventing Inappropriate Solutions:</strong> To discourage the use of high-glare luminaires like floodlights in Category P areas.</li>
      </ul>
    </div>

    <h2>How Luminous Intensity Limitation Works</h2>
    <div class="info-box">
      <p>
        AS/NZS 1158.3.1:2020 sets specific boundaries for the amount of light emitted by a luminaire at certain angles, particularly those close to the horizontal. This is achieved through:
      </p>
      <ul>
        <li><strong>Angular Limitation:</strong> The standard specifies maximum luminous intensity values at vertical angles, typically between 80° and 90°.</li>
        <li><strong>Measurement:</strong> Luminous intensity is measured using a goniophotometer to ensure compliance.</li>
        <li><strong>Compliance:</strong> Measured values must not exceed the limits in AS/NZS 1158.3.1:2020.</li>
        <li><strong>Luminaire Design:</strong> Manufacturers use specific optics, like asymmetric reflectors and lenses, to control light distribution and comply with the standard.</li>
      </ul>
    </div>

    <h2>Intensity Limits from AS/NZS 1158.3.1:2020</h2>
    <p class="paragraph">
      The following limits are taken directly from Table 3.8 of AS/NZS 1158.3.1:2020:
    </p>

    <div class="intensity-limits-box">
      <h4>Luminaires with Luminous Flux ≤ 4000 lm:</h4>
      <ul>
        <li>Between 80° and &lt;90°: Maximum 720 cd absolute</li>
        <li>At 90°: Maximum 300 cd absolute</li>
      </ul>

      <h4>Luminaires with Luminous Flux &gt; 4000 lm:</h4>
      <ul>
        <li>Between 80° and &lt;90°: Maximum 180 cd per 1000 lm</li>
        <li>At 90°: Maximum 80 cd per 1000 lm</li>
      </ul>
    </div>

    <h2>Example Calculation</h2>
    <div class="calculation-example">
      <h4>For a luminaire with a total luminous flux (Φ) of 5000 lm:</h4>
      <ul>
        <li>
          For 80°-90° range: Limit = 180 cd/1000 lm × 5000 lm = 900 cd
        </li>
        <li>
          At 90°: Limit = 80 cd/1000 lm × 5000 lm = 400 cd
        </li>
      </ul>
    </div>

    <h2>Tilt Considerations</h2>
    <div class="tilt-note">
      <h4>Adjusting for Luminaire Tilt</h4>
      <p>
        When a luminaire is tilted, the angle of measurement changes. AS/NZS 1158.3.1:2020 requires that the tilt angle be accounted for when determining compliance.
        For example, for a luminaire with a 10° upward tilt:
      </p>
      <ul>
        <li>The intensity at what was originally 80° is measured at 70°.</li>
        <li>The intensity at what was originally 90° is measured at 80°.</li>
      </ul>
      <p>
        This adjustment is crucial because tilting a luminaire changes the direction of its light output relative to observers. The standard requires that compliance be assessed based on the actual angles at which light is emitted in the installed position.
      </p>
    </div>

    <h2>Table 3.8 from AS/NZS 1158.3.1:2020</h2>
    <p class="paragraph">
      The following table is reproduced from AS/NZS 1158.3.1:2020:
    </p>
    <div class="table-container">
      <table class="custom-table">
        <thead>
          <tr>
            <th>Vertical Angles</th>
            <th>Luminaire luminous flux ≤ 4000 lm</th>
            <th>Luminaire luminous flux > 4000 lm</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Angle from 80° to less than 90°</td>
            <td>720 cd absolute</td>
            <td>180 cd/1000 lm</td>
          </tr>
          <tr>
            <td>90°</td>
            <td>300 cd absolute</td>
            <td>80 cd/1000 lm</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}