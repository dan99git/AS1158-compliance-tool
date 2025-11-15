// Listener registry for candela grid updates

import { getActiveCandelaGrid, getStateSnapshot, hasActiveCandelaGrid } from './globals.js';

const listeners = new Set();

export function registerCandelaListener(callback) {
	if (typeof callback !== 'function') {
		console.warn('[CandelaRegistry] registerCandelaListener called without a function');
		return () => {};
	}

	listeners.add(callback);

	return () => {
		listeners.delete(callback);
	};
}

export function notifyCandelaListeners() {
	if (!listeners.size) return;

	const grid = getActiveCandelaGrid();
	const snapshot = getStateSnapshot();

	listeners.forEach((listener) => {
		try {
			listener(grid, snapshot);
		} catch (error) {
			console.error('[CandelaRegistry] listener error', error);
		}
	});
}

export function hasListeners() {
	return listeners.size > 0;
}

export function emitIfReady() {
	if (!hasActiveCandelaGrid()) return;
	notifyCandelaListeners();
}
