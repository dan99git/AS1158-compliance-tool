# DGIP Luminous Area Tab Implementation Plan

## Overview

This document outlines the plan for implementing the DGIP (Luminous Area) tab content by replicating the content from `docs/reference/lr_lp_explanatory_guide.html`.

## Requirements

1. Replicate all content from `docs/reference/lr_lp_explanatory_guide.html` onto the currently empty "DGIP (Luminous Area)" tab (with ID "MethodLuminousArea").
2. Use the existing images in the public/images directory (both light and dark versions).
3. Implement image swapping for dark/light mode.
4. Ensure the content is properly styled and formatted to match the application's design.

## Implementation Steps

### 1. Create a New JavaScript Module

Create a new JavaScript module specifically for the DGIP Luminous Area tab functionality:

```javascript
// luminousArea.js - Functionality for the DGIP Luminous Area tab
import { state } from './globals.js';

// Function to initialize the DGIP Luminous Area tab
export function initLuminousArea() {
  // Populate the tab content
  populateLuminousAreaTab();
  
  // Set up event listeners for dark mode toggle
  setupDarkModeImageSwapping();
}

// Function to populate the DGIP Luminous Area tab with content
function populateLuminousAreaTab() {
  const luminousAreaTab = document.getElementById('MethodLuminousArea');
  
  if (!luminousAreaTab) {
    console.error('DGIP Luminous Area tab element not found');
    return;
  }
  
  // Set the HTML content
  luminousAreaTab.innerHTML = `
    <h1>Understanding Luminous Dimensions L<sub>R</sub> and L<sub>P</sub> for DGIP</h1>
    
    <p>
      This guide explains how to identify and understand the luminous dimensions L<sub>R</sub> and L<sub>P</sub>, which are crucial for calculating the Discomfort Glare Index for Pedestrians (DGIP) as per AS/NZS 1158.3.1:2020.
    </p>
    
    <div class="info-box">
      <p><strong>Why are L<sub>R</sub> and L<sub>P</sub> Important?</strong>  L<sub>R</sub> (Luminous dimension perpendicular to the road) and L<sub>P</sub> (Luminous dimension parallel to the road) are used to calculate the projected luminous area (A<sub>L</sub>) of a luminaire, a key component in the DGIP formula. Accurate identification of L<sub>R</sub> and L<sub>P</sub> is essential for correct DGIP assessment.</p>
    </div>
    
    <h2>1. Identifying L<sub>R</sub> and L<sub>P</sub> Dimensions</h2>
    
    <p>
      According to Appendix E of AS/NZS 1158.3.1:2020, the luminous area of an LED luminaire is defined as "that area that encompasses the LED array and optics devices".  L<sub>R</sub> and L<sub>P</sub> represent the dimensions of this luminous area.
    </p>
    <p>
      The standard specifies that:
    </p>
    <ul>
      <li>The dimensions shall include the LED chips and any optical controlling components, e.g. lenses, reflectors, etc.</li>
      <li>Values of L<sub>R</sub> and L<sub>P</sub> shall be provided by an accredited test laboratory.</li>
      <li>L<sub>R</sub> and L<sub>P</sub> shall be rounded up to the nearest 0.005 m.</li>
    </ul>
    
    <div class="image-container">
      <h3>Figure 1: Luminaire with Lens Optics - Identifying L<sub>R</sub> and L<sub>P</sub></h3>
      <img src="images/DGI 1 - light.png" alt="Luminaire with Lens Optics - Identifying LR and LP" class="light-mode-image">
      <img src="images/DGI 1 - dark.png" alt="Luminaire with Lens Optics - Identifying LR and LP" class="dark-mode-image">
    </div>
    
    <p>
      <strong>L<sub>R</sub> (Luminous dimension perpendicular to the road):</strong> This dimension is measured perpendicular to the direction of the road. It represents the width of the luminous area as viewed by a pedestrian approaching or moving away from the luminaire along the road.
    </p>
    
    <p>
      <strong>L<sub>P</sub> (Luminous dimension parallel to the road):</strong> This dimension is measured parallel to the direction of the road. It represents the length of the luminous area as viewed by a pedestrian moving along the road, parallel to the luminaire's orientation.
    </p>
    
    <div class="info-box">
        <p><strong>Key Considerations:</strong></p>
        <ul>
            <li><strong>Include Optics:</strong> Dimensions L<sub>R</sub> and L<sub>P</sub> must include the LED chips themselves and any associated optical components like lenses or reflectors that control the light distribution.</li>
            <li><strong>Laboratory Measurement:</strong> The standard mandates that values for L<sub>R</sub> and L<sub>P</sub> must be provided by an accredited testing laboratory to ensure accuracy and consistency.</li>
            <li><strong>Rounding:</strong> When reported, L<sub>R</sub> and L<sub>P</sub> values must be rounded up to the nearest 0.005 meters as per standard requirements.</li>
        </ul>
    </div>
    
    <h2>2. L<sub>R</sub> and L<sub>P</sub> for Different Luminaire Optics</h2>
    
    <p>
      The identification of L<sub>R</sub> and L<sub>P</sub> can vary slightly based on the type of optics used in the luminaire. Here are a couple of common examples:
    </p>
    
    <h3>2.1. Luminaire with Reflector Optics</h3>
    
    <div class="image-container">
      <h3>Figure 2: Luminaire with Reflector Optics - Identifying L<sub>R</sub> and L<sub>P</sub></h3>
      <img src="images/DGI 2 - light.png" alt="Luminaire with Reflector Optics - Identifying LR and LP" class="light-mode-image">
      <img src="images/DGI 2 - dark.png" alt="Luminaire with Reflector Optics - Identifying LR and LP" class="dark-mode-image">
      <div class="image-caption">Example of L<sub>R</sub> and L<sub>P</sub> for a luminaire with reflector optics.</div>
    </div>
    
    <p>
      In luminaires using reflectors, L<sub>R</sub> and L<sub>P</sub> are determined by the dimensions encompassing the reflector and the LED array. Similar to lens optics, these dimensions capture the overall luminous output area.
    </p>
    <p>
      The standard defines:
    </p>
    <ul>
      <li><strong>L<sub>R</sub></strong> = length at right angle to road</li>
      <li><strong>L<sub>P</sub></strong> = length parallel to road</li>
    </ul>
    
    <h3>2.2. Luminaire with Multiple LED Modules</h3>
    
    <p>
      Some luminaires may consist of multiple separated LED modules. In such cases, the determination of luminous area, and consequently L<sub>R</sub> and L<sub>P</sub>, depends on the spacing between these modules.
    </p>
    
    <div class="image-container">
      <h3>Figure 3: Luminaire with Multiple LED Modules - Identifying L<sub>R</sub> and L<sub>P</sub></h3>
      <img src="images/DGI 3- light.png" alt="Luminaire with Multiple LED Modules - Identifying LR and LP" class="light-mode-image">
      <img src="images/DGI 3- dark.png" alt="Luminaire with Multiple LED Modules - Identifying LR and LP" class="dark-mode-image">
      <div class="image-caption">Example of L<sub>R</sub> and L<sub>P</sub> for a luminaire with multiple LED modules.</div>
    </div>
    
    <p>
      For luminaires with multiple LED modules, you need to consider the separation between modules to determine the effective luminous area. Appendix E provides specific guidelines based on the separation distances relative to the dimensions of the LED modules themselves.
    </p>
    <p>
      According to the standard:
    </p>
    <ul>
      <li>If the separation between modules is small (A &lt; 0.5 × LP2 and B &lt; 0.5 × LR2), then the total area is simply the outer dimensions</li>
      <li>If the separation is large (B &gt; 0.5 × LR2 or A &gt; 0.5 × LP1), then the luminous area becomes the sum of the individual module areas</li>
    </ul>
    <p>
      For other configurations, if B > 0.5 × A, or E > 0.5 × D, then the luminous area (LA) becomes the sum of the individual areas of the LED modules.
    </p>
    
    <div class="image-container">
      <h3>Figure 4: Additional Configuration for Multiple LED Modules</h3>
      <img src="images/DGI 4 - light.png" alt="Additional Configuration for Multiple LED Modules" class="light-mode-image">
      <img src="images/DGI 4 - dark.png" alt="Additional Configuration for Multiple LED Modules" class="dark-mode-image">
      <div class="image-caption">Example of luminous area determination for additional configurations of multiple LED modules.</div>
    </div>
    
    <div class="image-container">
      <h3>Figure 5: General Case for Any Style of Optics</h3>
      <img src="images/DGI 5 - light.png" alt="General Case for Any Style of Optics" class="light-mode-image">
      <img src="images/DGI 5 - dark.png" alt="General Case for Any Style of Optics" class="dark-mode-image">
      <div class="image-caption">Dimension of luminous arrays to be used to calculate DGI values for any style of optics (reflector or lens or other).</div>
    </div>
    
    <h2>3. Understanding Luminous Area (A<sub>L</sub>) and its relation to L<sub>R</sub> and L<sub>P</sub></h2>
    
    <p>
      Once L<sub>R</sub> and L<sub>P</sub> are established, they are used to calculate the projected luminous area (A<sub>L</sub>) at a specific vertical angle (γ) using the formula:
    </p>
    
    <div class="formula">
    A<sub>L</sub> = L<sub>R</sub> × L<sub>P</sub> × cos(γ)
    </div>
    
    <p>
      Where <code>γ</code> is the vertical angle from the luminaire's downward vertical to the observer's line of sight. The projected luminous area (A<sub>L</sub>) is then used in the DGIP calculation.
    </p>
    
    <h2>4. Example Calculation of Projected Luminous Area</h2>
    
    <p>
      The following example from the standard demonstrates how to calculate the projected luminous area using L<sub>R</sub> and L<sub>P</sub> values:
    </p>
    
    <div class="example-box">
      <p><strong>Example from the Standard:</strong></p>
      <p>If L<sub>R</sub> = 0.1 m and L<sub>P</sub> = 0.15 m, and the viewing angle γ = 75 degrees:</p>
      <p>A<sub>L</sub> = L<sub>R</sub> × L<sub>P</sub> × cos γ</p>
      <p>A<sub>L</sub> = 0.1 × 0.15 × cos 75°</p>
      <p>A<sub>L</sub> = 0.015 × 0.2588</p>
      <p>A<sub>L</sub> = 0.0039 m²</p>
    </div>
    
    <p>
      This projected luminous area value would then be used in the DGIP formula as defined in the standard.
    </p>
    
    <h2>5. Relationship Between L<sub>R</sub>, L<sub>P</sub> and Luminous Area</h2>
    
    <p>
      The dimensions L<sub>R</sub> and L<sub>P</sub> directly affect the projected luminous area (A<sub>L</sub>), which in turn influences glare perception. A larger luminous area created by larger L<sub>R</sub> and L<sub>P</sub> dimensions will distribute the same luminous intensity over a greater area, reducing the perceived brightness and therefore reducing glare.
    </p>
    
    <p>
      This relationship is important because:
    </p>
    <ul>
      <li>Larger L<sub>R</sub> and L<sub>P</sub> values result in a larger projected area (A<sub>L</sub>)</li>
      <li>A larger projected area reduces the DGIP value for the same luminous intensity</li>
      <li>Lower DGIP values indicate reduced discomfort glare for pedestrians</li>
    </ul>
    
    <h2>6. Understanding Luminous Area (L<sub>A</sub>) and its relation to L<sub>R</sub> and L<sub>P</sub></h2>
    
    <p>
      Luminous Area (L<sub>A</sub>) is the area that encompasses the LED array and optics devices of a luminaire. It is directly related to L<sub>R</sub> and L<sub>P</sub>, as these dimensions define the boundaries of the luminous area.
    </p>
    <p>
      In essence, L<sub>A</sub> is the physical area of the light source, while L<sub>R</sub> and L<sub>P</sub> are its dimensions in specific directions. Understanding L<sub>A</sub> is crucial for correctly identifying and measuring L<sub>R</sub> and L<sub>P</sub>.
    </p>
    
    <h2>7. Conclusion</h2>
    
    <p>
      Understanding and correctly measuring the luminous dimensions L<sub>R</sub> and L<sub>P</sub> is a critical first step in the DGIP assessment process. These dimensions directly affect the projected luminous area calculation, which in turn influences the DGIP value.
    </p>
    
    <p>
      Key points to remember about L<sub>R</sub> and L<sub>P</sub>:
    </p>
    
    <ul>
      <li>They represent the physical dimensions of the luminous area of an LED luminaire</li>
      <li>They must include both the LED chips and any optical controlling components</li>
      <li>They must be provided by an accredited test laboratory</li>
      <li>They must be rounded up to the nearest 0.005 m</li>
      <li>For luminaires with multiple LED modules, special consideration must be given to the spacing between modules</li>
    </ul>
    
    <p>
      By ensuring accurate measurement and application of L<sub>R</sub> and L<sub>P</sub> values, lighting professionals can more effectively assess and control discomfort glare in pedestrian lighting applications.
    </p>
  `;
}

// Function to set up event listeners for dark mode image swapping
function setupDarkModeImageSwapping() {
  // Get the dark mode toggle button
  const darkModeToggle = document.getElementById('toggle-dark');
  
  if (!darkModeToggle) {
    console.error('Dark mode toggle button not found');
    return;
  }
  
  // Add CSS for image swapping
  addImageSwappingStyles();
  
  // The dark mode toggle is already handled in ui.js, so we don't need to add another event listener
  // The CSS will handle the image swapping automatically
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
    }
    
    .dark-mode-image {
      display: none;
    }
    
    /* Dark mode image display */
    body.dark-mode .light-mode-image {
      display: none;
    }
    
    body.dark-mode .dark-mode-image {
      display: block;
    }
  `;
  
  // Append the style element to the head
  document.head.appendChild(styleElement);
}
```

### 2. Update the Main JavaScript File

Update the main.js file to import and initialize the new luminousArea.js module:

```javascript
// main.js - Main entry point for the application

import { state, initGlobals } from './modules/globals.js';
import { initUI, openTab, openNestedTab } from './modules/ui.js';
import { initFileOperations } from './modules/fileOperations.js';
import { initDataDisplay } from './modules/dataDisplay.js';
import { initIESParser } from './modules/iesParser.js';
import { initCalculations } from './modules/calculations/index.js';
import { initTableManager } from './modules/tableManager.js';
import { initCategoryP } from './modules/categoryP.js';
import { initLuminousArea } from './modules/luminousArea.js'; // Add this line

// Make openNestedTab available globally for inline onclick handlers
window.openNestedTab = openNestedTab;
window.openTab = openTab;

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  console.log('Initializing IES Tool application...');
  
  // Initialize all modules
  initGlobals();
  initUI();
  initFileOperations();
  initDataDisplay();
  initIESParser();
  initCalculations();
  initTableManager();
  initCategoryP();
  initLuminousArea(); // Add this line
  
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
```

### 3. Add CSS Styles (if needed)

If any additional CSS styles are needed beyond what's already in styles.css, they can be added to the styles.css file or included inline in the JavaScript as shown above.

## Testing

After implementation, the following should be tested:

1. Navigate to the Methodology tab and click on the "Luminous Area (DGIP)" nested tab
2. Verify that all content from the guide is displayed correctly
3. Toggle dark mode and verify that the images switch between light and dark versions
4. Check that all formatting and styling is consistent with the rest of the application

## Conclusion

This implementation plan provides a comprehensive approach to replicating the content from the lr_lp_explanatory_guide.html file onto the DGIP (Luminous Area) tab. The solution includes proper handling of dark mode image swapping and maintains consistency with the existing application structure and styling.