# 3D Photometric Solid - Quick Start Guide

## Overview

The 3D Photometric Solid visualizer creates an interactive WebGL rendering of your IES file's intensity distribution as a three-dimensional surface.

## What You'll See

**Photometric Solid:**
- 3D surface where distance from center = intensity magnitude
- Color-coded by intensity (hot = high, cold = low)
- Rotatable, zoomable, interactive view
- Shows complete 360° × 180° intensity distribution

## How to Use

### 1. Start the App
```bash
start.bat
```

### 2. Access Dev Lab
```
http://localhost:8090/dev
```

### 3. Load IES File
- Click "Select Saved File" → Choose file
- OR click "Choose IES File" → Upload new file

### 4. Generate 3D View
1. Click **"Grid Visualizer"** tab
2. Set parameters:
   - **Tilt Angle**: 0° (or match installation tilt)
   - **Scale Factor**: 5x (adjust for visibility)
   - **Color Scheme**: Thermal (recommended)
   - ☐ Wireframe (off for solid view)
   - ☑ Show Axes (on for orientation)
3. Click **"Generate 3D View"**

### 5. Interact with 3D Model
- **Rotate**: Left-click + drag
- **Pan**: Right-click + drag
- **Zoom**: Scroll wheel
- **Reset**: Click "Reset Camera" button

## Color Schemes

### Thermal (Default)
- Blue = Low intensity
- Cyan = Medium-low
- Green = Medium
- Yellow = Medium-high
- Red = High intensity

### Viridis (Scientific)
- Purple = Low
- Blue = Medium-low
- Teal = Medium
- Green = Medium-high
- Yellow = High

### Spectral (Rainbow)
- Full spectrum visualization
- Good for identifying subtle variations

### Rainbow
- Classic rainbow gradient
- Red to violet progression

## Understanding the Visualization

### Coordinate System
```
Y-axis (Green) = Vertical (up/down)
X-axis (Red) = Horizontal (C0 direction)
Z-axis (Blue) = Horizontal (C90 direction)

Center = Luminaire position
Surface = Intensity distribution envelope
```

### Interpreting the Shape

**Symmetrical luminaire:**
- Surface appears uniform around vertical axis
- Circular cross-sections

**Asymmetrical luminaire:**
- Surface bulges in one direction
- Elliptical or irregular cross-sections

**Narrow beam:**
- Elongated "cigar" shape
- Small surface area

**Wide beam:**
- Flattened "disk" shape
- Large surface area

## Technical Details

### Geometry Generation
```javascript
For each (C, γ) combination:
  1. Sample intensity: I = grid.sampleBilinear(C, γ)
  2. Convert to spherical coordinates
  3. Set radius = (I / maxI) × 100 × scaleFactor
  4. Convert to Cartesian (x, y, z)
  5. Apply vertex color based on intensity
```

### Resolution
- **C-planes**: 72 segments (5° increments)
- **Gamma angles**: 36 segments (5° increments)
- **Total vertices**: ~2,700
- **Total triangles**: ~5,200

### Performance
- Hardware accelerated (WebGL)
- Smooth 60fps rotation
- Real-time color scheme switching
- Instant wireframe toggle

## Comparison to Reference Website

| Feature | PhotometricEditor.com | Our Dev Lab |
|---------|----------------------|-------------|
| 3D Photometric Solid | ✅ | ✅ |
| Interactive rotation | ✅ | ✅ |
| Color-coded intensity | ✅ | ✅ |
| Wireframe mode | ❌ | ✅ |
| Multiple color schemes | ❌ | ✅ (4 schemes) |
| Tilt support | ❌ | ✅ |
| Scale adjustment | ❌ | ✅ |
| Axes reference | ❌ | ✅ |

## Tips & Tricks

### Best Viewing Angle
1. Generate 3D view
2. Rotate to see luminaire from side (90° view)
3. Observe intensity distribution profile
4. Rotate to top view (0° gamma) to see footprint

### Finding Peak Intensity
1. Look for the "bulge" furthest from center
2. Check info panel for exact C, γ coordinates
3. Red color (thermal) indicates hotspot

### Comparing Tilted vs Untilted
1. Generate at tilt=0°
2. Note shape and color distribution
3. Change tilt to 10°
4. Click "Generate 3D View" again
5. Observe how surface reshapes

### Wireframe Analysis
1. Check "Wireframe" checkbox
2. See mesh structure
3. Good for verifying data quality
4. Identifies any data gaps or irregularities

### Scale Factor Guide
- **1-3x**: Good for wide-beam luminaires
- **4-6x**: Recommended for most fixtures
- **7-10x**: Use for narrow-beam spotlights

## Troubleshooting

### "Black screen / Nothing appears"
- Ensure IES file is loaded
- Check scale factor (try 5x)
- Click "Reset Camera"
- Try different color scheme

### "Performance is slow"
- Reduce scale factor
- Close other browser tabs
- Hardware acceleration must be enabled

### "Surface looks blocky"
- This is normal with 5° resolution
- Smooth shading is applied
- Vertex colors blend automatically

## Export & Share

### Screenshot (Manual)
1. Rotate to desired angle
2. Use Windows Snipping Tool or Snip & Sketch
3. Capture the 3D canvas area

### Future: Automated Export
- PNG export button (planned)
- 3D model export OBJ/STL (planned)
- Animation export GIF/MP4 (planned)

## Integration with Main App

The 3D visualizer is **isolated in dev lab** for experimentation. Once stable and validated:
- Can be integrated into main app
- Add to "IES File Viewer" tab
- Provide as additional visualization option

## Technical Architecture

### Libraries Used
- **Three.js r128**: 3D rendering engine
- **OrbitControls**: Camera interaction
- **WebGL**: GPU-accelerated graphics

### Data Flow
```
IES File → CandelaGrid → Apply Tilt → Sample at 5° intervals
            ↓
   Spherical coordinates (C, γ, I)
            ↓
   Cartesian conversion (x, y, z)
            ↓
   BufferGeometry with vertex colors
            ↓
   Three.js mesh rendering
```

### Memory Usage
- ~2,700 vertices × 3 floats (position) = ~32 KB
- ~2,700 vertices × 3 floats (color) = ~32 KB
- ~5,200 triangles × 3 indices = ~62 KB
- **Total: ~150 KB per visualization**

Very efficient for real-time interaction!

---

**Ready to test? Run `start.bat` and go to Grid Visualizer tab! 🚀**
