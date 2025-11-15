import { registerCandelaListener } from '../modules/dataDisplay.js';
import { getActiveCandelaGrid, getStateSnapshot, hasActiveCandelaGrid } from '../modules/globals.js';

let unsubscribe = null;

export function initPlugin() {
	unsubscribe = registerCandelaListener(onCandelaChange);
	if (hasActiveCandelaGrid()) {
		onCandelaChange(getActiveCandelaGrid(), getStateSnapshot());
	}
}

function onCandelaChange(grid, globalState) {
	if (!Array.isArray(grid) || !grid.length) {
		return;
	}

	const canvas = document.querySelector('[data-addon-canvas="sample"]');
	if (!canvas) {
		// No dedicated surface provided; do nothing.
		return;
	}

	const ctx = canvas.getContext('2d');
	if (!ctx) return;

	const { width, height } = globalState.canvas || { width: canvas.width, height: canvas.height };
	if (canvas.width !== width || canvas.height !== height) {
		canvas.width = width;
		canvas.height = height;
	}

	ctx.clearRect(0, 0, canvas.width, canvas.height);
	ctx.save();
	ctx.fillStyle = '#444';
	ctx.font = '16px sans-serif';
	ctx.fillText('Sample Addon', 24, 40);
	ctx.fillText(`Vertical angles: ${globalState.verticalAngles.length}`, 24, 70);
	ctx.fillText(`Horizontal angles: ${globalState.horizontalAngles.length}`, 24, 100);
	ctx.restore();
}

export function disposePlugin() {
	if (typeof unsubscribe === 'function') {
		unsubscribe();
		unsubscribe = null;
	}
}
