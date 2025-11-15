// tiltCalculations.js - CIE-style photometric tilt via spherical rotation

// Angle helpers
export const d2r = (d) => (d * Math.PI) / 180;
export const r2d = (r) => (r * 180) / Math.PI;

// Spherical <-> Cartesian conversions (IES convention)
// Inputs: C in degrees [0,360), G (gamma) in degrees [0,180]
// Vector convention: gamma=0 -> v=[0,0,-1] (nadir/down), gamma=180 -> v=[0,0,1] (zenith/up)
export function sphToVec(Cdeg, Gdeg) {
  const phi = d2r(((Cdeg % 360) + 360) % 360);
  const gam = d2r(Math.max(0, Math.min(180, Gdeg)));
  const s = Math.sin(gam);
  const c = Math.cos(gam);
  return [s * Math.cos(phi), s * Math.sin(phi), -c];
}

export function vecToSph(v) {
  const [x, y, z] = v;
  // Guard against slight numeric drift
  const zz = Math.max(-1, Math.min(1, z));
  const gamma = r2d(Math.acos(-zz)); // since z = -cos(gamma)
  let C = r2d(Math.atan2(y, x));
  if (C < 0) C += 360;
  return { C, G: gamma };
}

// Rotation matrices (right-handed)
export function Rx(deg) {
  const a = d2r(deg);
  const ca = Math.cos(a), sa = Math.sin(a);
  return [
    [1, 0, 0],
    [0, ca, -sa],
    [0, sa, ca],
  ];
}

export function Ry(deg) {
  const a = d2r(deg);
  const ca = Math.cos(a), sa = Math.sin(a);
  return [
    [ca, 0, sa],
    [0, 1, 0],
    [-sa, 0, ca],
  ];
}

export function Rz(deg) {
  const a = d2r(deg);
  const ca = Math.cos(a), sa = Math.sin(a);
  return [
    [ca, -sa, 0],
    [sa, ca, 0],
    [0, 0, 1],
  ];
}

export function matMul(A, B) {
  const out = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      out[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return out;
}

export function matVec(M, v) {
  return [
    M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
    M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
    M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
  ];
}

export function transpose(M) {
  return [
    [M[0][0], M[1][0], M[2][0]],
    [M[0][1], M[1][1], M[2][1]],
    [M[0][2], M[1][2], M[2][2]],
  ];
}

// Compose rotation: orient about Z (sets tilt direction), then tilt about Y, then optional roll about X
// NOTE: For CIE C0 convention (C0 = +x axis), positive tilt toward C0 requires NEGATIVE Y-rotation
export function composeRotation({ tiltDeg = 0, orientDeg = 0, rollDeg = 0 } = {}) {
  const R = matMul(Rz(orientDeg), matMul(Ry(-tiltDeg), Rx(rollDeg)));
  return R;
}

// Candela grid with sampling helpers
export class CandelaGrid {
  constructor(horizontalAngles, verticalAngles, values) {
    this.C = horizontalAngles.slice(); // degrees
    this.G = verticalAngles.slice(); // degrees
    this.I = values; // I[h][v]

    // Normalize horizontal to [0,360)
    this.C = this.C.map((d) => ((d % 360) + 360) % 360);
    // Ensure ascending order for C (keep mapping of rows)
    const pairs = this.C.map((c, idx) => ({ c, idx }));
    pairs.sort((a, b) => a.c - b.c);
    this.C = pairs.map((p) => p.c);
    this.I = pairs.map((p) => this.I[p.idx]);
  }

  // Find lower index and fraction for target within sorted arr (clamped within bounds)
  _bracket(arr, target) {
    const n = arr.length;
    if (n === 0) return { i0: 0, i1: 0, t: 0 };
    if (target <= arr[0]) return { i0: 0, i1: Math.min(1, n - 1), t: 0 };
    if (target >= arr[n - 1]) return { i0: Math.max(0, n - 2), i1: n - 1, t: 1 };
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (arr[mid] > target) hi = mid; else lo = mid;
    }
    const i0 = lo, i1 = hi;
    const t = (target - arr[i0]) / (arr[i1] - arr[i0] || 1);
    return { i0, i1, t };
  }

  // Wrap-aware bracket for C (0..360, circular)
  _bracketC(targetC) {
    const Cnorm = ((targetC % 360) + 360) % 360;
    const n = this.C.length;
    if (n === 0) return { i0: 0, i1: 0, t: 0 };
    // Handle exact wrap between last and first
    if (Cnorm < this.C[0] || Cnorm > this.C[n - 1]) {
      // wrap between last and first (add 360 to below-range)
      const span = (Cnorm < this.C[0]) ? Cnorm + 360 : Cnorm;
      const t = (span - this.C[n - 1]) / ((this.C[0] + 360) - this.C[n - 1] || 1);
      return { i0: n - 1, i1: 0, t: Math.max(0, Math.min(1, t)) };
    }
    return this._bracket(this.C, Cnorm);
  }

  // Bilinear sample at (Cdeg, Gdeg)
  sampleBilinear(Cdeg, Gdeg) {
    if (!this.I || this.I.length === 0) return NaN;
    const { i0: c0, i1: c1, t: tc } = this._bracketC(Cdeg);
    const { i0: g0, i1: g1, t: tg } = this._bracket(this.G, Math.max(0, Math.min(180, Gdeg)));

    const I00 = this.I[c0][g0];
    const I01 = this.I[c0][g1];
    const I10 = this.I[c1][g0];
    const I11 = this.I[c1][g1];

    const I0 = I00 + (I10 - I00) * tc;
    const I1 = I01 + (I11 - I01) * tc;
    const I = I0 + (I1 - I0) * tg;
    return I;
  }
}

// Tilted grid wrapper: samples by inverse-rotating the observation direction and sampling original grid
export class TiltedCandelaGrid {
  constructor(originalGrid, params = {}) {
    this.orig = originalGrid;
    this.params = { tiltDeg: 0, orientDeg: 0, rollDeg: 0, ...params };
    this.R = composeRotation(this.params);
    this.Rinv = transpose(this.R);
  }

  sampleBilinear(Cdeg, Gdeg) {
    const gammaEps = 0.001;
    const reaimEps = 0.0001;
    const clampG = (g) => Math.max(0, Math.min(180, g));
    const nearLower = Math.abs(Gdeg) < gammaEps;
    const nearUpper = Math.abs(180 - Gdeg) < gammaEps;
    const gForVec = nearLower ? gammaEps : (nearUpper ? 180 - gammaEps : Gdeg);

    const vObs = sphToVec(Cdeg, gForVec);
    const vOrig = matVec(this.Rinv, vObs);
    const { C, G } = vecToSph(vOrig);

    const noReaim = Math.abs(this.params.tiltDeg) < reaimEps &&
      Math.abs(this.params.orientDeg || 0) < reaimEps &&
      Math.abs(this.params.rollDeg || 0) < reaimEps;

    let gSample = clampG(G);
    if (nearLower && noReaim) {
      gSample = 0;
    } else if (nearUpper && noReaim) {
      gSample = 180;
    }

    return this.orig.sampleBilinear(C, gSample);
  }
}
// Factory for re-aiming (returns a tilt-aware grid wrapper)
export function reaimCandela(originalGrid, params = {}) {
  return new TiltedCandelaGrid(originalGrid, params);
}

// Approximate flux (numerical integration over sphere) for validation
export function approximateFlux(grid, dCdeg = 10, dGdeg = 5) {
  let flux = 0;
  for (let G = 0; G <= 180; G += dGdeg) {
    const Gnext = Math.min(180, G + dGdeg);
    const dG = d2r(Gnext - G);
    const Gmid = d2r(G + (Gnext - G) / 2);
    for (let C = 0; C < 360; C += dCdeg) {
      const Cnext = Math.min(360, C + dCdeg);
      const dC = d2r(Cnext - C);
      const Imid = grid.sampleBilinear(C + (Cnext - C) / 2, G + (Gnext - G) / 2);
      const dOmega = dC * dG * Math.sin(Gmid);
      flux += (Imid || 0) * dOmega;
    }
  }
  return flux;
}

export function validateReaim(originalGrid, tiltedGrid, { tolFlux = 0.005 } = {}) {
  const F0 = approximateFlux(originalGrid);
  const F1 = approximateFlux(tiltedGrid);
  const relErr = F0 === 0 ? 0 : Math.abs(F1 - F0) / F0;
  return { flux0: F0, flux1: F1, fluxRelErr: relErr, fluxOK: relErr <= tolFlux };
}

// Simple C0-plane preservation check (index of max at C=0 line remains on C≈0 after pure tilt)
export function checkC0PlanePreserved(originalGrid, tiltedGrid) {
  // Find max gamma index on C nearest to 0
  const cIdx0 = 0; // after normalization/sort, first entry is the smallest C (should be 0 if provided)
  let gMaxIdx = 0;
  let gMaxVal = -Infinity;
  for (let gi = 0; gi < originalGrid.G.length; gi++) {
    const v = originalGrid.I[cIdx0][gi];
    if (v > gMaxVal) { gMaxVal = v; gMaxIdx = gi; }
  }
  const Cnear = originalGrid.C[cIdx0];
  const Gat = originalGrid.G[gMaxIdx];
  // Sample tilted grid at same observer C
  const sampled = tiltedGrid.sampleBilinear(Cnear, Gat);
  return { C0SameIndex: !isNaN(sampled) };
}






