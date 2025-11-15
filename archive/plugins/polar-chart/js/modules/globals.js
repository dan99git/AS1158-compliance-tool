// Global state shared between the core viewer and addon plugins

export const state = {
	luminaire: null,
	metadata: null,
	verticalAngles: [],
	horizontalAngles: [],
	grid: null,
	lastUpdated: null,
	canvas: {
		width: 900,
		height: 900
	}
};

export function setActiveLuminaire(luminaire) {
	if (!luminaire) {
		clearActiveLuminaire();
		return null;
	}

	const verticalAngles = Array.isArray(luminaire.gammaAngles)
		? [...luminaire.gammaAngles]
		: [];
	const horizontalAngles = Array.isArray(luminaire.cPlanes)
		? [...luminaire.cPlanes]
		: [];

	const grid = buildCandelaGrid(luminaire, verticalAngles, horizontalAngles);

	state.luminaire = luminaire;
	state.metadata = luminaire.metadata || null;
	state.verticalAngles = verticalAngles;
	state.horizontalAngles = horizontalAngles;
	state.grid = grid;
	state.lastUpdated = Date.now();

	return state.grid;
}

export function clearActiveLuminaire() {
	state.luminaire = null;
	state.metadata = null;
	state.verticalAngles = [];
	state.horizontalAngles = [];
	state.grid = null;
	state.lastUpdated = Date.now();
}

export function getActiveCandelaGrid() {
	return state.grid;
}

export function hasActiveCandelaGrid() {
	return Array.isArray(state.grid) && state.grid.length > 0;
}

export function buildCandelaGrid(luminaire, verticalAngles, horizontalAngles) {
	if (!luminaire || !Array.isArray(verticalAngles) || !Array.isArray(horizontalAngles)) {
		return null;
	}

	const grid = verticalAngles.map(() => new Array(horizontalAngles.length).fill(0));
	const values = luminaire.intensityValues instanceof Map ? luminaire.intensityValues : new Map();

	verticalAngles.forEach((gamma, row) => {
		horizontalAngles.forEach((cPlane, col) => {
			const key = `${cPlane},${gamma}`;
			const value = values.get(key);
			grid[row][col] = typeof value === 'number' && !Number.isNaN(value) ? value : 0;
		});
	});

	return grid;
}

export function getStateSnapshot() {
	return {
		luminaire: state.luminaire,
		metadata: state.metadata,
		verticalAngles: [...state.verticalAngles],
		horizontalAngles: [...state.horizontalAngles],
		grid: state.grid,
		lastUpdated: state.lastUpdated,
		canvas: { ...state.canvas }
	};
}

export function setCanvasDimensions(width, height) {
	if (typeof width !== 'number' || typeof height !== 'number') {
		return;
	}
	state.canvas.width = width;
	state.canvas.height = height;
	state.lastUpdated = Date.now();
}
