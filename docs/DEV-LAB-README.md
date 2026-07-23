# Development Lab - Experimental Features

## Overview

The Development Lab is a **separate, isolated environment** for testing experimental UI features and visualizations without affecting the production application.

**⚠️ DEPLOYMENT NOTE:** This application runs in Docker. Use `start.bat` to launch the server.

## Quick Start

1. **Launch the application:**
   ```bash
   start.bat
   ```
   This will rebuild and start the Docker container on port 8090.

2. **Access the Dev Lab:**
   - Navigate to `http://localhost:8090/dev`
   - OR click the "🧪 Dev Lab" button in the main app

## Access

- **Main Application**: `http://localhost:8090/`
- **Development Lab**: `http://localhost:8090/dev`
- **Dev Access Page**: `http://localhost:8090/dev-access`

## Features

### 1. Iso-Contour Plots Tab
- **Iso-Candela Plot**: Polar intensity distribution with contour lines
  - Adjustable tilt angle
  - Configurable contour levels (5, 9, or 15 levels)
  - Color-coded intensity regions
  - Interactive legend

- **Iso-Illuminance Plot**: Surface illuminance distribution
  - Adjustable mounting height
  - Configurable grid size and resolution
  - Heatmap visualization
  - Photometric calculations using inverse square law

### 2. Candela Heatmap Tab ⭐ NEW
- **Interactive candela table** with experimental heatmap coloring
  - Full grid display (γ vertical angles × C horizontal angles)
  - **Heatmap color schemes:**
    - Thermal (Blue→Cyan→Green→Yellow→Red)
    - Viridis (Purple→Blue→Teal→Green→Yellow)
    - Grayscale (Black→White)
    - Spectral (Red→Orange→Yellow→Green→Blue)
  - **Adjustable intensity slider** (0-100%)
  - Toggle heatmap on/off for plain numerical view
  - Tilt angle support with live updates
  - **Sticky headers** for easy navigation in large tables
  - **Statistics display**: Min, Max, Avg intensity, Grid dimensions
  - **Hover tooltips** showing C angle, γ angle, and intensity value
  - Automatic text color adjustment (white on dark, black on light)

### 3. LCS / BUG Rating Tab ⭐ NEW - IESNA TM-15
- **Complete Luminaire Classification System** calculator
  - **BUG Rating**: B0-B5, U0-U5, G0-G5 classifications
  - **10 Zonal Lumens**: FL, FM, FH, FVH, BL, BM, BH, BVH, UL, UH
  - **IES Road Classification**: Type I-V lateral distribution
  - **Longitudinal Classification**: Very Short → Very Long
  - **Numerical integration** over solid angles (4π steradians)
  - **Bilinear interpolation** for accurate zonal calculations
  - **Tilt support**: Calculate BUG rating at installation angle
  - **Export functionality**: Download full LCS report as text
  - **Additional metrics**:
    - Total luminaire lumens (calculated)
    - Downward/upward lumens breakdown
    - UWLR (Upward Waste Light Ratio)
    - Downward efficiency percentage
    - Maximum candela location (C, γ coordinates)
  - Professional report formatting
  - Compliance with IESNA TM-15-11 standard

### 4. Data Explorer Tab
- Raw IES data inspector
- View parsed data structures
- Examine candela grid dimensions
- Review luminaire metadata and keywords

### 4. Grid Visualizer Tab ⭐ NEW - 3D PHOTOMETRIC SOLID
- **Interactive 3D intensity distribution** (photometric solid)
  - WebGL-based rendering using Three.js
  - **Spherical surface**: Distance from center = intensity magnitude
  - **Vertex coloring**: 4 color schemes (Thermal, Viridis, Spectral, Rainbow)
  - **Adjustable scale factor** (1-10x) for visualization clarity
  - **Tilt support**: Apply CIE tilt transformations in 3D
  - **Wireframe mode**: Toggle between solid and wireframe view
  - **Orbit controls**: 
    - Left-click + drag = Rotate view
    - Right-click + drag = Pan camera
    - Scroll wheel = Zoom in/out
  - **Axes helper**: XYZ coordinate system visualization
  - **Grid reference**: Horizontal plane grid
  - **Real-time statistics**: Max intensity location and value
  - **Reset camera** button for default view
  - Smooth lighting with ambient + directional sources
  - Anti-aliased rendering for professional quality
  - **STL Export** ⭐ NEW: Download model for 3D printing
    - Binary STL format
    - Watertight manifold geometry
    - ~250-500 KB file size
    - Ready for any slicer (Cura, PrusaSlicer, etc.)
    - Filename includes tilt angle and scale factor

### 5. Playground Tab
- JavaScript code sandbox
- Direct access to:
  - `state` - Global application state
  - `CandelaGrid` - Grid class
  - `TiltedCandelaGrid` - Tilted grid wrapper
  - `reaimCandela()` - Tilt function
  - `devState` - Development lab state
- Real-time code execution
- Console output capture

## File Structure

```
public/
├── dev.html              # Development lab HTML page
├── dev-access.html       # Access portal page
├── css/
│   └── dev.css          # Dev lab specific styles
└── js/
    └── dev.js           # Dev lab main script (imports production modules)
```

## Architecture

### Module Imports
The dev lab **reuses existing production modules**:
- `modules/globals.js` - State management
- `modules/iesParser.js` - IES file parsing
- `modules/tiltCalculations.js` - Candela grid & interpolation
- `modules/fileOperations.js` - File loading

### Data Flow
```
IES File → parseIESFile() → state.originalCandelaGrid
                              ↓
                         devState.currentGrid
                              ↓
                    reaimCandela({tiltDeg})
                              ↓
                      devState.tiltedGrid
                              ↓
                  Iso-Contour Generation
```

## Current Implementation Status

### ✅ Implemented
- Development lab page structure
- File loading (from stored files or upload)
- Dark mode support
- Tab navigation
- **Iso-candela plot** (radial sweep contour algorithm)
- **Iso-illuminance plot** (surface heatmap)
- **Candela table heatmap** (4 color schemes, intensity slider)
- **3D photometric solid** (Three.js WebGL rendering)
- **LCS / BUG Rating calculator** (IESNA TM-15 compliant)
- Data explorer
- Playground sandbox

### 🚧 In Progress
- Enhanced contour smoothing (current: radial sweep)
- Marching squares algorithm (future optimization)
- 3D surface texture mapping
- OBJ/GLTF export (color-embedded formats)

### 📋 Planned
- Export plots to PNG/SVG (screenshot capture)
- Animation: Tilt sweep (0-90° rotation)
- Comparison mode: Overlay multiple luminaires
- VR/AR support for immersive viewing
- Custom camera presets (top, side, front views)
- ASCII STL export option
- Hollowed STL for material savings
- Auto-generate display base platform

## Usage Instructions

### 1. Load an IES File
```
1. Navigate to http://localhost:8090/dev
2. Select a stored file OR click "Choose IES File"
3. Status will show "✓ Loaded: filename.ies"
```

### 2. Generate Iso-Candela Plot
```
1. Set tilt angle (e.g., 0°)
2. Choose contour levels (9 recommended)
3. Click "Generate Plot"
4. View color-coded intensity contours
```

### 3. Generate Iso-Illuminance Plot
```
1. Ensure iso-candela plot is generated first
2. Set mounting height (e.g., 8.0m)
3. Set grid size (e.g., 20m)
4. Choose resolution (Medium: 0.25m recommended)
5. Click "Generate Plot"
6. View heatmap of surface illuminance
```

### 4. Explore Data
```
1. Switch to "Data Explorer" tab
2. View parsed IES data in JSON format
3. Inspect grid dimensions and metadata
```

### 5. Experiment in Playground
```javascript
// Example: Find max intensity
let maxI = 0;
for (let C = 0; C < 360; C += 5) {
  for (let G = 0; G <= 180; G += 5) {
    const I = devState.currentGrid.sampleBilinear(C, G);
    if (I > maxI) maxI = I;
  }
}
console.log('Max intensity:', maxI, 'cd');
```

## Known Issues

### Contour Algorithm
- **Current**: Naive point sampling (may miss fine details)
- **Solution**: Implement marching squares algorithm
- **Priority**: HIGH

### Pole Singularity
- **Issue**: C-angle undefined at G=0° and G=180°
- **Impact**: Contour discontinuities near nadir/zenith
- **Solution**: Average all C-planes at poles
- **Priority**: MEDIUM

### Performance
- **Issue**: High-resolution iso-illuminance is slow
- **Impact**: 0.1m resolution may take several seconds
- **Solution**: Web Workers for background calculation
- **Priority**: LOW

## Safety Features

### Isolation from Production
- ✅ Separate HTML/CSS/JS files
- ✅ Independent route (`/dev`)
- ✅ No modifications to production modules
- ✅ Import-only access to shared code
- ✅ Warning banner on dev page

### Data Safety
- ✅ Uses read-only imports from production state
- ✅ Separate `devState` for experimental data
- ✅ No writes to `state.specRows` or `state.categoryPRows`

## Development Workflow

### Adding New Features
1. Add tab to `dev.html`
2. Create initialization function in `dev.js`
3. Implement feature using existing modules
4. Test thoroughly in dev lab
5. When stable, migrate to production if needed

### Debugging
```javascript
// Access dev lab state from browser console
window.devLab.state          // Current dev state
window.devLab.globalState    // Production state (read-only)
window.devLab.CandelaGrid    // Grid class
```

## Next Steps

### Short Term
1. Implement marching squares contour algorithm
2. Add pole averaging for smooth nadir/zenith
3. Improve contour line rendering quality
4. Add contour labels with intensity values

### Medium Term
1. Integrate d3-contour library
2. Add export functionality (PNG/SVG)
3. Implement 3D surface visualization
4. Add luminaire comparison mode

### Long Term
1. Consider migrating stable features to main app
2. Add automated testing for visualizations
3. Create user documentation with screenshots
4. Optimize performance for large datasets

## Contact

For questions or issues with the development lab, please document in this README or create issue notes.

---

**Last Updated**: 2025-01-XX
**Status**: EXPERIMENTAL - USE AT YOUR OWN RISK
