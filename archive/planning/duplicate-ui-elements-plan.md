# Plan for Duplicating UI Elements from IES File Tab to Compliance Verification Tab

## Current Structure

The IES File tab contains the following UI elements:
- A dropdown select for stored files (`stored-files-select`)
- A text input for file name (`file-name`)
- A "Save Changes" button (`save-changes`)
- A "Choose File" button (label for hidden file input `file-input`)
- A "Delete Luminaire" button (`delete-luminaire`)
- A tilt angle input section with label, number input (`tilt-angle`), and "Apply Tilt" button (`apply-tilt`)

These elements need to be duplicated in the Compliance Verification tab's placeholder box (`placeholder-box`).

## Implementation Details

### HTML Changes

Replace the placeholder box content with the duplicated UI elements while maintaining the full-height appearance of the box:

```html
<div class="compliance-result" id="placeholder-box">
  <h3>IES File Controls</h3>
  <div style="margin-bottom:20px; display:flex; align-items:center; flex-wrap:wrap;">
    <select id="stored-files-select" style="padding:8px; margin-right:15px; min-width:200px;">
      <option value="">Select Saved File</option>
    </select>
    <input type="text" id="file-name" placeholder="Enter file name" style="padding:8px; width:200px; margin-right:15px; font-size:14px;">
    <button id="save-changes" class="action-button">Save Changes</button>
    <label for="file-input" class="file-label">Choose File</label>
    <button id="delete-luminaire" class="action-button">Delete Luminaire</button>
    <input type="file" id="file-input" accept=".ies">
  </div>
  <div style="margin-bottom:20px;">
    <label for="tilt-angle">Tilt Angle (degrees):</label>
    <input type="number" id="tilt-angle" value="0" step="0.1" style="padding:6px; width:100px; margin-left:10px;">
    <button id="apply-tilt" class="action-button" style="margin-left:10px;">Apply Tilt</button>
  </div>
</div>
```

### Styling Considerations

- The original elements use inline styles for layout and spacing
- We'll maintain these styles for consistency
- We'll ensure the elements are condensed, organized, and top-justified as requested
- We'll add `flex-wrap:wrap` to ensure the elements wrap properly on smaller screens

### Potential Issues and Mitigations

1. **ID Conflicts**: As requested, we'll keep the same IDs, but this may cause JavaScript issues:
   - Only the first element with a given ID will be selected by `document.getElementById()`
   - Event listeners may only be attached to the first element with a given ID

2. **Layout Differences**: The placeholder box has a different layout than the original container:
   - We'll adjust the styling to ensure the elements fit properly in the placeholder box
   - We'll use `flex-wrap:wrap` to ensure the elements wrap properly on smaller screens

3. **Functionality**: The duplicated elements should have the same functionality as the original elements:
   - Since we're keeping the same IDs, the JavaScript may need to be updated to handle both sets of elements
   - This could be addressed in a future step as mentioned by the user

## Implementation Steps

1. Modify the `public/index.html` file to replace the placeholder box content with the duplicated UI elements
2. Test the changes to ensure the elements are displayed correctly
3. Verify that the elements are condensed, organized, in relative order, and top-justified as requested

## Exact HTML Changes

Replace:
```html
<div class="compliance-result" id="placeholder-box">
  <h3>Placeholder Box</h3>
  <p>This is an empty placeholder box.</p>
</div>
```

With:
```html
<div class="compliance-result" id="placeholder-box">
  <h3>IES File Controls</h3>
  <div style="margin-bottom:20px; display:flex; align-items:center; flex-wrap:wrap;">
    <select id="stored-files-select" style="padding:8px; margin-right:15px; min-width:200px;">
      <option value="">Select Saved File</option>
    </select>
    <input type="text" id="file-name" placeholder="Enter file name" style="padding:8px; width:200px; margin-right:15px; font-size:14px;">
    <button id="save-changes" class="action-button">Save Changes</button>
    <label for="file-input" class="file-label">Choose File</label>
    <button id="delete-luminaire" class="action-button">Delete Luminaire</button>
    <input type="file" id="file-input" accept=".ies">
  </div>
  <div style="margin-bottom:20px;">
    <label for="tilt-angle">Tilt Angle (degrees):</label>
    <input type="number" id="tilt-angle" value="0" step="0.1" style="padding:6px; width:100px; margin-left:10px;">
    <button id="apply-tilt" class="action-button" style="margin-left:10px;">Apply Tilt</button>
  </div>
</div>