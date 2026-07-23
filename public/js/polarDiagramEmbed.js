import { mountCandelaArrayPolar } from '/polar-viewer/js/visualization-array.js';
import { registerCandelaListener as registerAppCandelaListener } from './modules/dataDisplay.js';
import { state } from './modules/globals.js';

const REQUIRED_VIEWER_STYLES = [
  '/polar-viewer/css/libadwaita.css',
  '/polar-viewer/css/components.css',
  '/polar-viewer/css/main.css'
];

let mountedViewer = null;

function ensureViewerStyles() {
  const head = document.head || document.getElementsByTagName('head')[0];
  if (!head) return;
  REQUIRED_VIEWER_STYLES.forEach((href) => {
    if (!document.querySelector(`link[data-polar-viewer-style="${href}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.dataset.polarViewerStyle = href;
      head.appendChild(link);
    }
  });
}

function restoreHostScrollbars() {
  if (document.getElementById('polar-viewer-scroll-override')) {
    return;
  }
  const style = document.createElement('style');
  style.id = 'polar-viewer-scroll-override';
  style.textContent = `html, body { height: auto !important; overflow-y: auto !important; }
body { min-height: 100%; }`;
  document.head.appendChild(style);
}

function buildActiveCandelaValues() {
  const horizontalAngles = Array.isArray(state.horizontalAngles) ? state.horizontalAngles : [];
  const verticalAngles = Array.isArray(state.verticalAngles) ? state.verticalAngles : [];
  const activeGrid = state.tiltedCandelaGrid || state.originalCandelaGrid;

  if (activeGrid && typeof activeGrid.sampleBilinear === 'function' && horizontalAngles.length && verticalAngles.length) {
    return horizontalAngles.map(horizontalAngle => (
      verticalAngles.map(verticalAngle => {
        const value = activeGrid.sampleBilinear(horizontalAngle, verticalAngle);
        return Number.isFinite(value) ? value : null;
      })
    ));
  }

  return Array.isArray(state.candelaValues) ? state.candelaValues : [];
}

function buildHostApi() {
  return {
    get verticalAngles() {
      return Array.isArray(state.verticalAngles) ? state.verticalAngles : [];
    },
    get horizontalAngles() {
      return Array.isArray(state.horizontalAngles) ? state.horizontalAngles : [];
    },
    get luminousFlux() {
      const lamps = Number(state.luminaireData?.['Number of Lamps']);
      const lumensPerLamp = Number(state.luminaireData?.['Lumens per Lamp']);
      if (Number.isFinite(lamps) && Number.isFinite(lumensPerLamp)) {
        return lamps * lumensPerLamp;
      }
      return Number.isFinite(lumensPerLamp) ? lumensPerLamp : null;
    },
    getActiveCandelaGrid() {
      return buildActiveCandelaValues();
    },
    registerCandelaListener(callback) {
      return registerAppCandelaListener(() => {
        try {
          callback();
        } catch (error) {
          console.warn('[PolarDiagram] listener callback failed', error);
        }
      });
    }
  };
}

function mountPolarViewer() {
  if (mountedViewer) {
    return;
  }

  const mount = document.getElementById('polar-diagram-mount');
  if (!mount) return;

  ensureViewerStyles();
  restoreHostScrollbars();

  const hostApi = buildHostApi();
  mountedViewer = mountCandelaArrayPolar(hostApi, mount, {
    size: 900,
    isAbsolute: true
  });
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', mountPolarViewer, { once: true });
} else {
  mountPolarViewer();
}
