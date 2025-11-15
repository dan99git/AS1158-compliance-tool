// Standalone array-contract driven polar diagram module.
// Provides identical visuals / behavior to existing visualization.js (flip, sectors, legend, metrics)
// but sources data from a host API contract exposing verticalAngles[], horizontalAngles[],
// getActiveCandelaGrid() -> number[H][V], and registerCandelaListener(cb) returning an unsubscribe.
// Non-destructive: does not modify the original implementation; instead adapts the tabular grid
// into a luminaire-like object expected by LightDistributionPlotter.

import { LightDistributionPlotter, VisualizationManager } from './visualization.js';
import { LightDistributionPlotterTheme } from './plotterSettings.js';

/**
 * Adapter that wraps the candela grid contract to mimic the luminaire interface the plotter expects.
 * We build Maps for each C-plane (horizontal angle) keyed by gamma (vertical angle) with candela values.
 */
class CandelaGridLuminaireAdapter {
    constructor(verticalAngles, horizontalAngles, grid2d, options = {}) {
        this.verticalAngles = Array.from(verticalAngles || []); // gamma angles
        this.horizontalAngles = Array.from(horizontalAngles || []); // C-planes
        this.grid = grid2d || []; // [H][V]
        // Provide cPlanes property for plotter discovery
        this.cPlanes = this.horizontalAngles.map(h => normalizeAngle(h));
        // Photometry meta minimal stub
        this.photometry = {
            isAbsolute: options.isAbsolute ?? true,
            luminousFlux: { value: options.luminousFlux ?? null }
        };
    }

    /** Returns Map<gammaAngle, candela> for requested (possibly approximate) C angle */
    getValuesForCAngle(requestedCAngle) {
        if (!this.horizontalAngles.length || !this.verticalAngles.length || !this.grid.length) {
            return new Map();
        }
        const target = nearestAngle(this.horizontalAngles, requestedCAngle);
        const hIndex = this.horizontalAngles.indexOf(target);
        if (hIndex < 0 || hIndex >= this.grid.length) return new Map();
        const row = this.grid[hIndex] || [];
        const map = new Map();
        for (let v = 0; v < this.verticalAngles.length; v++) {
            map.set(this.verticalAngles[v], row[v] ?? 0);
        }
        return map;
    }
}

function normalizeAngle(a) { return ((a % 360) + 360) % 360; }
function nearestAngle(list, target) {
    const norm = normalizeAngle(target);
    let best = list[0];
    let bestDiff = Infinity;
    for (const a of list) {
        const na = normalizeAngle(a);
        const diff = Math.min(Math.abs(na - norm), 360 - Math.abs(na - norm));
        if (diff < bestDiff) { bestDiff = diff; best = a; }
    }
    return best;
}

/**
 * Mount function: creates a canvas inside mountEl (or uses provided canvas), subscribes to host updates,
 * and renders with identical visuals as the existing plot using the adapter.
 *
 * hostApi contract:
 *  - verticalAngles: number[]
 *  - horizontalAngles: number[]
 *  - getActiveCandelaGrid(): number[][] (indexed [h][v])
 *  - registerCandelaListener(cb:()=>void): () => void (unsubscribe)
 */
export function mountCandelaArrayPolar(hostApi, mountEl, options = {}) {
    if (!hostApi) throw new Error('hostApi required');
    if (!mountEl) throw new Error('mount element required');

    const canvas = options.canvas || document.createElement('canvas');
    if (!options.canvas) {
        canvas.width = options.size || 600;
        canvas.height = options.size || 600;
        canvas.style.width = canvas.width + 'px';
        canvas.style.height = canvas.height + 'px';
        mountEl.appendChild(canvas);
    }

    // Independent manager/plotter (do not reuse global visualizer)
    const manager = new VisualizationManager();
    // Force legend on & values on; keep theme consistent
    const coord = [80,80,80,1];
    const text = [32,32,32,1];
    manager.plotter.updateSettings({ theme: new LightDistributionPlotterTheme({ coordinateColor: coord, textColor: text }) });

    function render() {
        const vAngles = hostApi.verticalAngles || [];
        const hAngles = hostApi.horizontalAngles || [];
        const grid = hostApi.getActiveCandelaGrid ? hostApi.getActiveCandelaGrid() : [];
        const adapter = new CandelaGridLuminaireAdapter(vAngles, hAngles, grid, {
            luminousFlux: options.luminousFlux ?? hostApi.luminousFlux,
            isAbsolute: options.isAbsolute
        });
        manager.drawLightDistribution(canvas, adapter);
    }

    render();
    const unsubscribe = hostApi.registerCandelaListener ? hostApi.registerCandelaListener(render) : () => {};

    return {
        canvas,
        update: render,
        destroy() { unsubscribe(); if (!options.canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas); },
        manager
    };
}

// Utility to create a mock host from raw arrays & (optionally) mutate for testing.
export function createMockCandelaHost(verticalAngles, horizontalAngles, grid2d) {
    const listeners = new Set();
    const api = {
        verticalAngles: Array.from(verticalAngles || []),
        horizontalAngles: Array.from(horizontalAngles || []),
        getActiveCandelaGrid() { return grid2d; },
        registerCandelaListener(cb) { listeners.add(cb); return () => listeners.delete(cb); },
        _notify() { listeners.forEach(cb => { try { cb(); } catch(e) { console.warn(e); } }); },
        replaceGrid(newGrid) { grid2d = newGrid; this._notify(); }
    };
    return api;
}

// Lightweight CSV parser for candela grid in the canonical layout (γ header, then C-plane columns).
export function parseCandelaCSV(text) {
    // Expect first row: gamma,C0,C15,...
    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (!lines.length) return { verticalAngles: [], horizontalAngles: [], grid: [] };
    const header = lines[0].split(',').map(s => s.trim());
    if (header.length < 2) return { verticalAngles: [], horizontalAngles: [], grid: [] };
    // First column header should contain γ
    const hAngles = header.slice(1).map(h => normalizeAngle(parseFloat(h.replace(/[^0-9.\-]/g,'')) || 0));
    const vAngles = []; // gamma
    const rowsByH = hAngles.map(() => []);

    for (let i=1;i<lines.length;i++) {
        const parts = lines[i].split(',');
        if (parts.length !== header.length) continue; // skip malformed
        const gammaRaw = parts[0].replace(/[^0-9.\-]/g,'');
        if (gammaRaw === '') continue;
        const gamma = parseFloat(gammaRaw);
        if (isNaN(gamma)) continue;
        vAngles.push(gamma);
        for (let c=1;c<parts.length;c++) {
            const val = parseFloat(parts[c].replace(/[^0-9.\-]/g,'')) || 0;
            rowsByH[c-1].push(val);
        }
    }
    return { verticalAngles: vAngles, horizontalAngles: hAngles, grid: rowsByH };
}
