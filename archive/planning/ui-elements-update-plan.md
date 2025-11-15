# Plan for Updating the Duplicated UI Elements

Based on the user's feedback, there are two issues to address:

1. The dropdown in the Compliance tab isn't showing the saved files
2. The file name display box (input field) is not needed in the Compliance tab

## Changes Needed

### 1. Fix the Dropdown Issue

The dropdown in the Compliance tab isn't showing saved files because the JavaScript code that populates the dropdown is only targeting the original dropdown in the IES File tab. Since we're keeping the same IDs, we need to modify the JavaScript code to ensure both dropdowns are populated.

In `public/js/modules/fileOperations.js`, we need to modify the `fetchAndStoreLuminaires` function to select all elements with ID `stored-files-select` instead of just the first one. We can do this by using `document.querySelectorAll` instead of `document.getElementById`.

```javascript
// Update the IES Viewer dropdown
const storedFilesSelects = document.querySelectorAll('#stored-files-select');
storedFilesSelects.forEach(storedFilesSelect => {
  if (storedFilesSelect) {
    // Clear existing options
    storedFilesSelect.innerHTML = '';
    
    // Add default empty option
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Select Saved File';
    storedFilesSelect.appendChild(defaultOption);
    
    // Add options for each available luminaire
    state.availableLuminaires.forEach(file => {
      const option = document.createElement('option');
      option.value = file;
      // Clean up the display name
      const displayName = file.replace('.md', '');
      option.textContent = displayName;
      if (state.currentFileName === file) {
        option.selected = true;
      }
      storedFilesSelect.appendChild(option);
    });
  }
});
```

### 2. Remove the File Name Display Box

We need to remove the file name display box from the duplicated elements in the Compliance tab since it's redundant.

In `public/index.html`, we need to modify the duplicated elements to remove the file name input field:

```html
<div class="compliance-result" id="placeholder-box">
  <h3>IES File Controls</h3>
  <div style="margin-bottom:20px; display:flex; align-items:center; flex-wrap:wrap;">
    <select id="stored-files-select" style="padding:8px; margin-right:15px; min-width:200px;">
      <option value="">Select Saved File</option>
    </select>
    <!-- Remove the file name input field -->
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

## Implementation Steps

1. Switch to Code mode
2. Modify the `public/js/modules/fileOperations.js` file to update the dropdown population logic
3. Modify the `public/index.html` file to remove the file name input field from the duplicated elements
4. Test the changes to ensure both issues are resolved