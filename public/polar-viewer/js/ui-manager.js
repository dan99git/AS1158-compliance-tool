// UI Manager - Handles user interface interactions and state management
// Replicates GTK4/Libadwaita navigation and page management

import { IntensityValuesModal, ExportMenu, DiagramZoom, AppMenu, PreferencesDialog } from './ui-components.js';
import { visualizer } from './visualization.js';
import { setActiveLuminaire, clearActiveLuminaire } from './modules/globals.js';
import { notifyCandelaListeners } from './modules/dataDisplay.js';

export class UIManager {
    constructor(options = {}) {
        this.root = options.root || (typeof document !== 'undefined' ? document : null);
        this.scope = this.root && this.root.querySelector ? this.root : (typeof document !== 'undefined' ? document : null);

        // Debug toggle (set window.PV_DEBUG=true in console to enable)
        if (options.debug !== undefined) {
            this.DEBUG = !!options.debug;
        } else {
            this.DEBUG = (typeof window !== 'undefined' && window.PV_DEBUG !== undefined) ? !!window.PV_DEBUG : true;
        }
        
        this.currentPage = 'welcome-page';
        this.sourcePanelOpen = false;
        
        this.initializeElements();
        this.setupEventListeners();
        this.setupFileHandling();
        
        // Initialize component managers
        this.appMenu = new AppMenu(this);
        this.diagramZoom = null; // Will be initialized when diagram is available
        // Use the singleton visualizer instance so unit mode toggles apply consistently
        this.visualization = (typeof window !== 'undefined' && window.visualizer) ? window.visualizer : visualizer;
    }

    dbg(level, ...args) {
        if (!this.DEBUG) return;
        const L = (console[level] ? level : 'log');
        console[L]('[UI]', ...args);
    }

    initializeElements() {
        // Initialize component managers
        this.loadedFiles = [];
        this.currentLuminaire = null;

        if (!this.scope) {
            this.dbg('warn', 'UIManager scope not found; DOM bindings skipped');
            return;
        }

        // Main containers
        this.app = this.scope.querySelector('.main-layout');
        this.sidebar = this.scope.querySelector('.sidebar');
        this.contentArea = this.scope.querySelector('.content-area');

        // Sidebar elements
        this.fileList = this.scope.querySelector('#file-list');
        this.sidebarAddBtn = this.scope.querySelector('#sidebar-add-btn');

        // Content areas for polar chart only
        this.polarContent = this.scope.querySelector('#polar-content');

        // File handling
        this.fileInput = this.scope.querySelector('#file-input');

        // Chart elements
        this.polarChart = this.scope.querySelector('#polar-chart');
        this.polarLegend = this.scope.querySelector('#polar-legend');
        this.intensityScaleToggle = this.scope.querySelector('#intensity-scale-toggle');

        this.dbg('log', 'initializeElements complete');
    }

    setupEventListeners() {
        // File handling
        if (this.sidebarAddBtn) this.sidebarAddBtn.addEventListener('click', () => this.openFileDialog());
        if (this.fileInput) this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

        // Intensity scale toggle
        if (this.intensityScaleToggle) {
            this.intensityScaleToggle.addEventListener('change', () => {
                this.onIntensityScaleToggle();
            });
        }

        // No external flip toggle; handled inside the canvas

        this.dbg('log', 'setupEventListeners complete');
    }

    onIntensityScaleToggle() {
        if (this.currentLuminaire) {
            this.renderPolarChart(this.currentLuminaire);
        }
    }
    

    setupFileHandling() {
        // Remove drag and drop since we don't have a drop zone in the new structure
        // File dialog will be triggered by the sidebar + button
    }

    openFileDialog() {
        this.dbg('log', 'openFileDialog');
        // Ensure we have a working hidden input, create if missing
        if (!this.fileInput) {
            this.dbg('warn', 'fileInput missing, creating one');
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.ies,.ldt,.csv';
            input.style.display = 'none';
            document.body.appendChild(input);
            input.addEventListener('change', (e) => this.handleFileSelect(e));
            this.fileInput = input;
        }
        try {
            this.fileInput.click();
        } catch (err) {
            this.dbg('error', 'fileInput.click failed', err);
        }
    }

    async handleFileSelect(event) {
        try {
            const file = event.target.files && event.target.files[0];
            if (!file) { this.dbg('warn', 'handleFileSelect: no file'); return; }
            this.dbg('groupCollapsed', `Upload start: ${file.name}`);
            this.dbg('log', 'file meta', { name: file.name, type: file.type, size: file.size });

            const filename = file.name;
            const isValid = /\.(ies|ldt|csv)$/i.test(filename);
            if (!isValid) {
                this.dbg('warn', 'Invalid extension');
                this.showToast('Please select an IES, LDT, or CSV file');
                this.fileInput.value='';
                this.dbg('groupEnd');
                return;
            }

            this.showLoading('Reading file...');
            console.time('readFileAsText');
            const content = await this.readFileAsText(file);
            console.timeEnd('readFileAsText');
            this.dbg('log', 'file content length', content ? content.length : 0);

            this.dbg('log', 'handoff -> photometryApp.loadPhotometricFile');
            console.time('parse+display');
            const luminaire = await window.photometryApp.loadPhotometricFile(content, filename);
            console.timeEnd('parse+display');

            this.addToFileList({ name: filename, content, luminaire });
            this.displayLuminaire(luminaire);

            this.hideLoading();
            this.showToast(`Loaded ${filename}`);
            this.dbg('log', 'Upload complete');
        } catch (e) {
            this.dbg('error', 'handleFileSelect error', e);
            this.hideLoading();
            this.showToast(`Error loading file: ${e.message}`);
        } finally {
            if (this.fileInput) this.fileInput.value='';
            this.dbg('groupEnd');
        }
    }

    readFileAsText(file) {
        this.dbg('log', 'readFileAsText start');
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => { this.dbg('log', 'readFileAsText onload'); resolve(e.target.result); };
            reader.onerror = (e) => { this.dbg('error', 'readFileAsText onerror', e); reject(new Error('Failed to read file')); };
            reader.onabort = () => { this.dbg('warn', 'readFileAsText aborted'); reject(new Error('Read aborted')); };
            try { reader.readAsText(file); } catch (err) { this.dbg('error', 'readFileAsText throw', err); reject(err); }
        });
    }

    loadPhotometricFile(content, filename) {
        this.dbg('log', 'UIManager.loadPhotometricFile called');
        if (window.photometryApp && window.photometryApp.loadPhotometricFile) {
            return window.photometryApp.loadPhotometricFile(content, filename);
        }
        return Promise.reject(new Error('Application not initialized'));
    }

    displayLuminaire(luminaire) {
        this.dbg('log', 'displayLuminaire called');
        this.currentLuminaire = luminaire;

        if (luminaire) {
            setActiveLuminaire(luminaire);
        } else {
            clearActiveLuminaire();
        }

        notifyCandelaListeners();
        
        // Render the polar chart only
        this.renderPolarChart(luminaire);
        
        this.dbg('log', 'displayLuminaire complete');
    }

    renderPolarChart(luminaire) {
        if (!this.polarChart || !luminaire) return;

        this.dbg('log', 'renderPolarChart (advanced)');

        // Use the advanced plotter for accurate C0/C180 and C90/C270 representation
        if (this.visualization && this.visualization.drawLightDistribution) {
            // Dynamically size the canvas to fit the container with comfortable margins
            try {
                const container = this.polarContent || this.polarChart.parentElement || document.querySelector('.tab-content-area');
                // Prefer viewport-constrained square to maximize visibility while keeping centered and proportional
                const containerRect = container ? container.getBoundingClientRect() : null;
                const availableW = containerRect ? containerRect.width : (this.polarChart.width || 640);
                const availableH = window.innerHeight ? window.innerHeight : (containerRect ? containerRect.height : 640);

                // Leave margins so the canvas doesn't touch card edges or header/footer areas
                const horizMargin = 72;
                const vertMargin = 200;

                const maxByW = Math.max(320, availableW - horizMargin);
                const maxByH = Math.max(320, availableH - vertMargin);

                // Target a larger square but cap to a sane max for big displays
                const desired = Math.max(1000, Math.min(Math.min(maxByW, maxByH), 1000));

                // Apply CSS size (for layout) and canvas size (for drawing)
                if (this.polarChart.style.width !== `${desired}px` || this.polarChart.style.height !== `${desired}px`) {
                    this.polarChart.style.width = `${desired}px`;
                    this.polarChart.style.height = `${desired}px`;
                }
                if (this.polarChart.width !== desired || this.polarChart.height !== desired) {
                    this.polarChart.width = desired;
                    this.polarChart.height = desired;
                }
            } catch (e) {
                // Fallback to existing size
            }

            this.visualization.drawLightDistribution(this.polarChart, luminaire);
        }

        // Legend and metrics are now drawn inside the canvas; clear any external containers if present
    if (this.polarLegend) this.polarLegend.innerHTML = '';
    const metrics = this.scope ? this.scope.querySelector('#polar-metrics') : null;
        if (metrics) metrics.textContent = '';
    }

    // File list management
    addToFileList(entry) {
        this.dbg('log', 'addToFileList', entry ? entry.name : 'undefined');
        const idx = this.loadedFiles.findIndex(f => f.name === entry.name);
        if (idx >= 0) this.loadedFiles.splice(idx, 1);
        this.loadedFiles.unshift(entry);
        this.currentLuminaire = entry.luminaire;
        this.renderFileList();
    }

    renderFileList() {
        if (!this.fileList) return;
        this.fileList.innerHTML = '';
        this.loadedFiles.forEach((f, i) => {
            const li = document.createElement('li');
            li.textContent = f.name;
            if (i === 0) li.classList.add('active');
            li.addEventListener('click', () => {
                this.dbg('log', 'fileList select', f.name);
                // Move selected to top
                this.loadedFiles.splice(i, 1);
                this.loadedFiles.unshift(f);
                this.currentLuminaire = f.luminaire;
                this.renderFileList();
                this.displayLuminaire(f.luminaire);
            });
            this.fileList.appendChild(li);
        });
    }

    // Toast notifications
    showToast(message) {
        this.dbg('log', 'Toast:', message);
        
        // Create toast element if it doesn't exist
        let toast = document.querySelector('.toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.className = 'toast';
            toast.style.cssText = `
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: #333;
                color: white;
                padding: 12px 20px;
                border-radius: 4px;
                z-index: 1000;
                transition: opacity 0.3s;
            `;
            document.body.appendChild(toast);
        }
        
        toast.textContent = message;
        toast.style.opacity = '1';
        
        setTimeout(() => {
            toast.style.opacity = '0';
        }, 3000);
    }

    showLoading(message = 'Loading...') {
        this.dbg('log', 'showLoading:', message);
        // Could add loading spinner here
    }

    hideLoading() {
        this.dbg('log', 'hideLoading');
        // Remove loading spinner
    }

    // Responsive navigation for mobile
    setupResponsiveNavigation() {
        const mediaQuery = window.matchMedia('(max-width: 768px)');
        const handleMobileView = (e) => {
            if (!this.app) return;
            if (e.matches) {
                this.app.classList.add('mobile-view');
            } else {
                this.app.classList.remove('mobile-view');
            }
        };
        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener('change', handleMobileView);
        } else {
            mediaQuery.addListener(handleMobileView);
        }
        handleMobileView(mediaQuery);
    }

    showPreferences() {
        try {
            const dialog = new PreferencesDialog(this);
            dialog.show();
        } catch (e) {
            this.showToast('Preferences not available');
        }
    }

    showAbout() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content about-dialog">
                <div class="modal-header">
                    <h2>About Photometry</h2>
                    <button class="modal-close-btn" onclick="this.closest('.modal-overlay').remove()">
                        <svg class="icon"><use href="#icon-close"></use></svg>
                    </button>
                </div>
                <div class="modal-body">
                    <div style="text-align: center; margin-bottom: var(--adw-space-lg);">
                        <svg class="app-icon" width="64" height="64">
                            <use href="#icon-photometry-large"></use>
                        </svg>
                    </div>
                    <h3>Photometry Web Viewer</h3>
                    <p><strong>Description:</strong> View IES and LDT photometric files in the browser.</p>
                </div>
                <div class="modal-footer">
                    <button class="primary-button" onclick="this.closest('.modal-overlay').remove()">Close</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.style.display = 'flex';
    }

}
