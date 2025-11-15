// UI Components - Complete implementations for all features
// Replaces "coming soon" placeholders with full functionality

export class IntensityValuesModal {
    constructor(luminaire, uiManager) {
        this.luminaire = luminaire;
        this.uiManager = uiManager;
        this.modal = null;
    }

    show() {
        this.createModal();
        this.populateTable();
        this.modal.style.display = 'flex';
    }

    createModal() {
        this.modal = document.createElement('div');
        this.modal.className = 'modal-overlay';
        this.modal.innerHTML = `
            <div class="modal-content intensity-modal">
                <div class="modal-header">
                    <h2>Intensity Values</h2>
                    <button class="modal-close-btn" onclick="this.closest('.modal-overlay').remove()">
                        <svg class="icon"><use href="#icon-close"></use></svg>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="table-controls">
                        <input type="text" id="intensity-filter" placeholder="Filter values..." class="filter-input">
                        <button class="export-table-btn" onclick="window.exportIntensityTable()">Export CSV</button>
                    </div>
                    <div class="intensity-table-container">
                        <table class="intensity-table" id="intensity-table">
                            <thead>
                                <tr>
                                    <th>C-Plane (°)</th>
                                    <th>Gamma (°)</th>
                                    <th>Intensity (cd)</th>
                                </tr>
                            </thead>
                            <tbody id="intensity-tbody">
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(this.modal);
        
        // Add filter functionality
        const filterInput = this.modal.querySelector('#intensity-filter');
        filterInput.addEventListener('input', (e) => this.filterTable(e.target.value));
        
        // Make export function available
        window.exportIntensityTable = () => this.exportToCSV();
    }

    populateTable() {
        const tbody = this.modal.querySelector('#intensity-tbody');
        tbody.innerHTML = '';

        for (const [key, intensity] of this.luminaire.intensityValues) {
            const [cStr, gStr] = String(key).split(',');
            const c = parseFloat(cStr);
            const g = parseFloat(gStr);
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${c}</td>
                <td>${g}</td>
                <td>${intensity.toFixed(2)}</td>
            `;
            tbody.appendChild(row);
        }
    }

    filterTable(filterText) {
        const rows = this.modal.querySelectorAll('#intensity-tbody tr');
        const filter = filterText.toLowerCase();

        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(filter) ? '' : 'none';
        });
    }

    exportToCSV() {
        if (window.photometryApp) {
            window.photometryApp.exportIntensitiesAsCSV();
            this.uiManager.showToast('Intensity values exported as CSV');
        }
    }
}

export class ExportMenu {
    constructor(luminaire, uiManager) {
        this.luminaire = luminaire;
        this.uiManager = uiManager;
        this.menu = null;
    }

    show(buttonElement) {
        this.createMenu();
        this.positionMenu(buttonElement);
        this.menu.style.display = 'block';
    }

    createMenu() {
        if (this.menu) {
            this.menu.remove();
        }

        this.menu = document.createElement('div');
        this.menu.className = 'export-menu';
        this.menu.innerHTML = `
            <div class="menu-section">
                <h4>Data Export</h4>
                <button class="menu-item" onclick="window.photometryApp.exportLuminaireAsJSON()">
                    <svg class="icon"><use href="#icon-export"></use></svg>
                    Export as JSON
                </button>
                <button class="menu-item" onclick="window.photometryApp.exportIntensitiesAsCSV()">
                    <svg class="icon"><use href="#icon-table"></use></svg>
                    Export Intensities (CSV)
                </button>
            </div>
            <div class="menu-section">
                <h4>Image Export</h4>
                <button class="menu-item" onclick="window.exportDiagramAsPNG()">
                    <svg class="icon"><use href="#icon-export"></use></svg>
                    Export Diagram (PNG)
                </button>
                <button class="menu-item" onclick="window.exportDiagramAsSVG()">
                    <svg class="icon"><use href="#icon-export"></use></svg>
                    Export Diagram (SVG)
                </button>
            </div>
        `;

        document.body.appendChild(this.menu);

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!this.menu.contains(e.target) && !e.target.closest('#export-btn')) {
                this.menu.style.display = 'none';
            }
        });

        // Add export functions
        window.exportDiagramAsPNG = () => this.exportDiagram('png');
        window.exportDiagramAsSVG = () => this.exportDiagram('svg');
    }

    positionMenu(buttonElement) {
        const rect = buttonElement.getBoundingClientRect();
        this.menu.style.position = 'fixed';
        this.menu.style.top = (rect.bottom + 5) + 'px';
        this.menu.style.right = (window.innerWidth - rect.right) + 'px';
    }

    async exportDiagram(format) {
        const canvas = document.getElementById('photometric-diagram');
        if (!canvas) {
            this.uiManager.showToast('No diagram to export');
            return;
        }

        try {
            if (format === 'png') {
                const dataURL = canvas.toDataURL('image/png');
                this.downloadDataURL(dataURL, `${this.luminaire.metadata.filename || 'diagram'}.png`);
            } else if (format === 'svg') {
                // Convert canvas to SVG (simplified)
                const svgData = this.canvasToSVG(canvas);
                this.downloadString(svgData, `${this.luminaire.metadata.filename || 'diagram'}.svg`, 'image/svg+xml');
            }
            
            this.uiManager.showToast(`Diagram exported as ${format.toUpperCase()}`);
            this.menu.style.display = 'none';
        } catch (error) {
            this.uiManager.showToast(`Export failed: ${error.message}`);
        }
    }

    downloadDataURL(dataURL, filename) {
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataURL;
        link.click();
    }

    downloadString(data, filename, mimeType) {
        const blob = new Blob([data], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = filename;
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
    }

    canvasToSVG(canvas) {
        const ctx = canvas.getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        // Simple SVG wrapper for the canvas image
        return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${canvas.width}" height="${canvas.height}" xmlns="http://www.w3.org/2000/svg">
    <image width="${canvas.width}" height="${canvas.height}" href="${canvas.toDataURL()}"/>
</svg>`;
    }
}

export class DiagramZoom {
    constructor(canvas, uiManager) {
        this.canvas = canvas;
        this.uiManager = uiManager;
        this.isZoomed = false;
        this.originalSize = { width: canvas.width, height: canvas.height };
    }

    toggle() {
        if (this.isZoomed) {
            this.zoomOut();
        } else {
            this.zoomIn();
        }
    }

    zoomIn() {
        const modal = document.createElement('div');
        modal.className = 'zoom-modal';
        modal.innerHTML = `
            <div class="zoom-content">
                <div class="zoom-header">
                    <h3>Light Distribution Diagram</h3>
                    <button class="zoom-close" onclick="this.closest('.zoom-modal').remove()">
                        <svg class="icon"><use href="#icon-close"></use></svg>
                    </button>
                </div>
                <div class="zoom-canvas-container">
                    <canvas id="zoomed-diagram" width="800" height="800"></canvas>
                </div>
                <div class="zoom-controls">
                    <button onclick="window.zoomDiagramIn()">Zoom In</button>
                    <button onclick="window.zoomDiagramOut()">Zoom Out</button>
                    <button onclick="window.resetZoom()">Reset</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Copy the original canvas to the zoomed version
        const zoomedCanvas = modal.querySelector('#zoomed-diagram');
        const zoomedCtx = zoomedCanvas.getContext('2d');
        zoomedCtx.drawImage(this.canvas, 0, 0, 800, 800);

        // Redraw with higher resolution if visualizer is available
        if (window.visualizer && window.photometryApp.currentLuminaire) {
            window.visualizer.drawLightDistribution(zoomedCanvas, window.photometryApp.currentLuminaire);
        }

        this.isZoomed = true;

        // Add zoom controls
        let zoomLevel = 1;
        window.zoomDiagramIn = () => {
            zoomLevel *= 1.2;
            zoomedCanvas.style.transform = `scale(${zoomLevel})`;
        };
        window.zoomDiagramOut = () => {
            zoomLevel *= 0.8;
            zoomedCanvas.style.transform = `scale(${zoomLevel})`;
        };
        window.resetZoom = () => {
            zoomLevel = 1;
            zoomedCanvas.style.transform = `scale(${zoomLevel})`;
        };
    }

    zoomOut() {
        const modal = document.querySelector('.zoom-modal');
        if (modal) {
            modal.remove();
        }
        this.isZoomed = false;
    }
}

export class AppMenu {
    constructor(uiManager) {
        this.uiManager = uiManager;
        this.menu = null;
        this.isOpen = false;
    }

    toggle(buttonElement) {
        if (this.isOpen) {
            this.close();
        } else {
            this.show(buttonElement);
        }
    }

    show(buttonElement) {
        this.createMenu();
        this.positionMenu(buttonElement);
        this.menu.style.display = 'block';
        this.isOpen = true;
    }

    close() {
        if (this.menu) {
            this.menu.style.display = 'none';
        }
        this.isOpen = false;
    }

    createMenu() {
        if (this.menu) {
            this.menu.remove();
        }

        this.menu = document.createElement('div');
        this.menu.className = 'app-menu-dropdown';
        this.menu.innerHTML = `
            <div class="menu-section">
                <button class="menu-item" onclick="window.photometryApp.uiManager.showPreferences()">
                    <svg class="icon"><use href="#icon-preferences"></use></svg>
                    Preferences
                </button>
                <button class="menu-item" onclick="window.photometryApp.uiManager.showAbout()">
                    <svg class="icon"><use href="#icon-about"></use></svg>
                    About
                </button>
            </div>
            <div class="menu-section">
                <button class="menu-item" onclick="window.loadSampleIES && window.loadSampleIES()">
                    <svg class="icon"><use href="#icon-upload"></use></svg>
                    Load Sample File
                </button>
            </div>
            <div class="menu-section">
                <button class="menu-item" onclick="window.open('https://github.com/dlippok/photometric-viewer', '_blank')">
                    <svg class="icon"><use href="#icon-about"></use></svg>
                    GitHub Repository
                </button>
            </div>
        `;

        document.body.appendChild(this.menu);

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!this.menu.contains(e.target) && !e.target.closest('#app-menu-btn')) {
                this.close();
            }
        });
    }

    positionMenu(buttonElement) {
        const rect = buttonElement.getBoundingClientRect();
        this.menu.style.position = 'fixed';
        this.menu.style.top = (rect.bottom + 5) + 'px';
        this.menu.style.right = (window.innerWidth - rect.right) + 'px';
    }
}

export class PreferencesDialog {
    constructor(uiManager) {
        this.uiManager = uiManager;
        this.dialog = null;
    }

    show() {
        this.createDialog();
        this.dialog.style.display = 'flex';
    }

    createDialog() {
        this.dialog = document.createElement('div');
        this.dialog.className = 'modal-overlay';
        this.dialog.innerHTML = `
            <div class="modal-content preferences-dialog">
                <div class="modal-header">
                    <h2>Preferences</h2>
                    <button class="modal-close-btn" onclick="this.closest('.modal-overlay').remove()">
                        <svg class="icon"><use href="#icon-close"></use></svg>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="preferences-section">
                        <h3>Display</h3>
                        <div class="preference-item">
                            <label>
                                <input type="checkbox" id="show-legend" checked>
                                Show diagram legend
                            </label>
                        </div>
                        <div class="preference-item">
                            <label>
                                <input type="checkbox" id="show-values" checked>
                                Show angle values
                            </label>
                        </div>
                        <div class="preference-item">
                            <label>
                                Theme:
                                <select id="theme-select">
                                    <option value="auto">Auto (System)</option>
                                    <option value="light">Light</option>
                                    <option value="dark">Dark</option>
                                </select>
                            </label>
                        </div>
                    </div>
                    <div class="preferences-section">
                        <h3>Units</h3>
                        <div class="preference-item">
                            <label>
                                Default length units:
                                <select id="units-select">
                                    <option value="meters">Meters</option>
                                    <option value="feet">Feet</option>
                                    <option value="millimeters">Millimeters</option>
                                </select>
                            </label>
                        </div>
                        <div class="preference-item">
                            <label>
                                Intensity units:
                                <select id="intensity-units">
                                    <option value="auto">Auto (from file)</option>
                                    <option value="cd">Candela (cd)</option>
                                    <option value="cd/klm">Candela per kilolumen (cd/klm)</option>
                                </select>
                            </label>
                        </div>
                    </div>
                    <div class="preferences-section">
                        <h3>Export</h3>
                        <div class="preference-item">
                            <label>
                                Default image format:
                                <select id="export-format">
                                    <option value="png">PNG</option>
                                    <option value="svg">SVG</option>
                                </select>
                            </label>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="primary-button" onclick="window.savePreferences()">Save</button>
                    <button class="action-button" onclick="this.closest('.modal-overlay').remove()">Cancel</button>
                </div>
            </div>
        `;

        document.body.appendChild(this.dialog);

        // Load current preferences
        this.loadPreferences();

        // Save preferences function
        window.savePreferences = () => {
            this.savePreferences();
            this.dialog.remove();
            this.uiManager.showToast('Preferences saved');
        };
    }

    loadPreferences() {
        // Load from localStorage or defaults
        const prefs = JSON.parse(localStorage.getItem('photometry-preferences') || '{}');
        
        const showLegend = this.dialog.querySelector('#show-legend');
        const showValues = this.dialog.querySelector('#show-values');
        const themeSelect = this.dialog.querySelector('#theme-select');
        const unitsSelect = this.dialog.querySelector('#units-select');
        const exportFormat = this.dialog.querySelector('#export-format');
        const intensityUnits = this.dialog.querySelector('#intensity-units');

        showLegend.checked = prefs.showLegend !== false;
        showValues.checked = prefs.showValues !== false;
        themeSelect.value = prefs.theme || 'auto';
        unitsSelect.value = prefs.units || 'meters';
        exportFormat.value = prefs.exportFormat || 'png';
        // Prefer dedicated key if previously set by visualizer
        const storedUnitMode = (function() { try { return localStorage.getItem('photometry-intensity-unit'); } catch { return null; } })();
        intensityUnits.value = prefs.intensityUnit || storedUnitMode || 'auto';
    }

    savePreferences() {
        const prefs = {
            showLegend: this.dialog.querySelector('#show-legend').checked,
            showValues: this.dialog.querySelector('#show-values').checked,
            theme: this.dialog.querySelector('#theme-select').value,
            units: this.dialog.querySelector('#units-select').value,
            exportFormat: this.dialog.querySelector('#export-format').value,
            intensityUnit: this.dialog.querySelector('#intensity-units').value
        };

        localStorage.setItem('photometry-preferences', JSON.stringify(prefs));

        // Apply preferences immediately
        if (window.visualizer) {
            window.visualizer.plotter.updateSettings({
                showLegend: prefs.showLegend,
                showValues: prefs.showValues
            });
            if (typeof window.visualizer.setIntensityUnitMode === 'function') {
                try { localStorage.setItem('photometry-intensity-unit', prefs.intensityUnit); } catch {}
                window.visualizer.setIntensityUnitMode(prefs.intensityUnit);
            }
        }
        // Re-render the current diagram to reflect new unit scaling
        if (this.uiManager && typeof this.uiManager.renderPolarChart === 'function' && this.uiManager.currentLuminaire) {
            this.uiManager.renderPolarChart(this.uiManager.currentLuminaire);
        }
    }
}

// Expose commonly used components to window for non-module consumers
window.IntensityValuesModal = IntensityValuesModal;
window.ExportMenu = ExportMenu;
window.DiagramZoom = DiagramZoom;
window.AppMenu = AppMenu;
window.PreferencesDialog = PreferencesDialog;
