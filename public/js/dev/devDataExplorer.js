// devDataExplorer.js - Data Explorer view for Dev Lab

import { state } from '../modules/globals.js';
import { devState } from './devState.js';

// Data Explorer
export function initDataExplorer() {
  // Currently, the Data Explorer just mirrors the loaded state.
  // It is updated whenever a file is loaded/cleared.
}

export function updateDataExplorer() {
  const inspector = document.getElementById('data-inspector');
  if (!inspector) return;

  if (!state.originalCandelaGrid) {
    inspector.textContent = 'No data loaded';
    return;
  }

  const data = {
    file: devState.loadedFile,
    horizontalAngles: state.horizontalAngles,
    verticalAngles: state.verticalAngles,
    gridDimensions: `${state.horizontalAngles.length} × ${state.verticalAngles.length}`,
    luminaireData: state.luminaireData,
    keywords: state.keywords
  };

  inspector.textContent = JSON.stringify(data, null, 2);
}
