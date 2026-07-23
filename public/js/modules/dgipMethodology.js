// dgipMethodology.js - Functionality for the DGIP Methodology tab
import { state } from './globals.js';

// Function to initialize the DGIP Methodology tab
export function initDGIPMethodology() {
  // Populate the tab content
  populateDGIPMethodologyTab();
  
  // Set up any event listeners if needed
  setupDarkModeImageSwapping();
}

// Function to populate the DGIP Methodology tab with content
function populateDGIPMethodologyTab() {
  const dgipMethodologyTab = document.getElementById('MethodDGIP');
  
  if (!dgipMethodologyTab) {
    console.error('DGIP Methodology tab element not found');
    return;
  }
  
  // Set the HTML content from the updated methodology
  dgipMethodologyTab.innerHTML = getTabContent();
  
  // Apply any additional styling or class adjustments if needed
  applyAdditionalStyling();
}

// Function to apply any additional styling or class adjustments
function applyAdditionalStyling() {
  // Ensure all tables have the proper styling
  const tables = document.querySelectorAll('#MethodDGIP table');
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
  const formulas = document.querySelectorAll('#MethodDGIP .formula');
  formulas.forEach(formula => {
    // Add text-align center if not already present
    if (!formula.style.textAlign) {
      formula.style.textAlign = 'center';
    }
  });
}

// Function to get the tab content HTML
function getTabContent() {
  return `
    <h1>Complete DGIP Guide: Calculation and Compliance with AS/NZS 1158.3.1:2020</h1>

    <p>
      This comprehensive guide explains the Discomfort Glare Index for Pedestrians (DGIP) as defined in 
      <strong>AS/NZS 1158.3.1:2020</strong>. It covers all aspects of DGIP calculation, evaluation, and compliance 
      assessment for LED luminaires in pedestrian lighting (Category P).
    </p>
    
    <div class="info-box">
      <p><strong>What is DGIP?</strong> The Discomfort Glare Index for Pedestrians is a metric used to quantify and 
      limit discomfort glare from LED (SSL) luminaires in pedestrian areas. It combines the luminaire's intensity 
      at critical viewing angles with its apparent (projected) luminous area.</p>
    </div>
    
    <h2>1. Basic DGIP Formula from the Standard</h2>
    
    <p>
      According to Section 3.7.1.3 of AS/NZS 1158.3.1:2020, the DGIP is defined as:
    </p>
    
    <div class="formula">
    DGIP = I / √(A<sub>L</sub>) = I × A<sub>L</sub><sup>-0.5</sup>
    </div>
    
    <p>Where:</p>
    <ul>
      <li><code>I</code> = Luminous intensity (in candelas) at a specific viewing angle</li>
      <li><code>A<sub>L</sub></code> = Projected luminous area (in m²) of the luminaire at that same angle</li>
    </ul>
    
    <p>
      This formula reflects that glare discomfort increases with higher intensity and decreases with larger apparent source size.
    </p>
    
    <h2>2. Luminous Area Calculation</h2>
    
    <p>
      Appendix E of the standard defines the luminous area of an LED luminaire as "that area that encompasses 
      the LED array and optics devices." The projected area is calculated as:
    </p>
    
    <div class="formula">
    A<sub>L</sub> = L<sub>R</sub> × L<sub>P</sub> × cos(γ)
    </div>
    
    <p>Where:</p>
    <ul>
      <li><code>L<sub>R</sub></code> = Luminous dimension perpendicular to the road (meters)</li>
      <li><code>L<sub>P</sub></code> = Luminous dimension parallel to the road (meters)</li>
      <li><code>γ</code> = Vertical angle from the luminaire's downward vertical</li>
    </ul>
    
    <div class="info-box">
      <p><strong>Important Notes from the Standard:</strong></p>
      <ul>
        <li>The dimensions should include the LED chips and any optical controlling components (lenses, reflectors, etc.)</li>
        <li>Values of L<sub>R</sub> and L<sub>P</sub> shall be provided by an accredited test laboratory</li>
        <li>L<sub>R</sub> and L<sub>P</sub> shall be rounded up to the nearest 0.005 m</li>
      </ul>
    </div>
    
    <p>
      The cosine factor accounts for the foreshortening effect - as viewing angle increases, 
      the apparent area of the luminaire decreases.
    </p>
    
    <div class="example-box">
      <p><strong>Standard Example (Appendix E):</strong> For a luminaire with dimensions L<sub>R</sub> = 0.1 m and L<sub>P</sub> = 0.15 m, viewed at angle γ = 75°:</p>
      <p>A<sub>L</sub> = 0.1 × 0.15 × cos(75°) = 0.015 × 0.2588 = 0.0039 m²</p>
      <p>With intensity I = 450 cd at γ = 75°:</p>
      <p>DGIP = 450 / √(0.0039) = 450 / 0.0624 = 7222</p>
    </div>
    
    <h2>3. Special Cases for Complex Luminaire Geometries</h2>
    
    <p>
      The standard provides guidance for luminaires with multiple LED clusters in Appendix E. 
      For cases where LED modules are separated by significant gaps:
    </p>
    
    <ul>
      <li>If the separation between modules is small (A &lt; 0.5 × LP2 and B &lt; 0.5 × LR2), then the total area is simply the outer dimensions</li>
      <li>If the separation is large (B &gt; 0.5 × LR2 or A &gt; 0.5 × LP1), then the luminous area becomes the sum of the individual module areas</li>
    </ul>
    
    <div class="image-container">
      <div class="image-caption">Note: Refer to Figures E1, E2, and E3 in Appendix E of the standard for illustrations of different luminaire configurations.</div>
    </div>
    
    <h2>4. Critical Evaluation Range</h2>
    
    <p>
      According to Section 3.7.1.3 of the standard, the DGIP must be evaluated across specific angles:
    </p>
    
    <div class="info-box">
      <p>The intensity I is the luminous intensity, in candelas (cd), for a luminaire in the position as photometered in any azimuth direction between and including angles of elevation of 65°-85° from the downward vertical, using angles required by AS/NZS 1158.2.</p>
    </div>
    
    <p>
      This means that the DGIP must be calculated at:
    </p>
    <ul>
      <li>Vertical angles from 65° to 85° (from the downward vertical)</li>
      <li>All available horizontal (azimuth) angles in the photometric data</li>
    </ul>
    
    <h2>5. Accounting for Luminaire Tilt</h2>
    
    <p>
      The tool does not use the older one-dimensional shortcut <code>γ - θ<sub>tilt</sub></code> for tilted intensity lookup.
      It re-aims the candela distribution using the CIE tilt transform, then samples the tilted grid at the observer-fixed
      azimuth and elevation being evaluated.
    </p>
    
    <div class="formula">
    I<sub>tilted</sub>(φ, γ) = reaimCandela(I<sub>source</sub>, θ<sub>tilt</sub>, φ<sub>0</sub> = 0°) sampled at (φ, γ)
    </div>
    
    <p>
      Where:
    </p>
    <ul>
      <li><code>φ</code> = horizontal azimuth angle being evaluated</li>
      <li><code>γ</code> = vertical angle from the downward vertical, evaluated from 65° to 85°</li>
      <li><code>θ<sub>tilt</sub></code> = installed upward tilt angle of the luminaire</li>
      <li><code>φ<sub>0</sub></code> = tilt direction, currently C0 in this tool</li>
    </ul>
    
    <div class="caution-box">
      <p><strong>Important:</strong> Intensity is re-aimed with the CIE transform, while projected luminous area is calculated from the physical installed tilt and observer direction.</p>
    </div>
    
    <p>
      The projected luminous area used by the calculation is:
    </p>
    <div class="formula">
    A<sub>L</sub> = L<sub>R</sub> × L<sub>P</sub> × |sin(θ) × sin(γ) × cos(φ - φ<sub>0</sub>) + cos(θ) × cos(γ)|
    </div>
    
    <p>
      This keeps the projected area tied to the physical viewing geometry. It avoids treating a rear-facing or near-edge
      observer direction as though it were simply a lower vertical angle in the photometric file.
    </p>
    
    <p>
      The implemented DGIP value for each candidate direction is:
    </p>
    <div class="formula">
    DGIP(φ, γ) = I<sub>tilted</sub>(φ, γ) / √(A<sub>L</sub>(φ, γ, θ))
    </div>
    
    <div class="example-box">
      <p><strong>Example with Tilt:</strong> If evaluating at γ = 75° for a luminaire tilted upward by 10°:</p>
      <ol>
        <li>Re-aim the source candela grid by 10° using the CIE tilt transform.</li>
        <li>Sample the re-aimed grid at the observer direction (φ, 75°).</li>
        <li>Calculate A<sub>L</sub> from L<sub>R</sub>, L<sub>P</sub>, θ = 10°, γ = 75°, and the evaluated azimuth φ.</li>
        <li>Compute DGIP using I<sub>tilted</sub>(φ, 75°) / √(A<sub>L</sub>).</li>
      </ol>
    </div>
    
    <h2>6. Maximum DGIP Determination</h2>
    
    <p>
      According to the standard, the maximum DGIP (DGIP<sub>max</sub>) must be determined from all calculated values:
    </p>
    
    <div class="info-box">
      <p>"The maximum DGIP (DGIP<sub>max</sub>) is found from the set of calculated DGIP values for all required angles of azimuth and elevation."</p>
    </div>
    
    <p>
      This can be expressed mathematically as:
    </p>
    
    <div class="formula">
    DGIP<sub>max</sub> = max<sub>γ=65°,66°,...,85°</sub> max<sub>φ</sub> [ I<sub>tilted</sub>(φ, γ) / √(A<sub>L</sub>(φ, γ, θ)) ]
    </div>
    
    <p>
      In practical terms, this means:
    </p>
    <ol>
      <li>Calculate DGIP for each combination of vertical angle γ (from 65° to 85°) and evaluated horizontal angle φ</li>
      <li>Identify the maximum value among all these calculations</li>
      <li>This maximum value is DGIP<sub>max</sub></li>
    </ol>
    
    <div class="info-box">
      <p><strong>Implemented validation:</strong> For non-zero tilt, the tool limits the maximum DGIP assessment to the forward hemisphere around C0 and applies validation gates for signal floor, projected-area floor, rear-hemisphere exclusion, and intensity uplift over the baseline photometered position. The absolute maximum is still reported separately for diagnostics.</p>
    </div>
    
    <div class="caution-box">
      <p><strong>Note from the Standard:</strong> "It is possible that DGIP<sub>max</sub> may not coincide with the direction of I<sub>max</sub> within the required range of angles."</p>
    </div>
    
    <h2>7. Step-by-Step Calculation Procedure</h2>
    
    <div class="steps">
      <ol>
        <li><strong>Determine Luminaire Dimensions:</strong> 
          Obtain the L<sub>R</sub> and L<sub>P</sub> values from an accredited test laboratory.
        </li>
        <li><strong>Set Up Evaluation Range:</strong> 
          Prepare to evaluate each vertical angle γ from 65° to 85° (21 angles if using 1° increments).
        </li>
        <li><strong>Apply CIE Re-Aim:</strong> 
          Build a tilted candela grid from the source photometry using the CIE tilt transform and the installed tilt angle.
        </li>
        <li><strong>Look Up Intensity Values:</strong> 
          Sample I<sub>tilted</sub>(φ, γ) from the re-aimed grid for each evaluated observer direction.
        </li>
        <li><strong>Calculate Projected Area:</strong> 
          Compute A<sub>L</sub>(φ, γ, θ) from the physical installed tilt and observer direction.
        </li>
        <li><strong>Calculate DGIP for Every Angle Combination:</strong> 
          For each combination of γ and φ, calculate DGIP(φ, γ) = I<sub>tilted</sub>(φ, γ) / √(A<sub>L</sub>(φ, γ, θ)).
        </li>
        <li><strong>Determine Maximum Value:</strong> 
          Find the maximum valid DGIP value after the validation gates. Retain the absolute maximum separately for diagnostics.
        </li>
        <li><strong>Assess Compliance:</strong>
          Compare DGIP<sub>max</sub> with the allowable limit in Table 3.9 of the standard.
        </li>
      </ol>
    </div>
    
    <div class="section-divider">* * *</div>
    
    <h2>8. Evaluating Against AS/NZS 1158.3.1:2020 Requirements</h2>
    
    <p>
      The final step is to assess compliance against the requirements specified in the standard. According to 
      Section 3.7.1.3 and Table 3.9, the maximum DGIP values for SSL luminaires must be below specific thresholds:
    </p>
    
    <div class="table-container">
      <table>
        <tr>
          <th>Recommended luminaire application</th>
          <th>DGIP<sub>max</sub> mounting height &lt;6 m</th>
          <th>DGIP<sub>max</sub> mounting height ≥6 m</th>
          <th>Discomfort glare class</th>
        </tr>
        <tr>
          <td>Subcategory PA</td>
          <td>42,000</td>
          <td>50,000</td>
          <td>DG 1</td>
        </tr>
        <tr>
          <td>LATMs, roundabouts, car parks</td>
          <td>42,000</td>
          <td>50,000</td>
          <td>DG 1</td>
        </tr>
        <tr>
          <td>Subcategories PR and PP</td>
          <td>35,000</td>
          <td>40,000</td>
          <td>DG 2</td>
        </tr>
      </table>
    </div>
    
    <div class="caution-box">
      <p><strong>Important Requirement:</strong> According to Section 3.7.1.1 of the standard, luminaires must meet <em>both</em> the DGIP criteria <em>and</em> the luminous intensity limitations in Table 3.8. These are separate requirements that both need to be satisfied.</p>
    </div>
    
    <h3>Compliance Assessment Process</h3>
    
    <ol>
      <li><strong>Determine the Application Category:</strong>
        <ul>
          <li>Identify whether the luminaire will be used for Subcategory PA, LATMs/roundabouts/car parks, or Subcategories PR/PP</li>
          <li>Note the mounting height that will be used (&lt;6 m or ≥6 m)</li>
        </ul>
      </li>
      <li><strong>Look Up Applicable Limit:</strong>
        <ul>
          <li>Based on the application and mounting height, determine the applicable DGIP<sub>max</sub> limit from Table 3.9</li>
        </ul>
      </li>
      <li><strong>Compare Calculated DGIP<sub>max</sub> to Limit:</strong>
        <ul>
          <li>If the calculated DGIP<sub>max</sub> is less than or equal to the limit, the luminaire complies with this requirement</li>
          <li>If it exceeds the limit, the luminaire does not comply</li>
        </ul>
      </li>
      <li><strong>Check Luminous Intensity Requirement:</strong>
        <ul>
          <li>As a separate requirement, also verify that the luminaire's maximum intensity at high angles complies with Table 3.8 of the standard</li>
        </ul>
      </li>
    </ol>
    
    <h3>Interpretation of Compliance Results</h3>
    
    <p>
      When interpreting compliance results, consider:
    </p>
    
    <ul>
      <li><strong>If the luminaire complies:</strong> Document the calculated DGIP<sub>max</sub> value, the applicable limit, and the conditions under which compliance was assessed (mounting height, tilt, etc.)</li>
      <li><strong>If the luminaire doesn't comply:</strong> Consider modifications such as:
        <ul>
          <li>Increasing the luminous area (if possible)</li>
          <li>Reducing intensity at critical angles through optical adjustments</li>
          <li>Adjusting the tilt angle to shift peak intensities away from critical viewing angles</li>
        </ul>
      </li>
    </ul>
    
    <div class="info-box">
      <p><strong>Documentation Requirement:</strong> Per Section 3.7.1.3, "An example of a typical calculation and the method to determine the luminous area is provided in Appendix E." This suggests that detailed calculations should be documented as part of the compliance assessment.</p>
    </div>
    
    <div class="section-divider">* * *</div>
    
    <h2>9. Practical Considerations and Best Practices</h2>
    
    <p>
      Based on the standard and practical experience, consider the following when performing DGIP evaluations:
    </p>
    
    <h3>Working with Photometric Data</h3>
    <ul>
      <li><strong>Data Resolution:</strong> Typical photometric data provides intensity values at increments (e.g., 2.5° or 5° vertically, 22.5° or 45° horizontally). For angles between measured points, use interpolation.</li>
      <li><strong>Data Range Limitations:</strong> If the effective angle γ<sub>eff</sub> falls outside the available photometric data range (e.g., &lt;0° or &gt;90°), the standard approach is to treat intensity as zero or negligible.</li>
      <li><strong>Maximum Values:</strong> When searching for the maximum DGIP, be thorough in checking all combinations of angles, as the peak may occur at unexpected combinations.</li>
    </ul>
    
    <h3>Handling Complex Luminaires</h3>
    <p>
      For luminaires with multiple LED modules or complex geometries, refer to Figures E1, E2, and E3 in Appendix E of the standard:
    </p>
    <ul>
      <li>Determine whether to use the entire outer envelope or the sum of individual module areas based on the spacing between modules</li>
      <li>For closely spaced modules (gaps less than half the dimension), use the overall dimensions</li>
      <li>For widely spaced modules, calculate the sum of individual areas</li>
    </ul>
    
    <h3>Documentation Best Practices</h3>
    <p>
      When documenting DGIP assessments:
    </p>
    <ul>
      <li>Include the source of L<sub>R</sub> and L<sub>P</sub> dimensions (accredited test laboratory)</li>
      <li>Document the photometric data source and file identifiers</li>
      <li>Note any interpolation methods used</li>
      <li>Specify the tilt angle considered in the calculations</li>
      <li>Include examples of calculations at key angles</li>
      <li>Provide the final DGIP<sub>max</sub> value and location (γ, φ angles where it occurs)</li>
    </ul>
    
    <h2>10. Conclusion</h2>
    
    <p>
      Proper DGIP assessment is essential for ensuring that LED luminaires used in pedestrian areas provide 
      adequate lighting without causing excessive glare discomfort. The comprehensive approach described in 
      this guide follows the requirements of AS/NZS 1158.3.1:2020 and includes considerations for:
    </p>
    
    <ul>
      <li>Basic DGIP formula and projected area calculation</li>
      <li>Evaluation across the full range of critical angles (65°-85°)</li>
      <li>Adjustments for luminaire tilt</li>
      <li>Determination of the maximum DGIP value</li>
      <li>Compliance assessment against standard requirements</li>
    </ul>
    
    <p>
      By following this systematic approach, lighting professionals can ensure that their DGIP assessments 
      are thorough, accurate, and fully compliant with the AS/NZS 1158.3.1:2020 standard.
    </p>
  `;
}

// Function to set up event listeners for dark mode image swapping
function setupDarkModeImageSwapping() {
  // Add CSS for image swapping if needed
  addImageSwappingStyles();
}

// Function to add CSS for image swapping
function addImageSwappingStyles() {
  // Create a style element
  const styleElement = document.createElement('style');
  
  // Set the CSS content
  styleElement.textContent = `
    /* Light mode image display */
    .light-mode-image {
      display: block;
      margin: 0 auto; /* Center the image horizontally */
      max-width: 100%;
    }
    
    .dark-mode-image {
      display: none;
      margin: 0 auto; /* Center the image horizontally */
      max-width: 100%;
    }
    
    /* Dark mode image display */
    body.dark-mode .light-mode-image {
      display: none;
    }
    
    body.dark-mode .dark-mode-image {
      display: block;
    }
    
    /* Center image container content */
    #MethodDGIP .image-container {
      text-align: center; /* Center the image and caption */
    }
    
    #MethodDGIP .image-container h3 {
      text-align: center; /* Center the figure title */
    }
    
    #MethodDGIP .image-caption {
      text-align: center; /* Center the caption */
    }
  `;
  
  // Append the style element to the head
  document.head.appendChild(styleElement);
}
