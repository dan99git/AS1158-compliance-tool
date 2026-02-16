# AS/NZS 1158.3.1:2020 Compliance Logic

## LLI (Limitation of Luminous Intensity) Logic

The LLI calculation enforces strict limits on luminous intensity at high angles to control glare and light spill. The limits and methodology are defined in AS/NZS 1158.3.1:2020 Table 3.8.

### Step-by-Step Calculation

1. **Calculate Total Luminous Flux**
   ```javascript
   totalLumens = luminaireData['Lumens per Lamp'] * luminaireData['Number of Lamps']
   ```

2. **Determine Base Limits**
   - For luminaires ≤ 4000 lumens:
     - 80° to <90°: 720 cd absolute
     - At 90°: 300 cd absolute
   - For luminaires > 4000 lumens:
     - 80° to <90°: 180 cd/1000 lm
     - At 90°: 80 cd/1000 lm

3. **Special Case: LATM Applications**
   - For Local Area Traffic Management (LATM), roundabouts, and car parks:
     - 80° to <90°: Use the HIGHER of:
       - 2700 cd absolute (fixed minimum)
       - Flux-based limit (180 cd/1000 lm × total lumens)
     ```javascript
     if (application === 'LATM') {
         criteria['80-90'] = Math.max(2700, (180/1000) * luminaireFlux);
     }
     ```
     - At 90°: Follow standard limits based on total lumens
       - ≤4000 lm: 300 cd absolute
       - >4000 lm: 80 cd/1000 lm

4. **Measurement Process**
   - For 80° to <90° range:
     - Scan all candela values in this vertical angle range
     - Check all horizontal angles (C-planes)
     - Record the maximum value found
   - For 90° specifically:
     - Scan all candela values at exactly 90°
     - Check all horizontal angles
     - Record the maximum value found

5. **Compliance Check**
   - Both conditions must be met for overall compliance:
     - Maximum intensity 80° to <90° ≤ allowed limit
     - Maximum intensity at 90° ≤ allowed limit

### Important Notes
- For SSL luminaires, use initial luminaire output and absolute photometric data
- For non-SSL luminaires, use initial lamp lumens and relative photometric data
- The 2700 cd minimum for LATM is a hard floor - even if the flux-based calculation would give a lower value
- All measurements must account for any tilt angle applied to the luminaire

## DGIP (Discomfort Glare Index for Pedestrians) Logic

The DGIP calculation assesses pedestrian discomfort glare using a complex evaluation of luminous intensity relative to projected area. Limits are defined in AS/NZS 1158.3.1:2020 Table 3.9.

### Step-by-Step Calculation

1. **Parameter Setup**
   ```javascript
   // Physical parameters
   luminaireWidthLR = luminaireData['Length (LR)']  // Length in meters
   luminaireLengthLP = luminaireData['Width (LP)']  // Width in meters
   tiltAngleT = document.getElementById('compliance-tilt-angle').value  // Tilt in degrees
   ```

2. **Evaluation Range**
   - Vertical angles (γ): 65° to 85° (21 points)
   - Horizontal angles (φ): All C-planes from IES file
   - Each combination of γ and φ must be evaluated

3. **For Each Angle Combination**
   a. Calculate effective vertical angle:
      ```javascript
      gammaEff = gamma - tiltAngleT
      ```
   
   b. Calculate projected luminous area (AL):
      ```javascript
      AL = luminaireLengthLP * luminaireWidthLR * Math.abs(
           sin(T) * sin(γ) * cos(φ - φ₀) + cos(T) * cos(γ)
      )
      ```
      Where:
      - T = tilt angle in radians
      - γ = vertical angle in radians
      - φ = horizontal angle in radians
      - φ₀ = tilt direction (0 in this implementation)

   c. Handle small areas:
      ```javascript
      if (AL < 0.0001) {  // m²
          AL = 0.0001  // Prevent division by zero
      }
      ```

   d. Get intensity value:
      - Find candela value at (gammaEff, φ)
      - Apply candela multiplier
      ```javascript
      intensityI = candelaValue * luminaireData['Candela Multiplier']
      ```

   e. Calculate DGIP value:
      ```javascript
      DGIP = intensityI / Math.sqrt(AL)
      ```

4. **Determine DGIPmax Limit**
   Based on application and mounting height:

   a. DG Class 1 (PA & LATM applications):
      - Height < 6m: DGIPmax = 42,000
      - Height ≥ 6m: DGIPmax = 50,000

   b. DG Class 2 (PR and PP applications):
      - Height < 6m: DGIPmax = 35,000
      - Height ≥ 6m: DGIPmax = 40,000

5. **Compliance Check**
   - Find maximum DGIP value across all angle combinations
   - Compare against DGIPmax for the application/height combination
   - Record angle combination that produced maximum DGIP

### Important Notes
- The projected area calculation is critical - too small values can cause unrealistic DGIP results
- The effective vertical angle (gammaEff) must account for luminaire tilt
- Maximum DGIP typically occurs at high angles where intensity is still significant but projected area is reducing
- Different limits for mounting height recognize that glare impact reduces with increased height
