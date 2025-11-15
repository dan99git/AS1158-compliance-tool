import { initPlugin as initSampleCanvas } from './sample-canvas-plugin.js';

const registeredAddons = [
	initSampleCanvas
];

export function initAddons() {
	registeredAddons.forEach((initializer) => {
		try {
			if (typeof initializer === 'function') {
				initializer();
			}
		} catch (error) {
			console.error('[Addons] Failed to initialize addon', error);
		}
	});
}
