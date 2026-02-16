# Getting Started

A complete walkthrough of the IES Compliance Tool — from loading your first photometric file to generating a full compliance report for an entire project.

---

## Table of Contents

1. [Overview](#overview)
2. [Installation](#installation)
3. [Loading a File](#loading-a-file)
4. [Tab-by-Tab Walkthrough](#tab-by-tab-walkthrough)
   - [IES File Viewer](#ies-file-viewer)
   - [IES File Compliance Checker](#ies-file-compliance-checker)
   - [Control of Glare & UWL LTPs](#control-of-glare--uwl-ltps)
   - [Category P LTPs](#category-p-ltps)
   - [Methodology](#methodology)
5. [Key Concepts](#key-concepts)
   - [Understanding Tilt](#understanding-tilt)
   - [DGIP Explained](#dgip-explained)
   - [LLI Explained](#lli-explained)
   - [UWLR Explained](#uwlr-explained)
   - [Luminous Area & Projected Area](#luminous-area--projected-area)
6. [Saving & Loading Files](#saving--loading-files)
7. [Tips & Troubleshooting](#tips--troubleshooting)

---

## Overview

The IES Compliance Tool evaluates outdoor luminaire photometric data against **AS/NZS 1158.3.1:2020** — the Australian/New Zealand standard for pedestrian area (Category P) lighting.

It checks three key compliance parameters:

| Parameter | What It Measures | Standard Reference |
|-----------|-----------------|-------------------|
| **DGIP** | Discomfort Glare Index for Pedestrians | Section 3.9 |
| **LLI** | Limitation of Luminous Intensity at high angles | Section 3.8 |
| **UWLR** | Upward Waste Light Ratio (light pollution) | Section 3.10 |

The tool reads standard **IES LM-63-2002** photometric files (and EULUMDAT/LDT files), applies real-world installation tilt, and produces instant pass/fail results with full calculation transparency.

> **Important:** This tool aids compliance evaluation but does not replace the standard itself. Always read results in conjunction with AS/NZS 1158.3.1:2020.

---

## Installation

See the [README](../README.md) for full installation instructions. The short version:

```bash
npm install
cp .env.example .env          # Linux/macOS
# copy .env.example .env      # Windows CMD
# then edit .env and set API_KEY
npm start              # → http://localhost:8090
```

Or with Docker:
```bash
docker compose up -d   # → http://localhost:8090
```

---

## Loading a File

There are two ways to load photometric data:

### Upload from Your Computer
1. In the **IES File Viewer** tab, click the **Choose IES/LDT File** button.
2. Select an `.ies` or `.ldt` file from your computer.
3. The file is parsed immediately — luminaire metadata, candela table, and polar diagram all populate automatically.

### Load a Previously Saved File
1. Use the **Select Saved File** dropdown at the top of the IES File Viewer.
2. Choose from files you have previously saved to the server.
3. The stored data is loaded and the interface populates.

---

## Tab-by-Tab Walkthrough

### IES File Viewer

This is the main workspace for inspecting photometric data.

#### IES File Details
Displays all IES keyword data extracted from the file:
- Left column: `[TEST]`, `[TESTLAB]`, `[TESTDATE]`, `[ISSUEDATE]`, `[NEARFIELD]`, `[LAMPPOSITION]`, `[OTHER]`, `[MANUFAC]`, `[LAMP]`
- Right column: Number of lamps, lumens per lamp, candela multiplier, vertical/horizontal angle counts, photometric type, units type, luminaire dimensions (Width/LP, Length/LR, Height), ballast factor, input watts

#### Polar Diagram
Renders a polar intensity distribution chart from the loaded candela data. This visual shows the luminaire's light output pattern across all angles.

#### Candela Table
A full matrix of candela (cd) values organised by:
- **Columns** = Horizontal angles (C-planes): C0°, C15°, C30°, ... C345°
- **Rows** = Vertical angles (gamma): 0°, 5°, 10°, ... 180°

**Controls:**
| Control | What It Does |
|---------|-------------|
| **Tilt angle** | Applies CIE-style spherical rotation to the entire candela grid. Positive = upward, negative = downward. |
| **Realign C0 +90°** | Rotates horizontal angles by 90° clockwise. Use when C0 isn't aligned to the road axis. |
| **Band toggle** | Highlights DGIP (65°–85°), LLI (80°–90°), or no band in the table. |

**Visual cues:**
- Maximum candela value in each row is highlighted.
- Active band is colour-coded.

#### File Operations
| Button | Action |
|--------|--------|
| **Save Changes** | Save current data to the server (enter a filename first) |
| **Delete File** | Remove a saved file |
| **Clear File** | Reset the interface and unload current file |
| **Export IES** | Download the modified (tilted/rotated) data as a new IES file |

---

### IES File Compliance Checker

Performs the actual compliance calculations using data from the Viewer tab.

#### Quick Compliance Check
1. Load an IES file in the Viewer tab.
2. Switch to the **Compliance Checker** tab.
3. Set the **Tilt Angle** to match your real installation.
4. Select **Mounting Height** (below 6m or 6m and above).
5. Choose **Luminaire Application** and **Light Source Type** for UWLR.
6. Results appear instantly.

#### DGIP Section
Shows:
1. **Main result** — DGI Value vs. Maximum Allowed vs. Compliance Status
2. **Standard Luminous Area** — Base LR × LP calculation
3. **Tilt-Adjusted Projected Area** — How the area changes at 65° and 85° with tilt
4. **Values at DGIP Maximum** — The exact C angle, gamma angle, intensity, and projected area producing worst-case DGIP
5. **Intensity Validation Summary** — Valid vs. absolute maximum DGIP (shown when tilt ≠ 0)

**DGIP limits** (application and mounting-height dependent):

| Application | DG Class | Below 6 m | 6 m and above |
|-------------|----------|-----------|---------------|
| PA, LATM | DG Class 1 | ≤ 42,000 | ≤ 50,000 |
| PR, PP | DG Class 2 | ≤ 35,000 | ≤ 40,000 |

#### LLI Section
| Range | ≤ 4,000 lm | > 4,000 lm |
|-------|-----------|-----------|
| 80° to <90° | Max 720 cd | Max 180 cd/klm |
| At 90° | Max 300 cd | Max 80 cd/klm |
> **LATM override:** For LATM applications, the 80–90° limit is the higher of **2,700 cd** (absolute floor) and the flux-based limit (180 cd/klm).
#### UWLR Section
Shows calculated percentage, allowed percentage, and compliance status. Controls for application type (PA/PR/LATM) and source type (SSL/Non-SSL).

#### Calculation Details
Expandable section with step-by-step calculation logs for auditing.

---

### Control of Glare & UWL LTPs

A **multi-row evaluation table** for documenting multiple luminaires across a project. Each row represents a different luminaire or mounting configuration.

Key columns: Item No., Make/Model, Symbol, Quantity, Luminous Flux, Mounting Height, Tilt, DGIP (calculated vs. max), LLI at 80°–90° and 90° (vs. limits), UWLR (actual vs. limit).

Click **Add Row** to add entries. Compliance cells auto-calculate.

---

### Category P LTPs

Evaluates entire Category P installations against Tables 2.1–2.5 and 3.1–3.2.

Covers:
- Road/pathway classification and subcategory selection (PR, PA)
- Selection criteria (vehicle movements, pedestrian activity, fear of crime, amenity)
- Maintenance factor calculation (LDD × LLD)
- Light technical parameters (average horizontal illuminance, point illuminance, uniformity, vertical illuminance)

Click **Add Row** for different areas or road segments.

---

### Methodology

Four nested reference tabs:

| Tab | Content |
|-----|---------|
| **Luminous Area (DGIP)** | Projected area geometry including tilt |
| **DGIP** | Formula derivation, angle conventions, worked examples |
| **LLI** | Intensity limit rules, flux scaling, tilt-adjusted angle mapping |
| **UWLR** | Flux integration method and regulatory thresholds |

---

## Key Concepts

### Understanding Tilt

Tilt represents the angle at which a luminaire is physically mounted. This is one of the most important parameters for compliance.

- **Positive tilt** = luminaire aimed upward
- **Negative tilt** = luminaire aimed downward
- **0° tilt** = photometrically tested position

When tilt is applied, the tool performs a **CIE-style spherical rotation** of the entire candela distribution:
1. Every (C, gamma) direction is rotated in 3D space.
2. Intensity at each new direction is interpolated from the original grid.
3. A complete new candela grid reflects the real-world distribution.

> **Always set the tilt angle to match the actual installation.** Results are only meaningful with the correct tilt.

### DGIP Explained

Discomfort Glare Index for Pedestrians — quantifies visual discomfort:

$$DGIP = \frac{I}{\sqrt{A_L}}$$

Where:
- $I$ = luminous intensity (cd) at the worst-case angle in the 65°–85° gamma range
- $A_L$ = projected luminous area (m²) at that angle

**Key points:**
- Driven by the **ratio** of intensity to apparent luminaire size
- A small, bright luminaire is more glaring than a large, dim one at the same total flux
- Projected area changes with tilt:
  $A_L = LR \times LP \times |\sin(T)\sin(\gamma)\cos(\varphi - \varphi_0) + \cos(T)\cos(\gamma)|$
- The tool finds the C/gamma combination producing **maximum DGIP** and checks against the limit

### LLI Explained

Prevents excessive light at near-horizontal angles.

**For luminaires ≤ 4,000 lm:**
- 80° to <90°: Max **720 cd**
- At 90°: Max **300 cd**

**For luminaires > 4,000 lm:**
- 80° to <90°: Max **180 cd per 1,000 lm**
- At 90°: Max **80 cd per 1,000 lm**

**LATM override:** For LATM applications, the 80–90° limit is the higher of **2,700 cd** (absolute floor) and the flux-based limit.

With tilt, measurement angles shift — e.g., with 10° upward tilt, original 80° becomes 70° in tilted frame.

### UWLR Explained

Measures fraction of output emitted above horizontal:

$$UWLR = \frac{\Phi_{up}}{\Phi_{total}} \times 100\%$$

Calculated by integrating candela distribution over the upper hemisphere (gamma > 90°).

| Application | SSL | Non-SSL |
|-------------|-----|---------|
| PR (local roads) | ≤ 1% | ≤ 4% |
| PA (public activity) | ≤ 3% | ≤ 5% |
| LATM (roundabouts, car parks) | ≤ 1% | ≤ 4% |

### Luminous Area & Projected Area

- **LR** = luminaire length (road-side dimension)
- **LP** = luminaire width (perpendicular-to-road)
- **Projected area** = what an observer sees from a particular angle

At nadir (gamma = 0°): $A_L = LR \times LP$ (full area visible).
As viewing angle increases toward horizontal, projected area decreases.

> **Important:** Verify LR and LP values are dimensionally accurate in your IES file. Incorrect dimensions directly affect DGIP results.

---

## Saving & Loading Files

| Action | How |
|--------|-----|
| **Save** | Enter filename → click Save Changes. The `.md` extension is added automatically. |
| **Load** | Select from the "Saved File" dropdown in either tab. |
| **Delete** | Select file → click Delete File. |
| **Export** | Click Export IES to download modified photometric data as a new IES file. |

---

## Tips & Troubleshooting

### Tips
- **Collapse cards** you're not using to keep the interface clean.
- **Band toggle** lets you quickly switch between highlighting DGIP and LLI angle ranges in the candela table.
- Tilt inputs accept **decimal values** (e.g., 2.5°) and both positive/negative.
- Changes to tilt are **synchronised** between the Viewer and Compliance Checker tabs.
- Use **Dark Mode** (top-right button) for extended sessions.

### Common Issues

| Problem | Solution |
|---------|----------|
| "Invalid IES file: Missing IESNA identifier" | File must be IES **LM-63-2002** format. Older versions not supported. |
| "Unsupported IES file version" | Convert to LM-63-2002 using your photometric software. |
| Unexpected candela values after tilt | Expected — the tool uses proper 3D spherical rotation, not simple row shifting. |
| DGIP seems too high/low | Check tilt angle, LR/LP dimensions, and mounting height setting. |
| File won't save (401 error) | Set `API_KEY` in your `.env` file. |
| App won't start | Verify Node.js 20+ (`node --version`), run `npm install`, check port 8090 is free. |

---

*For developer documentation, see the [README](../README.md) and [docs/development/](development/) folder.*
