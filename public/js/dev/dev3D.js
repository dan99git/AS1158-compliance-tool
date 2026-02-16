// dev3D.js - 3D photometric solid visualizer and STL export

import { devState } from './devState.js';
import { reaimCandela } from '../modules/tiltCalculations.js';
import { getHeatmapColorForScheme } from './devUtils.js';

// 3D Visualizer State (module-local)
const scene3D = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  mesh: null,
  axes: null,
  animationId: null
};

// Initialize 3D Visualizer
export function init3DVisualizer() {
  const generateBtn = document.getElementById('generate-3d');
  const resetBtn = document.getElementById('reset-3d-camera');
  const scaleSlider = document.getElementById('3d-scale');
  const scaleValue = document.getElementById('3d-scale-value');
  const wireframeCheck = document.getElementById('3d-wireframe');
  const axesCheck = document.getElementById('3d-show-axes');

  if (!generateBtn || !resetBtn || !scaleSlider || !scaleValue || !wireframeCheck || !axesCheck) {
    return;
  }

  scaleSlider.addEventListener('input', () => {
    scaleValue.textContent = `${parseFloat(scaleSlider.value).toFixed(1)}x`;
  });

  generateBtn.addEventListener('click', () => {
    if (!devState.currentGrid) {
      alert('Please load an IES file first');
      return;
    }

    const tilt = parseFloat(document.getElementById('3d-tilt').value) || 0;
    const scale = parseFloat(scaleSlider.value);
    const colorScheme = document.getElementById('3d-color-scheme').value;
    const wireframe = wireframeCheck.checked;
    const showAxes = axesCheck.checked;

    generate3DPhotometricSolid(tilt, scale, colorScheme, wireframe, showAxes);
  });

  resetBtn.addEventListener('click', () => {
    if (scene3D.camera && scene3D.controls) {
      scene3D.camera.position.set(300, 300, 300);
      scene3D.camera.lookAt(0, 0, 0);
      scene3D.controls.reset();
    }
  });

  // Export STL button
  const exportSTLBtn = document.getElementById('export-stl');
  if (exportSTLBtn) {
    exportSTLBtn.addEventListener('click', () => {
      if (!scene3D.mesh) {
        alert('Please generate 3D view first');
        return;
      }
      exportSTL();
    });
  }

  // Auto-update on control changes
  [wireframeCheck, axesCheck, document.getElementById('3d-color-scheme')].forEach(control => {
    control?.addEventListener('change', () => {
      if (scene3D.mesh) {
        const colorScheme = document.getElementById('3d-color-scheme').value;
        const wireframe = wireframeCheck.checked;
        const showAxes = axesCheck.checked;
        update3DAppearance(colorScheme, wireframe, showAxes);
      }
    });
  });
}

function generate3DPhotometricSolid(tiltDeg, scaleFactor, colorScheme, wireframe, showAxes) {
  console.log(`Generating 3D photometric solid: tilt=${tiltDeg}°, scale=${scaleFactor}`);

  // Apply tilt
  devState.tiltedGrid = reaimCandela(devState.currentGrid, { tiltDeg });

  const container = document.getElementById('grid-3d-container');
  if (!container) return;
  const width = container.clientWidth;
  const height = container.clientHeight;

  // Initialize Three.js scene
  if (!scene3D.scene) {
    setupThreeJsScene(container, width, height);
  }

  // Clear existing mesh
  if (scene3D.mesh) {
    scene3D.scene.remove(scene3D.mesh);
    scene3D.mesh.geometry.dispose();
    scene3D.mesh.material.dispose();
  }

  // Generate photometric solid geometry
  const geometry = createPhotometricGeometry(devState.tiltedGrid, scaleFactor);

  // Apply vertex colors
  applyVertexColors(geometry, colorScheme);

  // Create material
  const material = new THREE.MeshPhongMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    wireframe: wireframe,
    shininess: 30,
    flatShading: false
  });

  // Create mesh
  scene3D.mesh = new THREE.Mesh(geometry, material);
  scene3D.scene.add(scene3D.mesh);

  // Update axes visibility
  if (scene3D.axes) {
    scene3D.axes.visible = showAxes;
  }

  // Update info display
  updateInfo3D(devState.tiltedGrid, scaleFactor);

  console.log('3D photometric solid generated');
}

function setupThreeJsScene(container, width, height) {
  // Scene
  scene3D.scene = new THREE.Scene();
  scene3D.scene.background = new THREE.Color(0x1a1a1a);

  // Camera
  scene3D.camera = new THREE.PerspectiveCamera(60, width / height, 1, 5000);
  scene3D.camera.position.set(300, 300, 300);
  scene3D.camera.lookAt(0, 0, 0);

  // Renderer
  const canvas = document.getElementById('3d-canvas');
  scene3D.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  scene3D.renderer.setSize(width, height);
  scene3D.renderer.setPixelRatio(window.devicePixelRatio);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene3D.scene.add(ambientLight);

  const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.5);
  directionalLight1.position.set(1, 1, 1);
  scene3D.scene.add(directionalLight1);

  const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
  directionalLight2.position.set(-1, -1, -1);
  scene3D.scene.add(directionalLight2);

  // Orbit controls
  scene3D.controls = new THREE.OrbitControls(scene3D.camera, scene3D.renderer.domElement);
  scene3D.controls.enableDamping = true;
  scene3D.controls.dampingFactor = 0.05;
  scene3D.controls.screenSpacePanning = false;
  scene3D.controls.minDistance = 50;
  scene3D.controls.maxDistance = 1000;

  // Axes helper
  scene3D.axes = new THREE.AxesHelper(200);
  scene3D.scene.add(scene3D.axes);

  // Grid helper (horizontal plane)
  const gridHelper = new THREE.GridHelper(400, 20, 0x444444, 0x222222);
  scene3D.scene.add(gridHelper);

  // Animation loop
  function animate() {
    scene3D.animationId = requestAnimationFrame(animate);
    scene3D.controls.update();
    scene3D.renderer.render(scene3D.scene, scene3D.camera);
  }
  animate();

  // Handle window resize
  window.addEventListener('resize', () => {
    const newWidth = container.clientWidth;
    const newHeight = container.clientHeight;
    scene3D.camera.aspect = newWidth / newHeight;
    scene3D.camera.updateProjectionMatrix();
    scene3D.renderer.setSize(newWidth, newHeight);
  });
}

function createPhotometricGeometry(grid, scaleFactor) {
  // Create spherical geometry based on candela distribution
  const phiSegments = 72; // C-planes (every 5°)
  const thetaSegments = 36; // Gamma angles (every 5°)

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const indices = [];
  const colors = [];

  let maxI = 0;

  // Find max intensity for scaling
  for (let C = 0; C < 360; C += 5) {
    for (let G = 0; G <= 180; G += 5) {
      const I = grid.sampleBilinear(C, G);
      if (I > maxI) maxI = I;
    }
  }

  // Generate vertices
  for (let thetaIdx = 0; thetaIdx <= thetaSegments; thetaIdx++) {
    const gamma = (thetaIdx / thetaSegments) * 180; // 0 to 180 degrees

    for (let phiIdx = 0; phiIdx <= phiSegments; phiIdx++) {
      const C = (phiIdx / phiSegments) * 360; // 0 to 360 degrees

      // Sample intensity
      const I = grid.sampleBilinear(C, gamma);

      // Convert to spherical coordinates with intensity as radius
      const r = (I / maxI) * 100 * scaleFactor; // Scale to visible size

      // Convert gamma and C to Three.js spherical coords
      // Three.js: theta (polar angle from +Y), phi (azimuthal angle)
      const theta = gamma * Math.PI / 180; // 0 to PI
      const phi = C * Math.PI / 180; // 0 to 2*PI

      // Spherical to Cartesian (IES convention: gamma=0 is down/nadir)
      const x = r * Math.sin(theta) * Math.cos(phi);
      const z = r * Math.sin(theta) * Math.sin(phi);
      const y = -r * Math.cos(theta); // Negative because gamma=0 is nadir

      positions.push(x, y, z);

      // Store intensity for coloring (will be applied later)
      colors.push(I / maxI); // Normalized intensity
    }
  }

  // Generate faces (triangles)
  for (let thetaIdx = 0; thetaIdx < thetaSegments; thetaIdx++) {
    for (let phiIdx = 0; phiIdx < phiSegments; phiIdx++) {
      const a = thetaIdx * (phiSegments + 1) + phiIdx;
      const b = a + phiSegments + 1;
      const c = a + 1;
      const d = b + 1;

      // Two triangles per quad
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Store normalized intensities for coloring
  geometry.userData.intensities = colors;
  geometry.userData.maxIntensity = maxI;

  return geometry;
}

function applyVertexColors(geometry, colorScheme) {
  const intensities = geometry.userData.intensities;
  const colors = [];

  intensities.forEach(normalized => {
    const color = getHeatmapColorForScheme(normalized, colorScheme);
    const rgb = parseRGBString(color);
    colors.push(rgb.r / 255, rgb.g / 255, rgb.b / 255);
  });

  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
}

function parseRGBString(rgbString) {
  const match = rgbString.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (match) {
    return { r: parseInt(match[1], 10), g: parseInt(match[2], 10), b: parseInt(match[3], 10) };
  }
  return { r: 255, g: 255, b: 255 };
}

function update3DAppearance(colorScheme, wireframe, showAxes) {
  if (!scene3D.mesh) return;

  // Update colors
  applyVertexColors(scene3D.mesh.geometry, colorScheme);
  scene3D.mesh.geometry.attributes.color.needsUpdate = true;

  // Update wireframe
  scene3D.mesh.material.wireframe = wireframe;

  // Update axes
  if (scene3D.axes) {
    scene3D.axes.visible = showAxes;
  }
}

function updateInfo3D(grid, scaleFactor) {
  let maxI = 0;
  let maxC = 0, maxG = 0;

  for (let C = 0; C < 360; C += 2) {
    for (let G = 0; G <= 180; G += 2) {
      const I = grid.sampleBilinear(C, G);
      if (I > maxI) {
        maxI = I;
        maxC = C;
        maxG = G;
      }
    }
  }

  const infoDiv = document.getElementById('3d-info');
  if (!infoDiv) return;
  infoDiv.innerHTML = `
    <strong>3D Photometric Solid</strong><br>
    Max Intensity: ${maxI.toFixed(1)} cd<br>
    At C=${Math.round(maxC)}°, γ=${Math.round(maxG)}°<br>
    Scale Factor: ${scaleFactor}x<br>
    <span style="opacity:0.7; font-size:10px;">Drag to rotate • Scroll to zoom</span>
  `;
}

function exportSTL() {
  if (!scene3D.mesh) {
    alert('No 3D model to export');
    return;
  }

  console.log('Exporting STL...');

  const geometry = scene3D.mesh.geometry;
  const positions = geometry.attributes.position.array;
  const indices = geometry.index ? geometry.index.array : null;

  // Calculate number of triangles
  const triangleCount = indices ? indices.length / 3 : positions.length / 9;

  // Generate STL binary data
  const stlData = generateBinarySTL(positions, indices, triangleCount);

  // Create download
  const filename = devState.loadedFile || 'photometric-solid';
  const cleanName = filename.replace('.ies', '').replace('.md', '');
  const tilt = parseFloat(document.getElementById('3d-tilt').value) || 0;
  const scale = parseFloat(document.getElementById('3d-scale').value) || 5;

  const blob = new Blob([stlData], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${cleanName}_Photometric_Tilt${tilt}_Scale${scale}x.stl`;
  a.click();
  URL.revokeObjectURL(url);

  console.log(`STL exported: ${triangleCount} triangles, ${(stlData.byteLength / 1024).toFixed(1)} KB`);

  // Show success message
  const infoDiv = document.getElementById('3d-info');
  if (!infoDiv) return;
  const originalHTML = infoDiv.innerHTML;
  infoDiv.innerHTML = `
    <strong style="color:#28a745;">✓ STL Exported!</strong><br>
    Triangles: ${triangleCount.toLocaleString()}<br>
    File Size: ${(stlData.byteLength / 1024).toFixed(1)} KB<br>
    <span style="opacity:0.7; font-size:10px;">Ready for 3D printing!</span>
  `;

  setTimeout(() => {
    infoDiv.innerHTML = originalHTML;
  }, 3000);
}

function generateBinarySTL(positions, indices, triangleCount) {
  // Binary STL format:
  // 80 byte header
  // 4 byte uint32 triangle count
  // For each triangle: 50 bytes
  //   - 12 bytes: normal (3x float32)
  //   - 36 bytes: vertices (9x float32)
  //   - 2 bytes: attribute (uint16, usually 0)

  const bufferSize = 84 + (triangleCount * 50);
  const buffer = new ArrayBuffer(bufferSize);
  const view = new DataView(buffer);

  // Write header (80 bytes)
  const header = 'Photometric Solid - Generated by ai Lighting IES Tool';
  const encoder = new TextEncoder();
  const headerBytes = encoder.encode(header);
  for (let i = 0; i < Math.min(80, headerBytes.length); i++) {
    view.setUint8(i, headerBytes[i]);
  }

  // Write triangle count (4 bytes at offset 80)
  view.setUint32(80, triangleCount, true); // true = little endian

  let offset = 84;

  // Write triangles
  if (indices) {
    // Indexed geometry
    for (let i = 0; i < indices.length; i += 3) {
      const i0 = indices[i] * 3;
      const i1 = indices[i + 1] * 3;
      const i2 = indices[i + 2] * 3;

      // Get vertices
      const v0 = [positions[i0], positions[i0 + 1], positions[i0 + 2]];
      const v1 = [positions[i1], positions[i1 + 1], positions[i1 + 2]];
      const v2 = [positions[i2], positions[i2 + 1], positions[i2 + 2]];

      // Calculate normal
      const normal = calculateTriangleNormal(v0, v1, v2);

      // Write normal (12 bytes)
      view.setFloat32(offset, normal[0], true); offset += 4;
      view.setFloat32(offset, normal[1], true); offset += 4;
      view.setFloat32(offset, normal[2], true); offset += 4;

      // Write vertex 0 (12 bytes)
      view.setFloat32(offset, v0[0], true); offset += 4;
      view.setFloat32(offset, v0[1], true); offset += 4;
      view.setFloat32(offset, v0[2], true); offset += 4;

      // Write vertex 1 (12 bytes)
      view.setFloat32(offset, v1[0], true); offset += 4;
      view.setFloat32(offset, v1[1], true); offset += 4;
      view.setFloat32(offset, v1[2], true); offset += 4;

      // Write vertex 2 (12 bytes)
      view.setFloat32(offset, v2[0], true); offset += 4;
      view.setFloat32(offset, v2[1], true); offset += 4;
      view.setFloat32(offset, v2[2], true); offset += 4;

      // Write attribute (2 bytes)
      view.setUint16(offset, 0, true); offset += 2;
    }
  } else {
    // Non-indexed geometry
    for (let i = 0; i < positions.length; i += 9) {
      const v0 = [positions[i], positions[i + 1], positions[i + 2]];
      const v1 = [positions[i + 3], positions[i + 4], positions[i + 5]];
      const v2 = [positions[i + 6], positions[i + 7], positions[i + 8]];

      const normal = calculateTriangleNormal(v0, v1, v2);

      // Write normal
      view.setFloat32(offset, normal[0], true); offset += 4;
      view.setFloat32(offset, normal[1], true); offset += 4;
      view.setFloat32(offset, normal[2], true); offset += 4;

      // Write vertices
      view.setFloat32(offset, v0[0], true); offset += 4;
      view.setFloat32(offset, v0[1], true); offset += 4;
      view.setFloat32(offset, v0[2], true); offset += 4;

      view.setFloat32(offset, v1[0], true); offset += 4;
      view.setFloat32(offset, v1[1], true); offset += 4;
      view.setFloat32(offset, v1[2], true); offset += 4;

      view.setFloat32(offset, v2[0], true); offset += 4;
      view.setFloat32(offset, v2[1], true); offset += 4;
      view.setFloat32(offset, v2[2], true); offset += 4;

      // Write attribute
      view.setUint16(offset, 0, true); offset += 2;
    }
  }

  return buffer;
}

function calculateTriangleNormal(v0, v1, v2) {
  // Calculate surface normal using cross product
  // Edge vectors
  const e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
  const e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];

  // Cross product: e1 × e2
  const nx = e1[1] * e2[2] - e1[2] * e2[1];
  const ny = e1[2] * e2[0] - e1[0] * e2[2];
  const nz = e1[0] * e2[1] - e1[1] * e2[0];

  // Normalize
  const length = Math.sqrt(nx * nx + ny * ny + nz * nz);

  if (length === 0) {
    return [0, 0, 1]; // Degenerate triangle
  }

  return [nx / length, ny / length, nz / length];
}
