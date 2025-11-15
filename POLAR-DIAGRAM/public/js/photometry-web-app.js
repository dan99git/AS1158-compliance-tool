import { PhotometryEngine } from './photometry-engine.js';
import { UIManager } from './ui-manager.js';
import { initAddons } from './addons/index.js';

const DEFAULT_OPTIONS = {
    root: typeof document !== 'undefined' ? document : null,
    autoLoadSample: true,
    exposeGlobal: true,
    sampleFilesEndpoint: '/api/sample-files',
    defaultFile: null,
    sampleFileDelay: 100
};

export class PhotometryWebApp {
    constructor(options = {}) {
        this.options = { ...DEFAULT_OPTIONS, ...options };
        this.root = this.options.root || DEFAULT_OPTIONS.root;

        this.uiManager = new UIManager({
            root: this.root,
            debug: this.options.debug
        });
        this.currentLuminaire = null;

        this.initialize();
    }

    initialize() {
        if (typeof window !== 'undefined' && this.options.exposeGlobal) {
            window.app = this;
            window.photometryApp = this;
        }

        this.uiManager.setupResponsiveNavigation();
        this.setupErrorHandling();
        initAddons();

        if (this.options.autoLoadSample) {
            setTimeout(() => {
                this.loadDefaultIESFile();
            }, this.options.sampleFileDelay);
        }
    }

    async loadDefaultIESFile() {
        const { defaultFile, sampleFilesEndpoint } = this.options;

        try {
            if (defaultFile) {
                await this.loadByUrl(defaultFile, defaultFile.split('/').pop());
                return;
            }

            const response = await fetch(sampleFilesEndpoint);

            if (!response.ok) {
                console.warn('Could not fetch sample files list:', response.status);
                return;
            }

            const sampleFiles = await response.json();
            if (!Array.isArray(sampleFiles) || sampleFiles.length === 0) {
                console.warn('No photometry files available from sample endpoint');
                return;
            }

            const firstFile = sampleFiles[0];
            await this.loadByUrl(firstFile.path, firstFile.name);
        } catch (error) {
            console.error('Error loading default photometry file:', error);
        }
    }

    async loadByUrl(url, name) {
        const fileResponse = await fetch(url);
        if (!fileResponse.ok) {
            console.warn(`Could not load photometry file: ${name} - Status: ${fileResponse.status}`);
            return;
        }

        const content = await fileResponse.text();
        const luminaire = await this.loadPhotometricFile(content, name);

        this.uiManager.addToFileList({
            name: `${name} (Default)`,
            content,
            luminaire
        });
    }

    async loadPhotometricFile(content, filename) {
        try {
            const luminaire = PhotometryEngine.parseFile(content, filename);
            const calculatedPhotometry = PhotometryEngine.calculatePhotometry(luminaire);
            luminaire.photometry = calculatedPhotometry;

            this.currentLuminaire = luminaire;
            this.uiManager.displayLuminaire(luminaire);
            this.fireEvent('fileLoaded', { filename, luminaire });
            return luminaire;
        } catch (error) {
            console.error('Error parsing photometric file:', error);
            if (this.uiManager) {
                this.uiManager.showToast(`Error parsing file: ${error.message}`);
            }
            this.fireEvent('fileError', { filename, error });
            throw error;
        }
    }

    exportLuminaireAsJSON() {
        if (!this.currentLuminaire) {
            this.uiManager.showToast('No file loaded');
            return;
        }

        try {
            const exportData = this.prepareJSONExport(this.currentLuminaire);
            const jsonString = JSON.stringify(exportData, null, 2);
            this.downloadFile(
                jsonString,
                `${this.currentLuminaire.metadata.filename || 'photometry'}.json`,
                'application/json'
            );
            this.uiManager.showToast('JSON export downloaded');
        } catch (error) {
            console.error('Export error:', error);
            this.uiManager.showToast(`Export failed: ${error.message}`);
        }
    }

    exportIntensitiesAsCSV() {
        if (!this.currentLuminaire) {
            this.uiManager.showToast('No file loaded');
            return;
        }

        try {
            const csvContent = this.prepareCSVExport(this.currentLuminaire);
            this.downloadFile(
                csvContent,
                `${this.currentLuminaire.metadata.filename || 'intensities'}.csv`,
                'text/csv'
            );
            this.uiManager.showToast('CSV export downloaded');
        } catch (error) {
            console.error('Export error:', error);
            this.uiManager.showToast(`Export failed: ${error.message}`);
        }
    }

    prepareJSONExport(luminaire) {
        const intensityValuesObj = {};
        for (const [key, value] of luminaire.intensityValues) {
            const [cStr, gStr] = String(key).split(',');
            const c = parseFloat(cStr);
            const g = parseFloat(gStr);
            intensityValuesObj[`${c},${g}`] = value;
        }

        return {
            metadata: {
                ...luminaire.metadata,
                exportedAt: new Date().toISOString()
            },
            photometry: {
                isAbsolute: luminaire.photometry.isAbsolute,
                luminousFlux: luminaire.photometry.luminousFlux.value,
                lor: luminaire.photometry.lor.value,
                dff: luminaire.photometry.dff.value,
                efficacy: luminaire.photometry.efficacy.value
            },
            geometry: {
                luminaire: luminaire.geometry,
                luminousOpening: luminaire.luminousOpeningGeometry
            },
            lamps: luminaire.lamps,
            angles: {
                gamma: luminaire.gammaAngles,
                c: luminaire.cPlanes
            },
            intensityValues: intensityValuesObj
        };
    }

    prepareCSVExport(luminaire) {
        let csv = 'C-Plane,Gamma,Intensity\n';
        for (const [key, value] of luminaire.intensityValues) {
            const [cStr, gStr] = String(key).split(',');
            const c = parseFloat(cStr);
            const g = parseFloat(gStr);
            csv += `${c},${g},${value}\n`;
        }
        return csv;
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    calculateRequiredLuminaires(avgIlluminance, area, maintenanceFactor = 0.8) {
        if (!this.currentLuminaire) {
            this.uiManager.showToast('No file loaded');
            return null;
        }

        const fluxLuminaire = this.currentLuminaire.photometry.luminousFlux.value;
        if (!fluxLuminaire) {
            this.uiManager.showToast('Luminous flux not available');
            return null;
        }

        return PhotometryEngine.calculateRequiredLuminaires(
            fluxLuminaire,
            maintenanceFactor,
            avgIlluminance,
            area
        );
    }

    calculateEnergyConsumption(dailyHours, pricePerKwh) {
        if (!this.currentLuminaire) {
            this.uiManager.showToast('No file loaded');
            return null;
        }

        const lamp = this.currentLuminaire.lamps[0];
        if (!lamp || !lamp.wattage) {
            this.uiManager.showToast('Lamp wattage not available');
            return null;
        }

        const totalWattage = lamp.wattage * (lamp.numberOfLamps || 1);
        const annualConsumption = PhotometryEngine.calculateAnnualPowerConsumption(totalWattage, dailyHours);
        const annualCost = PhotometryEngine.calculateEnergyCost(annualConsumption, pricePerKwh);

        return {
            totalWattage,
            annualConsumptionKwh: annualConsumption,
            annualCost
        };
    }

    setupErrorHandling() {
        window.addEventListener('error', (event) => {
            console.error('Global error:', event.error);
            this.uiManager.showToast('An unexpected error occurred');
        });

        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            this.uiManager.showToast('An unexpected error occurred');
            event.preventDefault();
        });
    }

    getCurrentLuminaire() {
        return this.currentLuminaire;
    }

    getAppInfo() {
        return {
            version: '3.3.0-web',
            currentFile: (this.currentLuminaire && this.currentLuminaire.metadata && this.currentLuminaire.metadata.filename) || null,
            fileFormat: (this.currentLuminaire && this.currentLuminaire.metadata && this.currentLuminaire.metadata.fileFormat) || null,
            isAbsolute: (this.currentLuminaire && this.currentLuminaire.photometry && this.currentLuminaire.photometry.isAbsolute) || null,
            hasIntensityData: (this.currentLuminaire && this.currentLuminaire.intensityValues && this.currentLuminaire.intensityValues.size > 0) || false
        };
    }

    addEventListener(event, callback) {
        switch (event) {
            case 'fileLoaded':
                this.onFileLoaded = callback;
                break;
            case 'fileError':
                this.onFileError = callback;
                break;
        }
    }

    fireEvent(event, data) {
        switch (event) {
            case 'fileLoaded':
                if (this.onFileLoaded) this.onFileLoaded(data);
                break;
            case 'fileError':
                if (this.onFileError) this.onFileError(data);
                break;
        }
    }
}
