# Implementation Plan: DGIP Fixed Row Headers

## Background

The Disability Glare Impact Parameter (DGIP) calculation in our application evaluates glare at vertical angles between 65° and 85° from the downward vertical across all horizontal (azimuth) angles. The current implementation correctly accounts for luminaire tilt using an azimuth-dependent adjustment formula:

```
γ_eff = γ - T × cos(φ)
```

Where:
- γ_eff = Effective vertical angle to use in photometric data
- γ = Observer's vertical angle (65°-85° range)
- T = Tilt angle
- φ = Horizontal angle (azimuth)
- cos(φ) = Direction factor that varies based on azimuth

This creates a curved adjustment across the candela table as tilt increases, with different adjustments at different azimuth angles. The visualization of this effect can be seen in the `tilt-visualiser.html` file.

## Current Issue

In `tableManager.js` (lines 164-175), the row headers are dynamically calculated using a simplified formula:

```javascript
// Column: Adjusted Angle Lower
cell.textContent = (65 - tiltValue).toFixed(0) + '°';

// Column: Adjusted Angle Upper
cell.textContent = (85 - tiltValue).toFixed(0) + '°';
```

This simplified approach is inconsistent with the actual implementation and could cause confusion, as it implies that angles shift uniformly with tilt regardless of azimuth angle.

## Proposed Solution

Replace the dynamic angle headers with fixed values (65° and 85°) that represent the standard DGIP evaluation range from the observer's perspective. These fixed values better reflect that:

1. The DGIP assessment is always conducted at angles from 65° to 85° from the observer's perspective
2. The tilt adjustment is applied internally in the calculation, with different effects at different azimuths
3. Displaying a single, adjusted angle range is misleading because the adjustment varies by azimuth

## Implementation Details

### Code Changes

The following changes need to be made to `tableManager.js`:

1. Replace the dynamic calculation in lines 164-175 with fixed values:

```javascript
// BEFORE:
// Column: Adjusted Angle Lower
cell = document.createElement('td');
cell.className = 'col-angle-lower';
const tiltValue = parseFloat(row.tilt || 0);
cell.textContent = (65 - tiltValue).toFixed(0) + '°';
tr.appendChild(cell);

// Column: Adjusted Angle Upper
cell = document.createElement('td');
cell.className = 'col-angle-upper';
cell.textContent = (85 - tiltValue).toFixed(0) + '°';
tr.appendChild(cell);

// AFTER:
// Column: DGIP Lower Evaluation Angle
cell = document.createElement('td');
cell.className = 'col-angle-lower';
cell.textContent = '65°';  // Fixed standard evaluation angle
tr.appendChild(cell);

// Column: DGIP Upper Evaluation Angle
cell = document.createElement('td');
cell.className = 'col-angle-upper';
cell.textContent = '85°';  // Fixed standard evaluation angle
tr.appendChild(cell);
```

2. Consider updating the table header labels in the HTML to reflect this change (if applicable).

### Column Header Considerations

If the table headers are defined elsewhere (such as in HTML), they should be updated to ensure clarity:

- Change "Adjusted Angle Lower" to "DGIP Lower Evaluation Angle"
- Change "Adjusted Angle Upper" to "DGIP Upper Evaluation Angle"

This emphasizes that these are the standard evaluation angles from the observer's perspective.

## Testing Approach

1. **Visual Verification**: After implementation, load the application and verify that:
   - The row headers consistently show 65° and 85° for all rows
   - The DGIP calculations still function correctly with different tilt values

2. **Functional Testing**: Test with various tilt angles to ensure:
   - DGIP calculations remain accurate
   - The fixed headers don't cause any confusion in the UI

3. **Cross-reference**: Compare results with the tilt-visualiser.html visualization to ensure consistency between the visualization and the main application.

## Additional Considerations

1. **Documentation**: Consider adding comments to the code explaining why we're using fixed values, which could help future developers understand the design decision:

```javascript
// Using fixed evaluation angles (65°-85°) to represent the standard DGIP
// assessment range from the observer's perspective. The actual tilt adjustment
// is handled internally in the calculations using the formula: γ_eff = γ - T × cos(φ)
```

2. **User Education**: If users have become accustomed to the previous dynamic headers, consider adding a tooltip or info icon that explains the change.

3. **Future Enhancements**: Consider additional visualizations or UI elements that could help users better understand how tilt affects DGIP calculations across different azimuths.

## Benefits

This change will:
- Improve accuracy of the displayed information
- Reduce confusion about how tilt affects angle adjustments
- Better align the UI representation with the actual implementation
- Maintain the sophisticated tilt adjustment algorithm that's already in place

## Implementation Timeline

This is a focused change affecting a small portion of the codebase and should be straightforward to implement and test. Expected timeline:
- Implementation: 30 minutes
- Testing: 30 minutes
- Total: Approximately 1 hour