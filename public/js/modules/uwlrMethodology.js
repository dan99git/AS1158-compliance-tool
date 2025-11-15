// uwlrMethodology.js - Functionality for the UWLR Methodology tab
import { state } from './globals.js';

// Function to initialize the UWLR Methodology tab
export function initUWLRMethodology() {
  // Populate the tab content
  populateUWLRMethodologyTab();
  
  // Set up any event listeners if needed
  setupEventListeners();
}

// Function to populate the UWLR Methodology tab with content
function populateUWLRMethodologyTab() {
  const uwlrMethodologyTab = document.getElementById('MethodUWLR');
  
  if (!uwlrMethodologyTab) {
    console.error('UWLR Methodology tab element not found');
    return;
  }
  
  // Set the HTML content
  uwlrMethodologyTab.innerHTML = getTabContent();
  
  // Apply any additional styling or class adjustments if needed
  applyAdditionalStyling();
}

// Function to apply any additional styling or class adjustments
function applyAdditionalStyling() {
  // Ensure all tables have the proper styling
  const tables = document.querySelectorAll('#MethodUWLR table');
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
  const formulas = document.querySelectorAll('#MethodUWLR .formula');
  formulas.forEach(formula => {
    // Add text-align center if not already present
    if (!formula.style.textAlign) {
      formula.style.textAlign = 'center';
    }
  });
}

// Function to set up any event listeners
function setupEventListeners() {
  // Add any event listeners specific to the UWLR tab if needed
}

// Function to get the tab content HTML
function getTabContent() {
  return `
    <h1>Upward Waste Light Ratio (UWLR)</h1>
    <p class="paragraph">
      This guide explains the Upward Waste Light Ratio (UWLR) requirements as specified in AS/NZS 1158.3.1:2020.
      UWLR is a critical parameter for controlling light pollution and sky glow in outdoor lighting installations.
      It measures the proportion of light emitted above the horizontal plane.
    </p>

    <h2>Purpose and Environmental Impact</h2>
    <div class="info-box">
      <p>
        Controlling upward waste light is essential for several reasons:
      </p>
      <ul>
        <li><strong>Reducing Light Pollution:</strong> Minimizes sky glow that obscures views of the night sky</li>
        <li><strong>Energy Efficiency:</strong> Reduces wasted energy by directing light where it's needed</li>
        <li><strong>Environmental Protection:</strong> Lessens impact on nocturnal wildlife and ecosystems</li>
        <li><strong>Astronomical Considerations:</strong> Preserves dark sky conditions for astronomical observations</li>
      </ul>
    </div>

    <h2>How UWLR is Defined</h2>
    <div class="info-box">
      <p>
        AS/NZS 1158.3.1:2020 defines UWLR as the ratio of upward light output to total light output from a luminaire:
      </p>
      <ul>
        <li><strong>Upward Light:</strong> Light emitted at or above the horizontal plane (90° and above)</li>
        <li><strong>Total Light:</strong> The complete luminous flux output of the luminaire</li>
        <li><strong>Measurement:</strong> Determined from photometric data using a goniophotometer</li>
        <li><strong>Expression:</strong> Typically expressed as a percentage</li>
      </ul>
    </div>

    <h2>UWLR Formula</h2>
    <div class="formula-box">
      <h4>Basic Formula</h4>
      <p style="text-align: center; font-weight: bold;">
        UWLR = (Φ<sub>up</sub> / Φ<sub>total</sub>) × 100%
      </p>
      <p>Where:</p>
      <ul>
        <li><strong>Φ<sub>up</sub></strong> is the upward-emitted luminous flux (lm)</li>
        <li><strong>Φ<sub>total</sub></strong> is the total luminous flux of the luminaire (lm)</li>
      </ul>
    </div>

    <h2>Regulatory Limits in AS/NZS 1158.3.1:2020</h2>
    <div class="limits-box">
      <h4>Maximum Allowable UWLR Values</h4>
      <p>The standard specifies different UWLR limits based on the application and light source type:</p>
      
      <div class="table-container">
        <table class="custom-table">
          <thead>
            <tr>
              <th>Application</th>
              <th>SSL Luminaires</th>
              <th>Non-SSL Luminaires</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Local roads (subcategories PR, PP, PC)</td>
              <td>≤ 1%</td>
              <td>≤ 3%</td>
            </tr>
            <tr>
              <td>Public spaces (subcategories PA, PE)</td>
              <td>≤ 3%</td>
              <td>≤ 5%</td>
            </tr>
            <tr>
              <td>LATMs, roundabouts, car parks</td>
              <td>≤ 3%</td>
              <td>≤ 5%</td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <p><strong>Note:</strong> SSL (Solid State Lighting) refers to LED luminaires, while Non-SSL includes traditional light sources like high-pressure sodium, metal halide, etc.</p>
    </div>

    <h2>Tilt Considerations</h2>
    <div class="tilt-note">
      <h4>Impact of Luminaire Tilt on UWLR</h4>
      <p>
        When a luminaire is tilted upward, the UWLR increases significantly. This is because:
      </p>
      <ul>
        <li>Light that was previously directed downward may now be emitted above the horizontal</li>
        <li>The horizontal plane (90°) shifts relative to the luminaire's orientation</li>
        <li>Even small tilt angles can dramatically increase UWLR values</li>
      </ul>
      <p>
        For example, a luminaire with 0% UWLR when mounted horizontally might have a significantly higher UWLR when tilted upward by just 5-10°. The standard requires that UWLR be assessed in the installed position, accounting for any tilt.
      </p>
    </div>

    <h2>Example Calculation</h2>
    <div class="calculation-example">
      <h4>For a luminaire with the following characteristics:</h4>
      <ul>
        <li>Total luminous flux = 10,000 lm</li>
        <li>Upward flux (above 90°) = 200 lm</li>
      </ul>
      <p style="text-align: center; font-weight: bold;">
        UWLR = (200 / 10,000) × 100% = 2%
      </p>
      <p>
        <strong>Compliance assessment:</strong> For an SSL luminaire on a local road (limit 1%), this would indicate non-compliance. However, for an SSL luminaire in a public space (limit 3%), this would be compliant.
      </p>
    </div>

    <h2>Factors Affecting UWLR</h2>
    <div class="info-box">
      <h4>Key Design Elements That Impact UWLR</h4>
      <ul>
        <li><strong>Optical Design:</strong> Well-designed optics can control light distribution and minimize upward light</li>
        <li><strong>Mounting Position:</strong> Proper installation without upward tilt helps maintain low UWLR</li>
        <li><strong>Shielding:</strong> External shields or internal baffles can block upward light</li>
        <li><strong>Reflector Design:</strong> Precision-designed reflectors direct light downward where needed</li>
        <li><strong>Housing Design:</strong> The luminaire housing can be designed to block upward light</li>
      </ul>
    </div>

    <h2>Practical Considerations</h2>
    <div class="info-box">
      <p>
        When evaluating UWLR for compliance:
      </p>
      <ul>
        <li>Always use certified photometric data from an accredited laboratory</li>
        <li>Account for any tilt in the installed position</li>
        <li>Consider the specific application and corresponding UWLR limit</li>
        <li>Remember that UWLR is just one of several compliance requirements</li>
        <li>Document both the calculated UWLR value and the applicable limit</li>
      </ul>
    </div>
  `;
}