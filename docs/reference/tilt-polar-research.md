# The Impact of Luminaire Tilt on Polar Intensity Diagrams and Rendering Methods

## Abstract

This paper explores the effect of tilting a luminaire on its candela distribution and the resulting polar intensity diagram. It examines the standard calculation method for determining effective vertical angles and discusses the challenges and approaches for visualizing this transformed data, particularly focusing on methods that avoid interpolation of the original candela values, as required for certain compliance evaluation workflows.

---

## 1. Introduction

Understanding the performance of luminaires in their installed orientation is critical for accurate lighting design and compliance verification. While photometric data is typically measured with the luminaire in a standard horizontal (0° tilt) position, real-world installations often involve tilting the luminaire upwards or downwards. This tilt significantly alters the direction and perceived intensity of light emission relative to the ground plane. Polar intensity diagrams are a standard tool for visualizing the light distribution in a specific vertical plane. However, representing the three-dimensional shift caused by tilt onto a two-dimensional polar plot presents challenges, especially when adhering to constraints like avoiding data interpolation.

---

## 2. Background: Candela Data and Polar Diagrams

Standard photometric files, such as those in the IESNA LM-63 format, store luminous intensity (candela) values measured at discrete vertical angles (V) and horizontal angles (H). A polar diagram typically visualizes the intensity distribution within a single vertical plane by plotting candela values as radii at their corresponding vertical angles. Common planes shown are the C0-C180 plane (representing distribution along the luminaire's primary axis, H=0° and H=180°) and the C90-C270 plane (representing distribution perpendicular to the primary axis, H=90° and H=270°). These diagrams provide a quick visual assessment of beam shape, peak intensity direction, and potential for glare or upward light.

---

## 3. The Effect of Tilt

When a luminaire is tilted by an angle `T` (typically defined relative to the horizontal plane, with positive tilt being upward), the direction corresponding to each measured candela value `(V, H)` shifts relative to the original coordinate system. The primary effect relevant to vertical plane diagrams is the change in the *effective* vertical angle (`V_eff`) for a given intensity measurement.

The standard formula to calculate the effective vertical angle, assuming the tilt `T` occurs along the C0 axis (H=0°), is:

```
V_eff = V - T × cos(H)
```

Where:
- `V_eff` is the effective vertical angle relative to the original (untilted) nadir.
- `V` is the original vertical angle measurement from the IES file.
- `T` is the tilt angle (positive for upward tilt).
- `H` is the horizontal angle measurement from the IES file.

This formula shows that the adjustment to the vertical angle depends on the horizontal angle `H`. The maximum adjustment occurs along the axis of tilt (`cos(0°) = 1` or `cos(180°) = -1`), and no adjustment occurs perpendicular to the tilt axis (`cos(90°) = 0` or `cos(270°) = 0`). This geometric shift means the peak intensity direction changes, and the overall shape of the distribution relative to the ground is altered.

---

## 4. Representing Tilted Data on Polar Diagrams (Without Interpolation)

Visualizing this tilted distribution on a standard polar diagram requires deciding which transformed data to plot. The constraint of *not interpolating* candela values adds complexity.

### 4.1 Challenge

A single `V_eff` calculated using the formula will likely not correspond exactly to one of the discrete vertical angles `V` at which candela values were measured in the IES file. Interpolating between measured candela values to find the intensity at the exact `V_eff` is often discouraged in compliance contexts as it introduces assumptions about the light distribution between measured points.

### 4.2 Nearest Angle Method

The required approach is to find the *closest measured vertical angle* (`V_measured`) in the original IES data to the calculated `V_eff`. The candela value measured at `(V_measured, H)` is then used, but it is plotted on the polar diagram at the *original* vertical angle `V` from which `V_eff` was derived (or sometimes at `V_eff` itself, depending on convention – plotting at `V` is common to show the *source* of the intensity).

**Algorithm:**
- For a given `(V, H)` and tilt `T`, calculate `V_eff`.
- Iterate through the `verticalAngles` array from the IES data and find the index `v_idx` where `abs(verticalAngles[v_idx] - V_eff)` is minimized.
- The candela value to use is `candelaValues[h_idx][v_idx]`.
- This method introduces a small error, as the intensity used is not precisely at `V_eff`. The magnitude of this error depends on the angular resolution of the IES data (e.g., 1°, 2.5°, 5° steps). Sparse data leads to larger potential errors.

### 4.3 Choosing the Plane

Since tilt affects each horizontal angle `H` differently, a standard C0-C180 polar plot based only on the H=0° data doesn't fully represent the tilted performance. Common approaches include:

- **Plotting Transformed C0/C90:** Apply the tilt transformation (`V_eff` calculation and nearest angle intensity lookup) specifically for the H=0° and H=90° data sets. Plot these transformed distributions on the polar diagram, labelled appropriately (e.g., "Tilted C0-C180"). This shows how these specific reference planes are affected.
- **Plotting Max Intensity Plane:** Determine the `(V, H)` combination that yields the maximum intensity *after* applying the tilt transformation and nearest angle lookup across *all* measured angles. Plot the vertical plane corresponding to this specific `H`. This highlights the peak intensity direction in the tilted state. (This is often more complex to implement).

---

## 5. Implementation Considerations (Nearest Angle Method)

**Data Structure:** The input requires the parsed IES data (`verticalAngles`, `horizontalAngles`, `candelaValues`) and the `tiltAngle`.

**Core Logic:**
1. Select the horizontal plane(s) to display (e.g., H=0° and H=90°).
2. For each selected horizontal angle `H`:
    - Initialize an array for plot points `[{angle: V, intensity: candela}, ...]`.
    - Iterate through each original vertical angle `V` (e.g., 0° to 90° or 180°).
    - Calculate `V_eff = V - tiltAngle × cos(H)`.
    - Find the index `v_idx` of the closest angle in `verticalAngles` to `V_eff`.
    - Retrieve `candela = candelaValues[h_idx][v_idx]`.
    - Add `{angle: V, intensity: candela}` to the plot data.
3. Draw the polar diagram using the plot data for each plane.

**Scaling:** The maximum candela value used for scaling the diagram should be consistent (either the overall max from the file or the max after tilt, depending on the application).

---

## 6. Conclusion

Tilting a luminaire has a significant impact on its photometric performance and the resulting polar intensity diagram. The geometric transformation of the intensity distribution must be carefully accounted for, especially in compliance and design applications. When interpolation is not permitted, the nearest angle method provides a practical, if imperfect, solution for visualizing the tilted distribution. The choice of which plane(s) to display and how to handle scaling are important considerations for accurate and meaningful representation.

---

## 7. References

- IESNA LM-63-2002: Approved Method for Photometric Testing of Luminaires
- CIE 140:2000: Road Lighting Calculations
- AS/NZS 1158.3.1:2020: Lighting for roads and public spaces – Pedestrian area (Category P) lighting – Performance and design requirements
- [IES File Format Documentation](https://www.ies.org/standards/approved-methods/)
- [CIE S 017/E:2011 ILV: International Lighting Vocabulary](https://cie.co.at/publications/ilv-international-lighting-vocabulary)
