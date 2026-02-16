// devLcs.js - LCS / BUG rating and road classification toolkit for Dev Lab

import { state } from '../modules/globals.js';
import { reaimCandela } from '../modules/tiltCalculations.js';
import { devState } from './devState.js';

// LCS Calculator
export function initLCSCalculator() {
  const calculateBtn = document.getElementById('calculate-lcs');
  const exportBtn = document.getElementById('export-lcs');

  if (!calculateBtn || !exportBtn) return;

  calculateBtn.addEventListener('click', () => {
    if (!devState.currentGrid) {
      alert('Please load an IES file first');
      return;
    }

    const tilt = parseFloat(document.getElementById('lcs-tilt').value) || 0;
    calculateLCSReport(tilt);
  });

  exportBtn.addEventListener('click', () => {
    exportLCSReport();
  });
}

function calculateLCSReport(tiltDeg) {
  console.log(`Calculating LCS report with tilt=${tiltDeg}°`);

  // Apply tilt
  const grid = tiltDeg === 0 ? devState.currentGrid : reaimCandela(devState.currentGrid, { tiltDeg });

  // Calculate zonal lumens for each of the 10 zones
  const zones = calculateZonalLumens(grid);

  // Calculate total luminaire lumens
  const totalLumens = Object.values(zones).reduce((sum, zone) => sum + zone.lumens, 0);
  const lampLumens = parseFloat(state.luminaireData['Luminous flux (Lumens)']) || totalLumens;

  // Calculate BUG ratings
  const bugRating = calculateBUGRating(zones, lampLumens);

  // Calculate IES road classification
  const roadClass = calculateRoadClassification(grid);

  // Display results
  displayLCSResults(zones, bugRating, roadClass, totalLumens, lampLumens);

  // Store for export
  devState.lcsReport = { zones, bugRating, roadClass, totalLumens, lampLumens, tiltDeg };

  const statusEl = document.getElementById('lcs-status');
  if (statusEl) {
    statusEl.innerHTML = `
      <strong style="color:#28a745;">✓ LCS Report Generated</strong> | 
      Tilt: ${tiltDeg}° | 
      Total Lumens: ${totalLumens.toFixed(0)} lm | 
      BUG: B${bugRating.B}-U${bugRating.U}-G${bugRating.G}
    `;
  }
}

function calculateZonalLumens(grid) {
  // Define 10 zones per TM-15
  const zoneDefinitions = {
    FL:  { vMin: 0,   vMax: 30,  hMin: 0,   hMax: 180,  desc: 'Forward Light Low' },
    FM:  { vMin: 30,  vMax: 60,  hMin: 0,   hMax: 180,  desc: 'Forward Light Mid' },
    FH:  { vMin: 60,  vMax: 80,  hMin: 0,   hMax: 180,  desc: 'Forward Light High' },
    FVH: { vMin: 80,  vMax: 90,  hMin: 0,   hMax: 180,  desc: 'Forward Light Very High' },
    BL:  { vMin: 0,   vMax: 30,  hMin: 180, hMax: 360,  desc: 'Back Light Low' },
    BM:  { vMin: 30,  vMax: 60,  hMin: 180, hMax: 360,  desc: 'Back Light Mid' },
    BH:  { vMin: 60,  vMax: 80,  hMin: 180, hMax: 360,  desc: 'Back Light High' },
    BVH: { vMin: 80,  vMax: 90,  hMin: 180, hMax: 360,  desc: 'Back Light Very High' },
    UL:  { vMin: 90,  vMax: 100, hMin: 0,   hMax: 360,  desc: 'Uplight Low' },
    UH:  { vMin: 100, vMax: 180, hMin: 0,   hMax: 360,  desc: 'Uplight High' }
  };

  const zones = {};

  // Calculate lumens for each zone using numerical integration
  for (const [zoneName, def] of Object.entries(zoneDefinitions)) {
    const lumens = integrateZone(grid, def.vMin, def.vMax, def.hMin, def.hMax);
    zones[zoneName] = {
      lumens,
      vRange: `${def.vMin}-${def.vMax}°`,
      hRange: `${def.hMin}-${def.hMax}°`,
      desc: def.desc
    };
  }

  return zones;
}

function integrateZone(grid, gammaMin, gammaMax, CMin, CMax) {
  // Numerical integration over solid angle
  // Flux = ∫∫ I(C,γ) × sin(γ) dC dγ

  const dGamma = 1; // 1 degree steps
  const dC = 2; // 2 degree steps
  let flux = 0;

  for (let gamma = gammaMin; gamma < gammaMax; gamma += dGamma) {
    const gammaMid = gamma + dGamma / 2;
    const sinGamma = Math.sin(gammaMid * Math.PI / 180);

    for (let C = CMin; C < CMax; C += dC) {
      const CMid = C + dC / 2;
      const I = grid.sampleBilinear(CMid, gammaMid);

      // Solid angle element: dΩ = sin(γ) dγ dC (in radians)
      const dOmega = sinGamma * (dGamma * Math.PI / 180) * (dC * Math.PI / 180);
      flux += I * dOmega;
    }
  }

  return flux;
}

function calculateBUGRating(zones, lampLumens) {
  // BUG Rating per IESNA TM-15-11 Addendum A
  // Each sub-zone has separate thresholds per Tables A-1, A-2, A-3

  // Table A-1: Backlight thresholds (separate for BH, BM, BL)
  const backThresholds = {
    BH: [110, 500, 1000, 2500, 5000],      // BH thresholds for B0-B4
    BM: [220, 1000, 2500, 5000, 8500],     // BM thresholds for B0-B4
    BL: [110, 500, 1000, 2500, 5000]       // BL thresholds for B0-B4
  };

  // Table A-2: Uplight thresholds (same for UH and UL)
  const uplightThresholds = [0, 10, 100, 500, 1000]; // U0-U4

  // Table A-3: Glare thresholds (FVH + BVH combined)
  const glareThresholds = [10, 100, 225, 500, 1000]; // G0-G4

  // Calculate Backlight Rating (worst of BH, BM, BL)
  let B_BH = 5, B_BM = 5, B_BL = 5;

  for (let i = 0; i < backThresholds.BH.length; i++) {
    if (zones.BH.lumens <= backThresholds.BH[i]) { B_BH = i; break; }
  }
  for (let i = 0; i < backThresholds.BM.length; i++) {
    if (zones.BM.lumens <= backThresholds.BM[i]) { B_BM = i; break; }
  }
  for (let i = 0; i < backThresholds.BL.length; i++) {
    if (zones.BL.lumens <= backThresholds.BL[i]) { B_BL = i; break; }
  }

  const B = Math.max(B_BH, B_BM, B_BL); // Worst zone determines rating

  // Calculate Uplight Rating (worst of UH and UL)
  let U_UH = 5, U_UL = 5;

  for (let i = 0; i < uplightThresholds.length; i++) {
    if (zones.UH.lumens <= uplightThresholds[i]) { U_UH = i; break; }
  }
  for (let i = 0; i < uplightThresholds.length; i++) {
    if (zones.UL.lumens <= uplightThresholds[i]) { U_UL = i; break; }
  }

  const U = Math.max(U_UH, U_UL);

  // Calculate Glare Rating (FVH + BVH combined)
  const glareLumens = zones.FVH.lumens + zones.BVH.lumens;
  let G = 5;

  for (let i = 0; i < glareThresholds.length; i++) {
    if (glareLumens <= glareThresholds[i]) { G = i; break; }
  }

  return {
    B, U, G,
    B_BH, B_BM, B_BL, U_UH, U_UL,
    backLumens: zones.BH.lumens + zones.BM.lumens + zones.BL.lumens,
    uplightLumens: zones.UL.lumens + zones.UH.lumens,
    glareLumens,
    zoneDetails: {
      BH: zones.BH.lumens,
      BM: zones.BM.lumens,
      BL: zones.BL.lumens,
      UH: zones.UH.lumens,
      UL: zones.UL.lumens,
      FVH: zones.FVH.lumens,
      BVH: zones.BVH.lumens
    }
  };
}

function calculateRoadClassification(grid) {
  // Find maximum candela point below 90°
  let maxI = 0;
  let maxC = 0;
  let maxG = 0;

  for (let C = 0; C < 360; C += 1) {
    for (let G = 0; G < 90; G += 1) {
      const I = grid.sampleBilinear(C, G);
      if (I > maxI) {
        maxI = I;
        maxC = C;
        maxG = G;
      }
    }
  }

  // Determine IES Type based on lateral distribution
  let iesType = 'N/A';
  let iesDescription = 'Classification requires analysis';

  // Simplified classification (full algorithm requires isocandela analysis)
  if (maxC >= 315 || maxC <= 45) {
    iesType = 'Type II';
    iesDescription = 'Primarily forward throw (C0 ±45°)';
  } else if (maxC > 45 && maxC < 135) {
    iesType = 'Type III';
    iesDescription = 'Wide lateral distribution (street side)';
  } else if (maxC >= 135 && maxC <= 225) {
    iesType = 'Type IV';
    iesDescription = 'Rear distribution (house side)';
  } else {
    iesType = 'Type II/III';
    iesDescription = 'Mixed lateral distribution';
  }

  // Determine longitudinal classification based on max candela angle
  let longClass = '';
  let longDescription = '';

  if (maxG < 30) {
    longClass = 'Very Short';
    longDescription = 'Max candela 0-30° (close to luminaire)';
  } else if (maxG < 45) {
    longClass = 'Short';
    longDescription = 'Max candela 30-45°';
  } else if (maxG < 60) {
    longClass = 'Medium';
    longDescription = 'Max candela 45-60°';
  } else if (maxG < 75) {
    longClass = 'Long';
    longDescription = 'Max candela 60-75°';
  } else {
    longClass = 'Very Long';
    longDescription = 'Max candela 75-90° (far throw)';
  }

  return {
    iesType,
    iesDescription,
    longitudinalClass: longClass,
    longitudinalDescription: longDescription,
    maxCandela: maxI,
    maxC,
    maxG
  };
}

function displayLCSResults(zones, bugRating, roadClass, totalLumens, lampLumens) {
  // Show all sections
  const bugSummary = document.getElementById('bug-rating-summary');
  const zonalSection = document.getElementById('zonal-lumens-section');
  const roadSection = document.getElementById('road-classification-section');
  const metricsSection = document.getElementById('lcs-metrics-section');

  if (bugSummary) bugSummary.style.display = 'block';
  if (zonalSection) zonalSection.style.display = 'block';
  if (roadSection) roadSection.style.display = 'block';
  if (metricsSection) metricsSection.style.display = 'block';

  // BUG Rating Display
  const bugDisplay = document.getElementById('bug-rating-display');
  if (bugDisplay) {
    bugDisplay.textContent = `B${bugRating.B}-U${bugRating.U}-G${bugRating.G}`;
  }

  // Populate BUG Rating Tables (Industry Standard Format)
  populateBUGTables(bugRating, zones);

  // Zonal Lumens Table
  const tbody = document.getElementById('lcs-table-body');
  if (tbody) {
    tbody.innerHTML = '';

    const zoneOrder = ['FL', 'FM', 'FH', 'FVH', 'BL', 'BM', 'BH', 'BVH', 'UL', 'UH'];
    zoneOrder.forEach(zoneName => {
      const zone = zones[zoneName];
      const pctLamp = lampLumens > 0 ? (zone.lumens / lampLumens * 100).toFixed(2) : '0';
      const pctLuminaire = totalLumens > 0 ? (zone.lumens / totalLumens * 100).toFixed(2) : '0';

      const row = document.createElement('tr');
      row.innerHTML = `
        <td style="padding:8px; border:1px solid #ccc; font-weight:bold;">${zoneName}</td>
        <td style="padding:8px; border:1px solid #ccc;">${zone.desc}</td>
        <td style="padding:8px; border:1px solid #ccc;">${zone.vRange}</td>
        <td style="padding:8px; border:1px solid #ccc;">${zone.hRange}</td>
        <td style="padding:8px; border:1px solid #ccc; text-align:right;">${zone.lumens.toFixed(1)}</td>
        <td style="padding:8px; border:1px solid #ccc; text-align:right;">${pctLamp}%</td>
        <td style="padding:8px; border:1px solid #ccc; text-align:right;">${pctLuminaire}%</td>
      `;
      tbody.appendChild(row);
    });
  }

  // IES Road Classification
  const iesTypeResult = document.getElementById('ies-type-result');
  const iesTypeDescription = document.getElementById('ies-type-description');
  const longResult = document.getElementById('longitudinal-result');
  const longDescription = document.getElementById('longitudinal-description');

  if (iesTypeResult) iesTypeResult.textContent = roadClass.iesType;
  if (iesTypeDescription) iesTypeDescription.textContent = roadClass.iesDescription;
  if (longResult) longResult.textContent = roadClass.longitudinalClass;
  if (longDescription) longDescription.textContent = roadClass.longitudinalDescription;

  // Additional Metrics
  const downwardLumens = zones.FL.lumens + zones.FM.lumens + zones.FH.lumens + zones.FVH.lumens +
                         zones.BL.lumens + zones.BM.lumens + zones.BH.lumens + zones.BVH.lumens;
  const upwardLumens = zones.UL.lumens + zones.UH.lumens;
  const uwlr = totalLumens > 0 ? (upwardLumens / totalLumens * 100).toFixed(2) : '0';
  const downwardEff = totalLumens > 0 ? (downwardLumens / totalLumens * 100).toFixed(2) : '0';

  const lumLumensEl = document.getElementById('lcs-luminaire-lumens');
  const downLumensEl = document.getElementById('lcs-downward-lumens');
  const upLumensEl = document.getElementById('lcs-upward-lumens');
  const uwlrEl = document.getElementById('lcs-uwlr');
  const downEffEl = document.getElementById('lcs-downward-eff');
  const maxCandelaEl = document.getElementById('lcs-max-candela');

  if (lumLumensEl) lumLumensEl.textContent = `${totalLumens.toFixed(0)} lm`;
  if (downLumensEl) downLumensEl.textContent = `${downwardLumens.toFixed(0)} lm`;
  if (upLumensEl) upLumensEl.textContent = `${upwardLumens.toFixed(0)} lm`;
  if (uwlrEl) uwlrEl.textContent = `${uwlr}%`;
  if (downEffEl) downEffEl.textContent = `${downwardEff}%`;
  if (maxCandelaEl) maxCandelaEl.textContent = `${roadClass.maxCandela.toFixed(0)} cd at C${Math.round(roadClass.maxC)}° γ${Math.round(roadClass.maxG)}°`;

  // Draw visual diagrams
  drawZonalDiagrams(zones, totalLumens);
  drawIESNATypeDiagram(roadClass, devState.tiltedGrid || devState.currentGrid);

  console.log('LCS Report:', { zones, bugRating, roadClass });
}

function exportLCSReport() {
  if (!devState.lcsReport) {
    alert('Please calculate LCS report first');
    return;
  }

  const report = devState.lcsReport;
  const filename = devState.loadedFile || 'luminaire';

  // Generate text report
  let text = `IESNA LUMINAIRE CLASSIFICATION SYSTEM REPORT\n`;
  text += `=============================================\n\n`;
  text += `File: ${filename}\n`;
  text += `Tilt Angle: ${report.tiltDeg}°\n`;
  text += `Generated: ${new Date().toLocaleString()}\n\n`;

  text += `BUG RATING: B${report.bugRating.B}-U${report.bugRating.U}-G${report.bugRating.G}\n`;
  text += `  Backlight (B${report.bugRating.B}): ${report.bugRating.backLumens.toFixed(1)} lm\n`;
  text += `  Uplight (U${report.bugRating.U}): ${report.bugRating.uplightLumens.toFixed(1)} lm\n`;
  text += `  Glare (G${report.bugRating.G}): ${report.bugRating.glareLumens.toFixed(1)} lm\n\n`;

  text += `IES ROAD CLASSIFICATION\n`;
  text += `  Lateral: ${report.roadClass.iesType}\n`;
  text += `  Longitudinal: ${report.roadClass.longitudinalClass}\n`;
  text += `  Max Candela: ${report.roadClass.maxCandela.toFixed(0)} cd at C${Math.round(report.roadClass.maxC)}° γ${Math.round(report.roadClass.maxG)}°\n\n`;

  text += `ZONAL LUMEN DISTRIBUTION\n`;
  text += `Zone   Description                  Vertical    Horizontal   Lumens      %Lamp    %Luminaire\n`;
  text += `─────────────────────────────────────────────────────────────────────────────────────────────\n`;

  const zoneOrder = ['FL', 'FM', 'FH', 'FVH', 'BL', 'BM', 'BH', 'BVH', 'UL', 'UH'];
  zoneOrder.forEach(zoneName => {
    const zone = report.zones[zoneName];
    const pctLamp = (zone.lumens / report.lampLumens * 100).toFixed(2);
    const pctLum = (zone.lumens / report.totalLumens * 100).toFixed(2);
    text += `${zoneName.padEnd(6)} ${zone.desc.padEnd(28)} ${zone.vRange.padEnd(11)} ${zone.hRange.padEnd(12)} ${zone.lumens.toFixed(1).padStart(10)} ${pctLamp.padStart(8)} ${pctLum.padStart(11)}\n`;
  });

  text += `\nTOTAL LUMINAIRE LUMENS: ${report.totalLumens.toFixed(0)} lm\n`;
  text += `UPWARD WASTE LIGHT RATIO (UWLR): ${(report.zones.UL.lumens + report.zones.UH.lumens) / report.totalLumens * 100}%\n`;

  // Download as text file
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename.replace('.ies', '').replace('.md', '')}_LCS_Report.txt`;
  a.click();
  URL.revokeObjectURL(url);

  console.log('LCS report exported');
}

function populateBUGTables(bugRating, zones) {
  const isDark = document.body.classList.contains('dark-mode');

  // Table A-1: Backlight
  const backThresholds = {
    BH: [110, 500, 1000, 2500, 5000],
    BM: [220, 1000, 2500, 5000, 8500],
    BL: [110, 500, 1000, 2500, 5000]
  };

  const tbodyB = document.getElementById('bug-b-tbody');
  if (tbodyB) {
    tbodyB.innerHTML = '';

    ['BH', 'BM', 'BL'].forEach(zoneName => {
      const row = document.createElement('tr');
      const actual = zones[zoneName].lumens;
      const thresholds = backThresholds[zoneName];

      let zoneRating = 5;
      for (let i = 0; i < thresholds.length; i++) {
        if (actual <= thresholds[i]) { zoneRating = i; break; }
      }

      row.innerHTML = `
        <td style="padding:6px; border:1px solid #ccc; font-weight:bold;">${zoneName}</td>
        <td style="padding:6px; border:1px solid #ccc; text-align:right; font-weight:bold;">${actual.toFixed(1)}</td>
        ${thresholds.map((threshold, idx) => {
          const isCurrent = (zoneRating === idx);
          const bgColor = isCurrent ? (isDark ? '#2a5a2a' : '#d4edda') : '';
          const textWeight = isCurrent ? 'bold' : 'normal';
          return `<td style="padding:6px; border:1px solid #ccc; text-align:right; background:${bgColor}; font-weight:${textWeight};">${threshold}</td>`;
        }).join('')}
        <td style="padding:6px; border:1px solid #ccc; text-align:right;">${thresholds[4]}</td>
        <td style="padding:6px; border:1px solid #ccc; text-align:center; font-weight:bold; font-size:14px; color:#007bff;">B${zoneRating}</td>
      `;
      tbodyB.appendChild(row);
    });

    // Add combined row showing worst-case
    const rowWorst = document.createElement('tr');
    rowWorst.style.background = isDark ? '#3a3a3a' : '#f8f9fa';
    rowWorst.style.fontWeight = 'bold';
    rowWorst.innerHTML = `
      <td style="padding:8px; border:1px solid #ccc;" colspan="8">Final Backlight Rating (worst of BH, BM, BL):</td>
      <td style="padding:8px; border:1px solid #ccc; text-align:center; font-size:16px; color:#007bff;">B${bugRating.B}</td>
    `;
    tbodyB.appendChild(rowWorst);
  }

  // Table A-2: Uplight
  const uplightThresholds = [0, 10, 100, 500, 1000];
  const tbodyU = document.getElementById('bug-u-tbody');
  if (tbodyU) {
    tbodyU.innerHTML = '';

    ['UH', 'UL'].forEach(zoneName => {
      const row = document.createElement('tr');
      const actual = zones[zoneName].lumens;

      let zoneRating = 5;
      for (let i = 0; i < uplightThresholds.length; i++) {
        if (actual <= uplightThresholds[i]) { zoneRating = i; break; }
      }

      row.innerHTML = `
        <td style="padding:6px; border:1px solid #ccc; font-weight:bold;">${zoneName}</td>
        <td style="padding:6px; border:1px solid #ccc; text-align:right; font-weight:bold;">${actual.toFixed(1)}</td>
        ${uplightThresholds.map((threshold, idx) => {
          const isCurrent = (zoneRating === idx);
          const bgColor = isCurrent ? (isDark ? '#2a5a2a' : '#d4edda') : '';
          const textWeight = isCurrent ? 'bold' : 'normal';
          return `<td style="padding:6px; border:1px solid #ccc; text-align:right; background:${bgColor}; font-weight:${textWeight};">${threshold}</td>`;
        }).join('')}
        <td style="padding:6px; border:1px solid #ccc; text-align:right;">${uplightThresholds[4]}</td>
        <td style="padding:6px; border:1px solid #ccc; text-align:center; font-weight:bold; font-size:14px; color:#007bff;">U${zoneRating}</td>
      `;
      tbodyU.appendChild(row);
    });

    // Add combined row showing worst-case
    const rowWorstU = document.createElement('tr');
    rowWorstU.style.background = isDark ? '#3a3a3a' : '#f8f9fa';
    rowWorstU.style.fontWeight = 'bold';
    rowWorstU.innerHTML = `
      <td style="padding:8px; border:1px solid #ccc;" colspan="8">Final Uplight Rating (worst of UH, UL):</td>
      <td style="padding:8px; border:1px solid #ccc; text-align:center; font-size:16px; color:#007bff;">U${bugRating.U}</td>
    `;
    tbodyU.appendChild(rowWorstU);
  }

  // Table A-3: Glare
  const glareThresholds = [10, 100, 225, 500, 1000];
  const tbodyG = document.getElementById('bug-g-tbody');
  if (tbodyG) {
    tbodyG.innerHTML = '';

    const row = document.createElement('tr');
    const actual = bugRating.glareLumens;

    row.innerHTML = `
      <td style="padding:6px; border:1px solid #ccc; font-weight:bold;">FVH + BVH</td>
      <td style="padding:6px; border:1px solid #ccc; text-align:right; font-weight:bold;">${actual.toFixed(1)}</td>
      ${glareThresholds.map((threshold, idx) => {
        const isCurrent = (bugRating.G === idx);
        const bgColor = isCurrent ? (isDark ? '#2a5a2a' : '#d4edda') : '';
        const textWeight = isCurrent ? 'bold' : 'normal';
        return `<td style="padding:6px; border:1px solid #ccc; text-align:right; background:${bgColor}; font-weight:${textWeight};">${threshold}</td>`;
      }).join('')}
      <td style="padding:6px; border:1px solid #ccc; text-align:right;">${glareThresholds[4]}</td>
      <td style="padding:8px; border:1px solid #ccc; text-align:center; font-weight:bold; font-size:16px; color:#007bff;">G${bugRating.G}</td>
    `;
    tbodyG.appendChild(row);

    // Show component lumens
    const rowDetail = document.createElement('tr');
    rowDetail.style.fontSize = '10px';
    rowDetail.style.color = '#666';
    rowDetail.innerHTML = `
      <td style="padding:4px; border:1px solid #ccc;" colspan="9">
        FVH: ${bugRating.zoneDetails.FVH.toFixed(1)} lm + BVH: ${bugRating.zoneDetails.BVH.toFixed(1)} lm = ${actual.toFixed(1)} lm total
      </td>
    `;
    tbodyG.appendChild(rowDetail);
  }

  // Draw BUG rating scale bars
  drawBUGScaleBars(bugRating);
}

function drawBUGScaleBars(bugRating) {
  const isDark = document.body.classList.contains('dark-mode');

  // Backlight scale (B0-B5)
  const canvasB = document.getElementById('bug-b-scale');
  if (canvasB) {
    const ctx = canvasB.getContext('2d');
    const w = canvasB.width;
    const h = canvasB.height;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
    ctx.fillRect(0, 0, w, h);

    // Draw scale segments B0-B5
    const segmentWidth = w / 6;
    const colors = ['#28a745', '#5cb85c', '#ffc107', '#fd7e14', '#dc3545', '#8B0000'];

    for (let i = 0; i <= 5; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(i * segmentWidth, 0, segmentWidth, h * 0.6);

      // Label
      ctx.fillStyle = isDark ? '#eee' : '#333';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`B${i}`, i * segmentWidth + segmentWidth / 2, h * 0.85);
    }

    // Highlight current rating
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.strokeRect(bugRating.B * segmentWidth + 2, 2, segmentWidth - 4, h * 0.6 - 4);

    // Add indicator arrow
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(bugRating.B * segmentWidth + segmentWidth / 2, h * 0.95);
    ctx.lineTo(bugRating.B * segmentWidth + segmentWidth / 2 - 8, h);
    ctx.lineTo(bugRating.B * segmentWidth + segmentWidth / 2 + 8, h);
    ctx.fill();
  }

  // Uplight scale (U0-U5)
  const canvasU = document.getElementById('bug-u-scale');
  if (canvasU) {
    const ctx = canvasU.getContext('2d');
    const w = canvasU.width;
    const h = canvasU.height;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
    ctx.fillRect(0, 0, w, h);

    const segmentWidth = w / 6;
    const colors = ['#28a745', '#5cb85c', '#ffc107', '#fd7e14', '#dc3545', '#8B0000'];

    for (let i = 0; i <= 5; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(i * segmentWidth, 0, segmentWidth, h * 0.6);

      ctx.fillStyle = isDark ? '#eee' : '#333';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`U${i}`, i * segmentWidth + segmentWidth / 2, h * 0.85);
    }

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.strokeRect(bugRating.U * segmentWidth + 2, 2, segmentWidth - 4, h * 0.6 - 4);

    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(bugRating.U * segmentWidth + segmentWidth / 2, h * 0.95);
    ctx.lineTo(bugRating.U * segmentWidth + segmentWidth / 2 - 8, h);
    ctx.lineTo(bugRating.U * segmentWidth + segmentWidth / 2 + 8, h);
    ctx.fill();
  }

  // Glare scale (G0-G5)
  const canvasG = document.getElementById('bug-g-scale');
  if (canvasG) {
    const ctx = canvasG.getContext('2d');
    const w = canvasG.width;
    const h = canvasG.height;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
    ctx.fillRect(0, 0, w, h);

    const segmentWidth = w / 6;
    const colors = ['#28a745', '#5cb85c', '#ffc107', '#fd7e14', '#dc3545', '#8B0000'];

    for (let i = 0; i <= 5; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(i * segmentWidth, 0, segmentWidth, h * 0.6);

      ctx.fillStyle = isDark ? '#eee' : '#333';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`G${i}`, i * segmentWidth + segmentWidth / 2, h * 0.85);
    }

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.strokeRect(bugRating.G * segmentWidth + 2, 2, segmentWidth - 4, h * 0.6 - 4);

    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(bugRating.G * segmentWidth + segmentWidth / 2, h * 0.95);
    ctx.lineTo(bugRating.G * segmentWidth + segmentWidth / 2 - 8, h);
    ctx.lineTo(bugRating.G * segmentWidth + segmentWidth / 2 + 8, h);
    ctx.fill();
  }
}

function drawZonalDiagrams(zones, totalLumens) {
  drawZonalSideView(zones, totalLumens);
  drawZonalBarChart(zones, totalLumens);
}

function drawZonalSideView(zones, totalLumens) {
  const canvas = document.getElementById('zonal-diagram-side');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * 0.4;

  const isDark = document.body.classList.contains('dark-mode');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
  ctx.fillRect(0, 0, w, h);

  // Draw luminaire at center
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, 2 * Math.PI);
  ctx.fill();

  // Define zone colors
  const zoneColors = {
    FL: '#4a90e2', FM: '#5aa3ef', FH: '#6bb6fc', FVH: '#7cc9ff',
    BL: '#e27a4a', BM: '#ef8d5a', BH: '#fca06b', BVH: '#ffb37c',
    UL: '#9b59b6', UH: '#b47bc6'
  };

  // Draw each zone as wedge
  const zoneData = [
    { name: 'FL', vMin: 0, vMax: 30, hStart: 0, hEnd: 180 },
    { name: 'FM', vMin: 30, vMax: 60, hStart: 0, hEnd: 180 },
    { name: 'FH', vMin: 60, vMax: 80, hStart: 0, hEnd: 180 },
    { name: 'FVH', vMin: 80, vMax: 90, hStart: 0, hEnd: 180 },
    { name: 'BL', vMin: 0, vMax: 30, hStart: 180, hEnd: 360 },
    { name: 'BM', vMin: 30, vMax: 60, hStart: 180, hEnd: 360 },
    { name: 'BH', vMin: 60, vMax: 80, hStart: 180, hEnd: 360 },
    { name: 'BVH', vMin: 80, vMax: 90, hStart: 180, hEnd: 360 },
    { name: 'UL', vMin: 90, vMax: 100, hStart: 0, hEnd: 360 },
    { name: 'UH', vMin: 100, vMax: 180, hStart: 0, hEnd: 360 }
  ];

  // Draw cross-section (C0-C180 plane)
  zoneData.forEach(zone => {
    if (zone.hStart === 0 || zone.hStart === 180) {
      const rInner = radius * (zone.vMin / 90);
      const rOuter = radius * (zone.vMax / 90);
      const side = zone.hStart === 0 ? 1 : -1;

      ctx.fillStyle = zoneColors[zone.name];
      ctx.globalAlpha = 0.7;
      ctx.beginPath();

      // Draw wedge for this zone
      if (zone.vMin < 90) {
        // Downward zones
        ctx.arc(cx, cy, rOuter, -Math.PI / 2, Math.PI / 2 * side, side < 0);
        ctx.arc(cx, cy, rInner, Math.PI / 2 * side, -Math.PI / 2, side > 0);
      } else {
        // Upward zones
        ctx.arc(cx, cy, rOuter, Math.PI / 2, -Math.PI / 2, true);
        ctx.arc(cx, cy, rInner, -Math.PI / 2, Math.PI / 2, false);
      }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1.0;

      // Label
      const labelR = (rInner + rOuter) / 2;
      const labelX = cx + labelR * side * 0.5;
      const labelY = cy;

      ctx.fillStyle = '#000';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(zone.name, labelX, labelY);
    }
  });

  // Draw axes
  ctx.strokeStyle = isDark ? '#666' : '#999';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.lineTo(w, cy);
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.stroke();

  // Labels
  ctx.fillStyle = isDark ? '#eee' : '#333';
  ctx.font = '12px Arial';
  ctx.fillText('Forward (C0)', cx + radius + 30, cy + 5);
  ctx.fillText('Back (C180)', cx - radius - 30, cy + 5);
  ctx.fillText('Nadir (0°)', cx + 5, cy + radius + 15);
  ctx.fillText('Zenith (180°)', cx + 5, cy - radius - 5);
}

function drawZonalBarChart(zones, totalLumens) {
  const canvas = document.getElementById('zonal-bar-chart');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const isDark = document.body.classList.contains('dark-mode');

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
  ctx.fillRect(0, 0, w, h);

  const zoneOrder = ['FL', 'FM', 'FH', 'FVH', 'BL', 'BM', 'BH', 'BVH', 'UL', 'UH'];
  const zoneColors = {
    FL: '#4a90e2', FM: '#5aa3ef', FH: '#6bb6fc', FVH: '#7cc9ff',
    BL: '#e27a4a', BM: '#ef8d5a', BH: '#fca06b', BVH: '#ffb37c',
    UL: '#9b59b6', UH: '#b47bc6'
  };

  const maxLumens = Math.max(...zoneOrder.map(z => zones[z].lumens));
  const barWidth = (w - 100) / zoneOrder.length;
  const maxBarHeight = h - 120;

  // Title
  ctx.fillStyle = isDark ? '#eee' : '#333';
  ctx.font = 'bold 16px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('Zonal Lumens Distribution', w / 2, 30);

  zoneOrder.forEach((zoneName, idx) => {
    const zone = zones[zoneName];
    const barHeight = maxLumens > 0 ? (zone.lumens / maxLumens) * maxBarHeight : 0;
    const x = 60 + idx * barWidth;
    const y = h - 80 - barHeight;

    // Draw bar
    ctx.fillStyle = zoneColors[zoneName];
    ctx.fillRect(x, y, barWidth - 6, barHeight);

    // Border
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, barWidth - 6, barHeight);

    // Zone label
    ctx.fillStyle = isDark ? '#eee' : '#333';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(zoneName, x + barWidth / 2, h - 60);

    // Lumen value
    ctx.font = '10px Arial';
    ctx.fillText(`${zone.lumens.toFixed(0)}`, x + barWidth / 2, h - 45);

    // Percentage
    const pct = totalLumens > 0 ? (zone.lumens / totalLumens * 100).toFixed(1) : '0.0';
    ctx.font = '9px Arial';
    ctx.fillText(`${pct}%`, x + barWidth / 2, h - 30);
  });

  // Y-axis
  ctx.strokeStyle = isDark ? '#666' : '#999';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(50, 50);
  ctx.lineTo(50, h - 80);
  ctx.stroke();

  // Y-axis label
  ctx.fillStyle = isDark ? '#eee' : '#333';
  ctx.save();
  ctx.translate(20, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.font = '12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('Lumens (lm)', 0, 0);
  ctx.restore();
}

function drawIESNATypeDiagram(roadClass, grid) {
  const canvas = document.getElementById('iesna-type-diagram');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const isDark = document.body.classList.contains('dark-mode');

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isDark ? '#2a2a2a' : '#fff';
  ctx.fillRect(0, 0, w, h);

  const centerX = w / 2;
  const centerY = h - 40;
  const scale = 25; // pixels per mounting height

  // Draw mounting height grid lines
  ctx.strokeStyle = isDark ? '#444' : '#ddd';
  ctx.lineWidth = 1;

  for (let mh = 0; mh <= 6; mh++) {
    const x = centerX + mh * scale;
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, centerY);
    ctx.stroke();

    if (mh > 0) {
      const xLeft = centerX - mh * scale;
      ctx.beginPath();
      ctx.moveTo(xLeft, 40);
      ctx.lineTo(xLeft, centerY);
      ctx.stroke();
    }
  }

  // Draw Type I-V regions
  const types = [
    { name: 'Type I', streetMin: -1, streetMax: 1, houseMin: -1, houseMax: 1, color: '#4a90e2' },
    { name: 'Type II', streetMin: 1, streetMax: 1.75, houseMin: 0, houseMax: 1, color: '#5cb85c' },
    { name: 'Type III', streetMin: 1.75, streetMax: 2.75, houseMin: 0, houseMax: 1, color: '#ffc107' },
    { name: 'Type IV', streetMin: 2.75, streetMax: 6, houseMin: 0, houseMax: 1, color: '#fd7e14' },
    { name: 'Type V', streetMin: -3, streetMax: 3, houseMin: -3, houseMax: 3, color: '#9b59b6', symmetric: true }
  ];

  // Draw luminaire position
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(centerX, centerY, 6, 0, 2 * Math.PI);
  ctx.fill();

  // Draw street/house labels
  ctx.fillStyle = isDark ? '#eee' : '#333';
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('House Side', centerX - 100, 25);
  ctx.fillText('Street Side', centerX + 100, 25);
  ctx.fillText('LUMINAIRE', centerX, centerY + 25);

  // Draw mounting height labels
  ctx.font = '10px Arial';
  for (let mh = 1; mh <= 6; mh++) {
    ctx.fillText(`${mh}MH`, centerX + mh * scale, centerY + 15);
    if (mh <= 3) {
      ctx.fillText(`${mh}MH`, centerX - mh * scale, centerY + 15);
    }
  }

  // Draw type regions (simplified top view)
  ctx.globalAlpha = 0.3;

  types.forEach(type => {
    if (type.symmetric) {
      // Type V - circle
      ctx.fillStyle = type.color;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 3 * scale, 0, 2 * Math.PI);
      ctx.fill();
    } else {
      // Asymmetric types - draw distribution envelope
      const streetX = centerX + type.streetMax * scale;
      const houseX = type.houseMin === 0 ? centerX : centerX - type.houseMax * scale;
      const width = streetX - houseX;
      const yTop = centerY - 60;

      ctx.fillStyle = type.color;
      ctx.fillRect(houseX, yTop, width, 60);
    }
  });

  ctx.globalAlpha = 1.0;

  // Determine this luminaire's type (simplified)
  let detectedType = 'Type II';
  if (roadClass.iesType.includes('V')) detectedType = 'Type V';
  else if (roadClass.iesType.includes('IV')) detectedType = 'Type IV';
  else if (roadClass.iesType.includes('III')) detectedType = 'Type III';
  else if (roadClass.iesType.includes('II')) detectedType = 'Type II';
  else if (roadClass.iesType.includes('I')) detectedType = 'Type I';

  // Highlight this luminaire's classification
  const thisType = types.find(t => t.name === detectedType);
  if (thisType) {
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 1.0;

    if (thisType.symmetric) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, 3 * scale, 0, 2 * Math.PI);
      ctx.stroke();

      // Label
      ctx.fillStyle = '#ff0000';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('← YOUR LUMINAIRE: Type V', centerX, centerY - 3 * scale - 15);
    } else {
      const streetX = centerX + thisType.streetMax * scale;
      const houseX = thisType.houseMin === 0 ? centerX : centerX - thisType.houseMax * scale;
      const width = streetX - houseX;
      const yTop = centerY - 60;

      ctx.strokeRect(houseX, yTop, width, 60);

      // Label
      ctx.fillStyle = '#ff0000';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`← YOUR LUMINAIRE: ${detectedType}`, centerX + width / 2, yTop - 10);
    }
  }

  // Legend
  ctx.font = 'bold 11px Arial';
  ctx.textAlign = 'left';
  let legendY = 50;
  types.forEach(type => {
    ctx.fillStyle = type.color;
    ctx.fillRect(20, legendY, 15, 15);
    ctx.fillStyle = isDark ? '#eee' : '#333';
    ctx.fillText(type.name, 40, legendY + 12);
    legendY += 20;
  });
}
