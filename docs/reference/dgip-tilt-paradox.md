# The DGIP Tilt Paradox: A Technical Analysis of Calculation Reliability in Tilted Luminaire Applications

## Abstract

The Discomfort Glare Index for Pedestrians (DGIP) as defined in AS/NZS 1158.3.1:2020 presents fundamental mathematical and physical inconsistencies when applied to tilted luminaires. This document provides a comprehensive technical analysis of the "DGIP Tilt Paradox" - a phenomenon where geometrically valid DGIP calculations produce physically meaningless results that contradict real-world glare perception. Through detailed mathematical analysis, practical examples, and geometric modeling, we demonstrate that naive application of DGIP methodology to tilted luminaires can yield artificially inflated glare indices that do not correspond to actual pedestrian visual experience.

## 1. Introduction

### 1.1 Background

The DGIP calculation methodology was developed for LED luminaires in their "photometered position" - typically mounted vertically downward without tilt. The fundamental formula is:

```
DGIP = I / √(A_L)
```

Where:
- `I` = Luminous intensity (candela) at the viewing angle
- `A_L` = Projected luminous area (m²) at that same angle

This methodology assumes that smaller projected areas represent more concentrated glare sources, leading to increased discomfort. However, when luminaires are tilted, the geometric relationship between projected area and actual glare perception breaks down in specific angular ranges, particularly when observers view luminaires from directions opposite to the tilt.

### 1.2 Problem Statement

When a luminaire is tilted away from an observer's viewing direction, two simultaneous effects occur:

1. **Luminous intensity decreases** (luminaire aimed away from observer)
2. **Projected luminous area decreases** (edge-on viewing of tilted surface)

The critical issue is that projected area decreases at a faster rate than luminous intensity, causing the DGIP value to remain high or even increase, despite the physical reality that glare perception should decrease significantly.

### 1.3 Scope and Methodology

This analysis examines:
- Mathematical foundations of the DGIP tilt paradox
- Geometric analysis of projected area calculations
- Practical examples with real luminaire data
- Comparison of calculated DGIP values versus expected glare perception
- Proposed solutions for reliable DGIP assessment in tilted applications

## 2. Mathematical Foundation of the Paradox

### 2.1 Standard DGIP Formula

For an untilted luminaire, the projected luminous area is calculated as:

```
A_L = L_R × L_P × cos(γ)
```

Where:
- `L_R` = Luminous dimension perpendicular to road (m)
- `L_P` = Luminous dimension parallel to road (m)  
- `γ` = Vertical viewing angle from downward vertical (degrees)

### 2.2 Tilted Luminaire Geometry

When a luminaire is tilted by angle `T` toward direction `φ_0`, the projected area becomes:

```
A_L = L_R × L_P × |sin(T) × sin(γ) × cos(φ - φ_0) + cos(T) × cos(γ)|
```

This formula correctly accounts for the three-dimensional geometric relationship between:
- Luminaire tilt angle `T`
- Observer vertical angle `γ` 
- Observer horizontal angle `φ`
- Tilt direction `φ_0`

### 2.3 The Mathematical Paradox

Consider a luminaire tilted 15° toward φ = 0° (C0 direction). For an observer at φ = 180° (opposite direction) and γ = 80°:

**Case 1: Untilted Luminaire**
- L_R = 0.100 m, L_P = 0.150 m
- A_L = 0.100 × 0.150 × cos(80°) = 0.0026 m²
- I(80°, 180°) = 500 cd (hypothetical)
- DGIP = 500 / √(0.0026) = 9,806

**Case 2: Tilted Luminaire (15° toward φ = 0°)**
- T = 15°, γ = 80°, φ = 180°, φ_0 = 0°
- sin(15°) = 0.259, cos(15°) = 0.966
- sin(80°) = 0.985, cos(80°) = 0.174
- cos(180° - 0°) = cos(180°) = -1.000

```
A_L = 0.100 × 0.150 × |0.259 × 0.985 × (-1.000) + 0.966 × 0.174|
    = 0.015 × |−0.255 + 0.168|
    = 0.015 × |−0.087|
    = 0.015 × 0.087
    = 0.0013 m²
```

- I(80°, 180°) = 150 cd (reduced due to tilt away)
- DGIP = 150 / √(0.0013) = 4,162

### 2.4 Analysis of Results

While the tilted case shows a lower DGIP value (4,162 vs 9,806), this reduction is far less than the physical reality would suggest. The observer is viewing a luminaire tilted 15° away at a high angle, which should result in:

1. **Dramatically reduced intensity** (luminaire pointing away)
2. **Minimal visible luminous area** (nearly edge-on viewing)
3. **Negligible glare perception** (source barely visible)

However, the DGIP value of 4,162 still suggests significant glare, which contradicts physical reality.

### 2.5 Extreme Case Analysis

Consider a more extreme case with 20° tilt:

**Case 3: Extreme Tilt (20° toward φ = 0°)**
- T = 20°, γ = 85°, φ = 180°, φ_0 = 0°
- sin(20°) = 0.342, cos(20°) = 0.940
- sin(85°) = 0.996, cos(85°) = 0.087
- cos(180°) = -1.000

The critical issue occurs when the two terms in the absolute value nearly cancel each other:
```
sin(T) × sin(γ) × cos(φ - φ_0) ≈ -cos(T) × cos(γ)
```

For φ = 180°, φ_0 = 0°: cos(φ - φ_0) = -1

So we need: sin(T) × sin(γ) ≈ cos(T) × cos(γ)
This gives us: tan(T) ≈ cos(γ)/sin(γ) = cot(γ)
Therefore: T ≈ 90° - γ

For γ = 80°: T ≈ 10°
For γ = 85°: T ≈ 5°

**Case 7: Near-Critical Configuration (γ = 80°, T = 10°)**
- sin(10°) = 0.174, cos(10°) = 0.985
- sin(80°) = 0.985, cos(80°) = 0.174

```
A_L = 0.015 × |0.174 × 0.985 × (-1.000) + 0.985 × 0.174|
    = 0.015 × |−0.171 + 0.171|
    = 0.015 × 0.000
    = 0.000 m²
```

**This is the paradox!** At this critical configuration, the projected area approaches zero while intensity may still have some value, leading to infinite or extremely high DGIP values.

### 2.6 Physical Reality vs. Mathematical Result

In the critical configuration above:
- **Physical Reality**: Observer cannot see the luminaire surface (edge-on view of tilted surface)
- **Expected Glare**: Zero or negligible
- **Mathematical Result**: DGIP approaches infinity
- **Conclusion**: The formula produces meaningless results

## 3. Geometric Analysis

### 3.1 Projected Area Behavior with Tilt

The projected area formula reveals critical geometric relationships:

```
A_L = L_R × L_P × |sin(T) × sin(γ) × cos(φ - φ_0) + cos(T) × cos(γ)|
```

#### 3.1.1 Effect of Horizontal Angle (φ)

For a luminaire tilted toward φ_0 = 0°:

- **φ = 0° (Tilt Direction)**: cos(φ - φ_0) = +1
  - Area increases: sin(T) × sin(γ) + cos(T) × cos(γ)
  - Observer gets face-on view of tilted surface

- **φ = 90°, 270° (Perpendicular to Tilt)**: cos(φ - φ_0) = 0
  - Area equals: cos(T) × cos(γ) 
  - Reduced by cosine of tilt angle

- **φ = 180° (Opposite to Tilt)**: cos(φ - φ_0) = -1
  - Area equals: |cos(T) × cos(γ) - sin(T) × sin(γ)|
  - Can approach zero when terms cancel

#### 3.1.2 Critical Angles

The projected area approaches zero when:
```
cos(T) × cos(γ) ≈ sin(T) × sin(γ)
```

Solving: tan(T) = cos(γ)/sin(γ) = cot(γ)

Therefore: T ≈ 90° - γ

This defines a curve in the T-γ space where projected areas become unrealistically small.

### 3.2 Intensity Behavior with Tilt

When a luminaire is tilted, the intensity distribution rotates with the luminaire. For a viewing angle (γ, φ), the effective angles for intensity lookup become:

Using CIE tilt rotation methodology, the intensity at any viewing angle is sampled from the rotated photometric distribution. For tilt away from the observer (φ = 180°), intensity typically decreases because:

1. The luminaire's main beam is directed away from the observer
2. The observer sees the luminaire from angles that were originally at higher elevations
3. Most luminaire designs have reduced intensity at high elevation angles

### 3.3 Combined Effect Analysis

The DGIP paradox occurs because:

1. **Projected area** decreases geometrically (can approach zero)
2. **Intensity** decreases photometrically (typically to 10-50% of peak)
3. **Area decreases faster** than intensity in critical configurations
4. **DGIP = I/√(A_L)** becomes artificially inflated

## 4. Practical Examples

### 4.1 Example Luminaire Specifications

Consider a typical LED street luminaire:
- Length (L_R): 0.120 m
- Width (L_P): 0.200 m
- Base luminous area: 0.024 m²
- Peak intensity: 8,000 cd at γ = 70°

### 4.2 Scenario 1: Moderate Tilt (10°)

**Configuration:**
- Tilt: 10° toward C0 (φ_0 = 0°)
- Observer: γ = 80°, φ = 180°

**Calculations:**
```
A_L = 0.120 × 0.200 × |sin(10°) × sin(80°) × (-1) + cos(10°) × cos(80°)|
    = 0.024 × |0.174 × 0.985 × (-1) + 0.985 × 0.174|
    = 0.024 × |−0.171 + 0.171|
    = 0.024 × 0.000
    ≈ 0.0001 m² (numerical precision limit)
```

**Intensity:** From tilted photometry, I ≈ 200 cd (low due to being in shadow zone)

**DGIP Calculation:**
```
DGIP = 200 / √(0.0001) = 200 / 0.01 = 20,000
```

**Physical Assessment:**
- Observer sees luminaire edge-on from behind
- Actual visible luminous area: negligible
- Expected glare: minimal to none
- Calculated DGIP: 20,000 (suggesting severe glare)

**Conclusion:** DGIP calculation is meaningless for this configuration.

### 4.3 Scenario 2: High Tilt (20°)

**Configuration:**
- Tilt: 20° toward C0
- Observer: γ = 70°, φ = 180°

**Calculations:**
```
A_L = 0.024 × |sin(20°) × sin(70°) × (-1) + cos(20°) × cos(70°)|
    = 0.024 × |0.342 × 0.940 × (-1) + 0.940 × 0.342|
    = 0.024 × |−0.321 + 0.321|
    = 0.024 × 0.000
    ≈ 0.0001 m²
```

**Intensity:** I ≈ 150 cd

**DGIP:** 150 / √(0.0001) = 15,000

Again, the calculation produces a high DGIP value despite minimal physical glare.

### 4.4 Scenario 3: Forward Viewing (Realistic)

**Configuration:**
- Same luminaire, 20° tilt toward C0
- Observer: γ = 75°, φ = 0° (viewing from tilt direction)

**Calculations:**
```
A_L = 0.024 × |sin(20°) × sin(75°) × (1) + cos(20°) × cos(75°)|
    = 0.024 × |0.342 × 0.966 × 1 + 0.940 × 0.259|
    = 0.024 × |0.330 + 0.243|
    = 0.024 × 0.573
    = 0.0138 m²
```

**Intensity:** I ≈ 6,500 cd (high due to tilt toward observer)

**DGIP:** 6,500 / √(0.0138) = 55,323

This configuration demonstrates meaningful glare assessment: observer sees luminaire face-on with enhanced intensity, large visible luminous area, and high intensity directed toward observer. The calculated DGIP correctly indicates significant glare potential.

## 5. Viewing Distance Impact on DGIP Assessment

### 5.1 Solid Angle Considerations

The DGIP methodology assumes a standardized viewing distance, but real-world applications involve variable observer distances. The solid angle subtended by the luminaire (ω = A_L/D²) affects glare perception more than projected area alone, where D is the viewing distance.

### 5.2 Distance-Dependent Paradox Amplification

At closer viewing distances (D < 3m), even small projected areas can subtend significant solid angles, making geometric exclusions more critical. Conversely, at greater distances (D > 8m), very small projected areas represent negligible visual impact regardless of calculated values.

### 5.3 Practical Distance Ranges

For pedestrian lighting applications:
- **Close range (2-4m)**: Enhanced exclusion criteria necessary due to proximity effects
- **Standard range (4-6m)**: Conventional DGIP methodology applicable with geometric corrections
- **Extended range (>6m)**: Small projected areas represent minimal glare risk

## 6. Reliability Analysis

### 6.1 Validity Regions

Based on the geometric analysis, DGIP calculations are reliable when:

1. **Adequate Projected Area**: A_L > 0.001 m² (CIE research threshold)
2. **Geometric Visibility**: A_L > 2% of base luminous area
3. **Reasonable Viewing Scenarios**: Observer in forward hemisphere relative to tilt

### 6.2 Invalid Regions

DGIP calculations become unreliable when:

1. **Extreme Geometric Configurations**: 
   - High viewing angles (γ > 80°) combined with significant tilt (T > 10°) 
   - Viewing opposite to tilt direction (φ ≈ 180°)

2. **Mathematical Singularities**:
   - Projected area approaches zero due to geometric cancellation
   - T ≈ 90° - γ for φ = 180°

3. **Physical Implausibility**:
   - Luminaire surface not visible to observer
   - Edge-on viewing of tilted surfaces

### 6.3 Measurement Uncertainty Impact

When projected areas become very small, measurement uncertainties in:
- Luminaire dimensions (±1-2 mm typical)
- Tilt angle measurement (±0.5°)
- Photometric angles (±1°)

Can result in projected area variations of ±50-100%, making DGIP calculations meaningless.

## 7. Proposed Solution Framework

## 7. Proposed Solution Framework

### 7.1 Intensity Uplift Validation

The most robust approach to address the DGIP Tilt Paradox is to require that tilted configurations demonstrate genuine intensity improvements over baseline photometered positions. This aligns with the physical intent of the DGIP metric: identifying configurations where concentrated light sources create glare concerns.

**Core Principle**: For any tilted viewing angle (φ, γ) to contribute to maximum DGIP assessment, the tilted intensity must exceed the baseline (untilted) intensity at the same viewing direction:

```
I_tilt(φ, γ) ≥ I_baseline(φ, γ) × (1 + α)
```

Where α represents a noise threshold (typically 5-10%) to account for measurement and interpolation uncertainties.

### 7.2 Multi-Gate Validation System

Implementation requires a comprehensive validation system with multiple criteria:

**Gate 1: Intensity Uplift**
- Relative gain: `I_tilt ≥ I_baseline × (1 + α)`
- Absolute gain: `I_tilt - I_baseline ≥ ΔI_min`
- Suggested defaults: α = 0.07 (7%), ΔI_min = 10 cd

**Gate 2: Signal Floor**
- Minimum intensity: `I_tilt ≥ I_min`
- Dynamic threshold: `I_min = max(40 cd, 0.015 × I_peak)`

**Gate 3: Projected Area Validity**
- Area floor: `A_L ≥ A_min`
- Suggested default: A_min = 0.003 m²

**Gate 4: Forward Hemisphere Focus**
- Viewing constraint: `|φ - φ₀| ≤ 90°`
- Where φ₀ represents the primary road/pedestrian direction (typically C0)

### 7.3 Physical Justification

This approach addresses the fundamental issue where mathematical singularities create artificially high DGIP values. By requiring intensity uplift, the system ensures that:

1. **Genuine Glare Enhancement**: Only configurations that actually increase luminous intensity contribute to maximum DGIP
2. **Physical Meaningfulness**: Results reflect real optical improvements, not geometric artifacts  
3. **Standards Alignment**: Maintains consistency with photometered baseline positions while extending capability
4. **Engineering Soundness**: Prevents "cascading luminance" scenarios where both intensity and area decrease, creating mathematical but not physical glare concerns

### 7.4 Implementation Algorithm

```javascript
// Validation function for tilted DGIP assessment
function validateDGIPCandidate(phi, gamma, tiltAngle, phi0) {
    const I_tilt = tiltedSampler.sample(phi, gamma);
    const I_baseline = baselineSampler.sample(phi, gamma); // untilted
    const A_L = calculateProjectedArea(phi, gamma, tiltAngle, L_R, L_P);
    
    // Configuration parameters
    const alpha = 0.07;           // 7% uplift threshold
    const dI_min = 10;           // 10 cd minimum gain
    const I_min = Math.max(40, 0.015 * I_peak); // Dynamic signal floor
    const A_min = 0.003;         // 0.003 m² area threshold
    
    // Multi-gate validation
    const intensityUplift = (I_tilt >= I_baseline * (1 + alpha)) && 
                           ((I_tilt - I_baseline) >= dI_min);
    const signalFloor = I_tilt >= I_min;
    const areaValidity = A_L >= A_min;
    const forwardHemisphere = Math.abs(phi - phi0) <= 90;
    
    const isValid = intensityUplift && signalFloor && areaValidity && forwardHemisphere;
    
    return {
        valid: isValid,
        dgip: I_tilt / Math.sqrt(A_L),
        reason: isValid ? "Valid" : getExclusionReason(...)
    };
}
```

### 7.5 Dual Reporting Strategy

Maintain transparency while ensuring reliability:

**Valid Maximum DGIP**: Highest DGIP value meeting all validation criteria - used for compliance assessment
**Absolute Maximum DGIP**: Highest calculated value regardless of validation - logged for transparency and analysis

### 7.6 Documentation Requirements

All DGIP assessments for tilted luminaires should document:

1. **Validation Parameters**: Intensity uplift threshold (α), minimum gains (ΔI_min), area floor (A_min)
2. **Tilt Configuration**: Angle, direction, and hemisphere constraints applied
3. **Excluded Angles**: Which viewing angles were excluded and specific reasons
4. **Dual Results**: Both valid maximum and absolute maximum DGIP values
5. **Physical Justification**: Engineering rationale for validation criteria and exclusions
6. **Baseline Comparison**: Documentation of intensity improvements over photometered positions

## 8. Case Study: Real-World Application

### 8.1 Project Context

Consider a pedestrian pathway lighting project with:
- LED luminaires: 0.100 m × 0.150 m luminous area
- Mounting height: 4.5 m
- Forward tilt: 15° to improve path illumination
- Required compliance: AS/NZS 1158.3.1:2020 Category P

### 8.2 Enhanced Assessment with Intensity Validation

Applying the intensity uplift validation system:

**Step 1: Baseline Comparison**
For each evaluation angle, compare tilted vs untilted intensity:
- At γ = 82°, φ = 175°: I_tilt = 180 cd, I_baseline = 220 cd
- Intensity ratio: 180/220 = 0.82 (fails uplift requirement)
- Result: Excluded from valid maximum DGIP

**Step 2: Forward Hemisphere Focus**  
- Exclude rear viewing angles (135° < φ < 225°) entirely
- Focus assessment on forward approaches where pedestrians encounter luminaire

**Step 3: Valid Maximum Identification**
Revised maximum occurs at:
- γ = 78°, φ = 45° (forward viewing angle)
- I_tilt = 2,200 cd, I_baseline = 1,950 cd  
- Intensity uplift: 2,200/1,950 = 1.13 (passes 7% threshold)
- A_L = 0.0089 m² (passes area threshold)
- DGIP_valid_max = 2,200 / √(0.0089) = 23,318

### 8.3 Results and Validation

**Absolute Maximum DGIP**: 10,392 (at γ = 82°, φ = 175°) - logged for transparency  
**Valid Maximum DGIP**: 23,318 (at γ = 78°, φ = 45°) - used for compliance assessment

The intensity validation approach eliminates the paradoxical result where mathematical singularities created artificial glare metrics, while preserving legitimate high-intensity configurations that represent genuine design concerns.

### 8.4 Physical Validation

The intensity uplift approach aligns with physical expectations:
- Observer approaches luminaire from forward angles with enhanced visibility
- Tilt genuinely increases intensity toward pedestrian approaches  
- Valid DGIP reflects actual optical improvements, not geometric artifacts
- Results provide meaningful glare assessment for design evaluation

This methodology ensures that high DGIP values represent genuine engineering concerns rather than mathematical singularities, while maintaining full transparency through dual reporting of both absolute and valid maximum values.

## 9. Comparison with International Practices

### 9.1 European Approaches

European standards (EN 13201 series) focus primarily on untilted installations, but emerging guidance suggests:
- Exclusion of viewing angles that produce unrealistic assessment scenarios
- Emphasis on pedestrian movement patterns in glare evaluation
- Recognition that extreme geometric configurations may not represent practical concerns

### 9.2 North American Practices

IES (Illuminating Engineering Society) guidance acknowledges:
- Limitations of simplified glare metrics in complex geometric scenarios
- Need for engineering judgment in applying calculation methods
- Importance of relating calculated values to actual visual experience

### 9.3 CIE Recommendations

Current CIE work on outdoor glare assessment recognizes:
- Challenges in extending indoor glare metrics to outdoor applications
- Need for robust calculation methods that avoid mathematical artifacts
- Importance of practical validity in assessment procedures

## 10. Future Research Directions

### 10.1 Enhanced Glare Metrics

Development of glare assessment methods that:
- Account for luminaire orientation and visibility
- Incorporate spatial uniformity of luminance distributions  
- Consider temporal and adaptive effects in outdoor environments

### 10.2 Validation Studies

Field studies comparing:
- Calculated DGIP values for tilted installations
- Subjective glare assessments from pedestrians
- Correlation between geometric exclusions and actual glare perception

### 10.3 Standardization Improvements

Potential revisions to AS/NZS 1158.3.1 could include:
- Explicit guidance for tilted luminaire assessment
- Standard exclusion criteria for geometric edge cases
- Documentation requirements for non-standard configurations

## 11. Conclusions

### 11.1 Summary of Findings

This technical analysis demonstrates that:

1. **The DGIP Tilt Paradox is Real**: Geometrically correct calculations can produce physically meaningless results when applied to tilted luminaires viewed from specific angles.

2. **Mathematical Singularities Exist**: Configurations where projected area approaches zero while intensity remains finite create artificial DGIP inflation.

3. **Physical Reality Diverges from Calculation**: High DGIP values can occur for scenarios where actual glare perception is minimal or zero.

4. **Geometric Exclusions are Necessary**: Reliable DGIP assessment for tilted luminaires requires systematic exclusion of unrealistic viewing scenarios.

### 11.2 Recommended Practice

For DGIP assessment of tilted luminaires:

**Primary Recommendation**: Reduce evaluation scope to realistic pedestrian viewing scenarios, focusing on the forward hemisphere relative to typical pedestrian movement patterns.

**Technical Implementation**:
1. Apply geometric validity checks to exclude projected areas below reliability thresholds
2. Exclude viewing angles that represent unrealistic pedestrian scenarios  
3. Document all exclusions with physical and mathematical justification
4. Verify results align with expected glare perception

**Standards Alignment**: These practices extend AS/NZS 1158.3.1:2020 methodology to tilted applications while maintaining the standard's intent of realistic glare assessment.

### 10.3 Engineering Significance

The DGIP Tilt Paradox highlights the importance of:
- Understanding the physical basis of calculation methods
- Recognizing limitations when extending methodologies beyond original scope
- Applying engineering judgment to ensure meaningful results
- Balancing mathematical rigor with practical applicability

### 10.4 Final Statement

Where tilt is applied to luminaires, DGIP assessment under consideration should reduce evaluation scope and close off calculations in directions opposite to realistic pedestrian viewing patterns, provided that photometric data is correctly oriented toward real-world C0 reference directions. This approach ensures that calculated DGIP values represent actual pedestrian glare experience rather than mathematical artifacts of extreme geometric configurations.

The methodology presented in this document provides a technically sound framework for reliable DGIP assessment in tilted luminaire applications, maintaining compliance with AS/NZS 1158.3.1:2020 intent while avoiding the pitfalls of the tilt paradox.

---

*Document Version: 1.0*  
*Date: September 24, 2025*  
*Classification: Technical Analysis*  
*Status: For Review and Implementation*