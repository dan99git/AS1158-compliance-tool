# IES Tool User Guide

## Introduction

The IES Tool is a comprehensive application designed to evaluate luminaire compliance with AS/NZS 1158.3.1 Category P standards for control of glare and upward waste light. This tool allows lighting professionals to:

- Load and analyze IES photometric files
- Apply tilt adjustments to simulate real-world installations
- Calculate compliance with DGIP (Discomfort Glare Index for Pedestrians)
- Verify LLI (Limitation of Luminous Intensity) requirements
- Assess UWLR (Upward Waste Light Ratio) compliance
- Document compliance for multiple luminaires and Category P applications

This guide provides detailed instructions on using all features of the tool, with special emphasis on understanding the tilt feature, interpreting the candela table, and verifying DGI calculations.

## Getting Started

### Launching the Application

1. Start the Node.js server by running `node server.js` in the terminal
2. Access the application at `http://localhost:3000` in your web browser

### Interface Overview

The application is organized into five main tabs:

- **IES File Viewer**: For loading, viewing, and saving IES files
- **IES File Compliance Checker**: For verifying compliance with standards
- **Control of Glare & UWL LTP's**: For documenting multiple luminaire specifications
- **Category P LTP's**: For evaluating multiple Category P applications
- **Methodology**: For understanding the calculation methods

## IES File Viewer Tab

### Loading an IES File

1. Click the "Choose File" button to select an IES file from your computer
2. Alternatively, select a previously saved file from the dropdown menu
3. The luminaire data and candela table will be displayed automatically

### Understanding the Luminaire Data

The luminaire data section displays all parameters extracted from the IES file, including:

- Manufacturer and lamp information (from keywords)
- Number of lamps and lumens per lamp
- Candela multiplier
- Physical dimensions (Width/LP, Length/LR, Height)
- Photometric type and units

These values are editable, allowing you to make adjustments if needed. Changes will affect compliance calculations.

### The Tilt Feature

#### What is Tilt?

The tilt angle represents the upward or downward angle at which a luminaire is mounted in real-world installations. Many luminaires are not installed perfectly horizontal (0° tilt), and this affects their light distribution and compliance.

#### How Tilt Works in the Tool

1. Enter the desired tilt angle in the "Tilt Angle (degrees)" field
2. Positive values represent upward tilt (aiming the luminaire upward)
3. Negative values represent downward tilt (aiming the luminaire downward)
4. The tilt is automatically applied to adjust the vertical angles in the candela table

#### How Tilt Affects Calculations

When a tilt angle is applied:

1. The vertical angles in the candela table are shifted by the tilt amount
2. For example, with a +10° upward tilt:
   - The original 80° becomes 90° (horizontal)
   - The original 90° becomes 100° (above horizontal)
   - The original 70° becomes 80° (approaching horizontal)
3. This shift is critical because:
   - It changes which intensity values are used at critical angles (65°-85° for DGIP, 80°-90° for LLI)
   - It affects the projected luminous area calculation in DGIP
   - It can change whether light is considered "upward" (>90°) for UWLR calculations

#### Practical Tilt Usage

- Always set the tilt angle to match the actual installation angle of the luminaire
- Be aware that even small tilt adjustments can significantly impact compliance results
- Use the candela table to observe how intensity values shift with different tilt angles
- Remember that compliance should be verified at the intended installation tilt angle

### The Candela Table

#### Purpose and Importance

The candela table displays the luminous intensity values (in candelas) at each combination of vertical and horizontal angles. This table is crucial for:

1. Verifying peak intensity values at critical angles
2. Understanding the light distribution pattern of the luminaire
3. Identifying potential compliance issues before formal calculation
4. Confirming the values used in compliance calculations

#### Reading the Candela Table

- **Rows**: Represent vertical angles (from downward vertical to upward)
- **Columns**: Represent horizontal angles (azimuth around the luminaire)
- **Values**: Intensity in candelas at each angle combination
- **Highlighting**: 
  - The 65°-85° range is highlighted as this is critical for DGIP calculations
  - Maximum values in each row are highlighted to identify peak intensities
  - The global maximum value is specially highlighted

#### Using the Candela Table for Verification

1. **For DGIP verification**: 
   - Look at the highlighted 65°-85° range
   - Note the maximum intensity values in this range
   - These values will be used in the DGIP calculation

2. **For LLI verification**:
   - Look at the rows corresponding to 80°-90° (especially with tilt applied)
   - Identify the maximum values in this range
   - These values will be compared against the LLI limits

3. **For UWLR verification**:
   - Look at all rows above 90° (with tilt applied)
   - The sum of these values (weighted by solid angle) contributes to upward light

#### Impact of Tilt on the Candela Table

When tilt is applied, the vertical angles in the table are adjusted accordingly. This means:

1. Different intensity values may now fall within critical angle ranges
2. The distribution of light above and below horizontal changes
3. Peak intensities may shift to different angle combinations

Always check the candela table after applying tilt to understand how the light distribution has changed.

## IES File Compliance Checker Tab

### Overview

This tab provides comprehensive compliance verification for the selected IES file, calculating:

1. DGIP (Discomfort Glare Index for Pedestrians)
2. LLI (Limitation of Luminous Intensity)
3. UWLR (Upward Waste Light Ratio)

### Setting Up for Compliance Checking

1. Select a saved file from the dropdown menu
2. Set the appropriate tilt angle to match the intended installation
3. The IES data will be displayed for reference
4. Set the mounting height (below or above 6m) for DGIP calculation
5. Select the appropriate luminaire application and light source type for UWLR calculation

### Understanding DGIP Calculations

#### DGIP Formula and Components

DGIP is calculated using the formula:

```
DGIP = I / √AL
```

Where:
- I = Luminous intensity (in candelas) at a specific angle
- AL = Projected luminous area (in m²) at that same angle

#### The Calculation Table

The DGIP calculation table shows:

1. **DGI Value**: The calculated maximum DGIP value
2. **Maximum Allowed DGI**: The threshold based on application and mounting height
3. **Compliance Status**: Whether the luminaire complies with DGIP requirements

#### Calculation Workings

The detailed workings table shows:

1. **LR (Length)**: The rounded luminaire length dimension
2. **LP (Width)**: The rounded luminaire width dimension
3. **LA (Luminous Area)**: The calculated projected area
4. **I (Max intensity 65°–85°)**: The maximum intensity in the critical range

#### Values at DGIP Maximum

This table shows the specific angle combination that produced the maximum DGIP:

1. **C Angle**: The horizontal angle where maximum DGIP occurs
2. **G Angle**: The vertical angle where maximum DGIP occurs
3. **Intensity (cd)**: The intensity value at this angle combination
4. **Projected Area**: The projected luminous area at this angle

#### Verifying DGIP Calculations

To verify the DGIP calculation:

1. Check that the LR and LP dimensions match the luminaire data
2. Verify that the maximum intensity value matches what you see in the candela table
3. Confirm that the projected area calculation is correct
4. Understand which angle combination produced the maximum DGIP
5. Verify that the DGIP value equals intensity divided by square root of area

### Understanding LLI Calculations

#### LLI Criteria

LLI sets limits on luminous intensity at high angles:

1. **For 80° to <90°**:
   - ≤4000 lumens: 720 cd absolute
   - >4000 lumens: 180 cd/1000 lm

2. **At 90°**:
   - ≤4000 lumens: 300 cd absolute
   - >4000 lumens: 80 cd/1000 lm

#### The LLI Table

The LLI table shows:

1. **Allowed**: The maximum allowed intensity based on total lumens
2. **Observed**: The actual maximum intensity observed in the IES data
3. **Compliance Status**: Whether each angle range complies

#### Verifying LLI Calculations

To verify the LLI calculation:

1. Calculate the total lumens (lumens per lamp × number of lamps)
2. Determine which criteria apply based on total lumens
3. Check the candela table to verify the maximum values in each angle range
4. Confirm that the observed values match what you see in the candela table
5. Verify the compliance status for each range

### Understanding UWLR Calculations

#### UWLR Formula

UWLR is calculated as:

```
UWLR (%) = (Upward Lumens / Total Lumens) × 100
```

#### The UWLR Table

The UWLR table shows:

1. **UWLR Value (%)**: The calculated percentage of upward light
2. **Maximum Allowed UWLR (%)**: The threshold based on application and light source
3. **Compliance Status**: Whether the luminaire complies with UWLR requirements

#### Verifying UWLR Calculations

To verify the UWLR calculation:

1. Check which angles are above 90° (with tilt applied)
2. Understand that the tool integrates lumens over the entire sphere
3. Verify that the application and light source type are set correctly
4. Confirm that the maximum allowed UWLR matches the standard requirements

## Control of Glare & UWL LTP's Tab

### Purpose

This tab allows you to document and verify compliance for multiple luminaires in different mounting configurations. It provides a comprehensive table that follows the format required by AS/NZS 1158.3.1 for Light Technical Parameters (LTPs).

### Using the Specification Table

1. Each row represents a different luminaire or mounting configuration
2. Click "Add Row" to include additional luminaires
3. Fill in the required information for each luminaire:
   - Make and model
   - Symbol (for reference in lighting plans)
   - Quantity
   - Luminous flux
   - Mounting height
   - Tilt angle

### Understanding the Table Columns

The table includes columns for all relevant compliance parameters:

1. **Luminaire identification** (make, model, symbol, quantity)
2. **Installation parameters** (flux, mounting height, tilt)
3. **DGIP parameters** (adjusted angles, maximum angle, intensity, dimensions, DGIP value)
4. **LLI parameters** (intensity values and requirements)
5. **UWLR parameters** (actual and required values)

### Practical Usage

This table serves multiple purposes:

1. **Documentation**: Provides a standardized format for documenting compliance
2. **Comparison**: Allows side-by-side comparison of different luminaires
3. **Verification**: Enables verification of compliance across multiple installations
4. **Reporting**: Can be included in lighting design documentation

## Category P LTP's Tab

### Purpose

This tab focuses on the broader Category P requirements beyond glare control, including:

1. Illuminance levels (average and point)
2. Uniformity requirements
3. Vertical illuminance requirements

### Using the Category P Table

1. Select the appropriate table reference (2.1-2.5) based on the application
2. Choose the type of road or pathway
3. Set the selection criteria (vehicle movements, pedestrian activity, etc.)
4. The applicable lighting subcategory will be determined
5. Enter the measured values to verify compliance with requirements

### Understanding the Table Sections

The table is divided into several sections:

1. **Category P Classification**: Determines the applicable subcategory
2. **Light Maintenance Parameters**: Factors affecting long-term performance
3. **Illuminance Requirements**: Horizontal and vertical illuminance values
4. **Uniformity Requirements**: Ensuring even light distribution

### Practical Usage

This table helps you:

1. Determine the correct Category P subcategory for your application
2. Verify compliance with all relevant Light Technical Parameters
3. Document the complete lighting design requirements
4. Ensure that multiple areas with different requirements are properly addressed

## Methodology Tab

This tab provides detailed explanations of the calculation methodologies used in the tool:

### Luminous Area (DGIP)

Explains how the luminous area is determined for DGIP calculations, including:
- Definition of luminous dimensions (LR and LP)
- Rounding rules for dimensions
- How the projected area is calculated at different angles

### DGIP Methodology

Provides a comprehensive explanation of the DGIP calculation process:
- The basic formula and its components
- The evaluation range (65°-85°)
- How tilt affects the calculations
- The determination of maximum DGIP
- Compliance thresholds for different applications

### LLI Methodology

Explains the Limitation of Luminous Intensity requirements:
- Intensity limits for different angle ranges
- How total luminous flux affects the criteria
- Special cases for different applications
- How tilt is considered in the assessment

### UWLR Methodology

Details the Upward Waste Light Ratio calculation:
- The formula and its components
- How upward and total lumens are calculated
- Regulatory limits for different applications
- The impact of light source type on requirements

## Practical Workflows

### Single Luminaire Compliance Verification

1. **Load the IES file**:
   - Use the "Choose File" button in the IES File Viewer tab
   - Review the luminaire data for accuracy

2. **Apply appropriate tilt**:
   - Set the tilt angle to match the intended installation
   - Observe how the candela table values change

3. **Check the candela table**:
   - Look for peak intensities in the critical angle ranges
   - Identify potential compliance issues

4. **Verify compliance**:
   - Go to the IES File Compliance Checker tab
   - Set the mounting height and application type
   - Review the DGIP, LLI, and UWLR results
   - Check the calculation workings to verify results

5. **Document results**:
   - Add the luminaire to the Control of Glare & UWL LTP's table
   - Fill in all required information
   - Save the file for future reference

### Multiple Luminaire Compliance Verification

1. **Repeat the single luminaire process** for each luminaire type

2. **Use the Control of Glare & UWL LTP's tab**:
   - Add a row for each luminaire configuration
   - Fill in all required information
   - Compare compliance results across different luminaires

3. **Use the Category P LTP's tab**:
   - Determine the appropriate subcategory for each area
   - Verify compliance with all relevant parameters
   - Document the complete lighting design requirements

## Understanding Tilt in Equations

The tilt angle is incorporated into all compliance calculations in specific ways:

### For DGIP Calculations

1. **Effective Angle Adjustment**:
   ```
   γ_eff = γ - θ_tilt
   ```
   Where:
   - γ = The absolute angle in the field (65°–85°)
   - θ_tilt = The upward tilt angle of the luminaire
   - γ_eff = The effective angle used to look up intensity values

2. **Projected Area Calculation**:
   ```
   AL = LR × LP × |sin(T) × sin(γ) × cos(φ - φ₀) + cos(T) × cos(γ)|
   ```
   Where:
   - T = Tilt angle in radians
   - γ = Vertical angle in radians
   - φ = Horizontal angle in radians
   - φ₀ = Tilt direction (0 in this implementation)

### For LLI Calculations

The tilt angle shifts which intensity values are considered for the 80°-90° and 90° criteria:
- With a +10° upward tilt, the original 80° becomes 90°, and the original 70° becomes 80°
- This means intensity values from different parts of the candela table are used for compliance checking

### For UWLR Calculations

The tilt angle changes which light is considered "upward" (above 90°):
- With a +10° upward tilt, the original 80° becomes 90° (horizontal)
- This shifts more light into the upward hemisphere, potentially increasing UWLR

## Candela Table for Peak Intensity Verification

The candela table is essential for verifying peak intensities used in compliance calculations:

1. **For DGIP**: 
   - The table highlights the 65°-85° range
   - Maximum values in this range are used in DGIP calculations
   - The table helps you verify that the correct maximum intensity is being used

2. **For LLI**:
   - You can manually check the 80°-90° and 90° values
   - The table allows you to verify the maximum values reported in the LLI calculation
   - With tilt applied, you can see which original angles now fall in these critical ranges

3. **For UWLR**:
   - The table shows all intensity values
   - Values above 90° (with tilt applied) contribute to upward light
   - The table helps you understand the distribution of light in the upward hemisphere

## Calculation Table for DGI Verification

The calculation table provides detailed information to verify DGIP results:

1. **Input Parameters**:
   - LR and LP dimensions used in the calculation
   - These should match the rounded values from the luminaire data

2. **Intermediate Results**:
   - LA (Luminous Area) calculated from LR, LP, and the viewing angle
   - I (Maximum intensity) in the critical angle range
   - These values are used directly in the DGIP formula

3. **Critical Angle Information**:
   - The specific C (horizontal) and G (vertical) angles where maximum DGIP occurs
   - The intensity and projected area at this specific angle combination
   - This helps you understand exactly which angle combination produced the maximum DGIP

4. **Verification Process**:
   - Confirm that LA = LR × LP × cos(γ_eff) at the critical angle
   - Verify that DGIP = I / √LA using the values in the table
   - Check that the maximum DGIP value matches the reported result

## Glossary of Terms

- **DGIP**: Discomfort Glare Index for Pedestrians - quantifies discomfort glare based on intensity and apparent size
- **LLI**: Limitation of Luminous Intensity - restricts intensity at high angles to control glare and spill light
- **UWLR**: Upward Waste Light Ratio - measures the percentage of light emitted above horizontal
- **LR**: Luminous dimension perpendicular to the road (length)
- **LP**: Luminous dimension parallel to the road (width)
- **AL**: Projected luminous area at a specific viewing angle
- **Tilt Angle**: The upward or downward angle at which a luminaire is mounted
- **Effective Angle**: The adjusted angle used for intensity lookup after applying tilt
- **Category P**: Lighting for pedestrian areas, local roads, and public spaces