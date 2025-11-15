# Plan for Aligning UI Elements in One Row

Currently, the dropdown and tilt angle controls are stacked vertically in the Compliance Verification tab. We need to modify the HTML to align them in one row at the top of the container.

## Current Structure

```html
<div class="compliance-result" id="placeholder-box">
  <h3>IES File Controls</h3>
  <div style="margin-bottom:20px; display:flex; align-items:center; flex-wrap:wrap;">
    <select id="stored-files-select" style="padding:8px; margin-right:15px; min-width:200px;">
      <option value="">Select Saved File</option>
    </select>
  </div>
  <div style="margin-bottom:20px;">
    <label for="tilt-angle">Tilt Angle (degrees):</label>
    <input type="number" id="tilt-angle" value="0" step="0.1" style="padding:6px; width:100px; margin-left:10px;">
    <button id="apply-tilt" class="action-button" style="margin-left:10px;">Apply Tilt</button>
  </div>
</div>
```

## Proposed Changes

We'll modify the HTML to:
1. Remove the separate container divs
2. Place all elements in a single flex container
3. Adjust margins and spacing for proper alignment

```html
<div class="compliance-result" id="placeholder-box">
  <h3>IES File Controls</h3>
  <div style="display:flex; align-items:center; flex-wrap:nowrap;">
    <select id="stored-files-select" style="padding:8px; margin-right:20px; min-width:200px;">
      <option value="">Select Saved File</option>
    </select>
    <label for="tilt-angle" style="margin-right:10px;">Tilt Angle (degrees):</label>
    <input type="number" id="tilt-angle" value="0" step="0.1" style="padding:6px; width:100px; margin-right:10px;">
    <button id="apply-tilt" class="action-button">Apply Tilt</button>
  </div>
</div>
```

Key changes:
- Combined all elements into a single flex container
- Changed `flex-wrap:wrap` to `flex-wrap:nowrap` to keep all elements in one row
- Adjusted margins for consistent spacing between elements
- Removed the bottom margin from the container since we only have one row now

This will align all the elements in a single row at the top of the container, making the interface more compact and visually consistent.