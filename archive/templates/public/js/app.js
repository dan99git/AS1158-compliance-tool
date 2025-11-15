// Main Application Entry Point
// Coordinates the photometry engine and UI manager

import { PhotometryEngine } from './photometry-engine.js';
import { UIManager } from './ui-manager.js';

class PhotometryWebApp {
    constructor() {
        this.uiManager = new UIManager();
        this.currentLuminaire = null;
        
        this.initialize();
    }

    initialize() {
        // Make app instance available globally for UI callbacks
        window.app = this;
        window.photometryApp = this;
        
        // Initialize responsive navigation
        this.uiManager.setupResponsiveNavigation();
        
        // Set up error handling
        this.setupErrorHandling();
        
        console.log('🚀 Photometry Web App initialized');
        console.log('📁 Loading default IES file...');
        
        // Auto-load the default IES file with a small delay to ensure UI is ready
        setTimeout(() => {
            this.loadDefaultIESFile();
        }, 100);
    }

    async loadDefaultIESFile() {
        try {
            console.log('🔍 Fetching sample files list...');
            
            // Get list of available sample IES files
            const response = await fetch('/api/sample-files');
            console.log('📡 API response status:', response.status, response.statusText);
            
            if (!response.ok) {
                console.warn('⚠️ Could not fetch sample files list:', response.status);
                return;
            }
            
            const sampleFiles = await response.json();
            console.log('📋 Found sample files:', sampleFiles);
            
            if (sampleFiles.length === 0) {
                console.warn('⚠️ No IES files found in sample-ies-files folder');
                return;
            }
            
            // Load the first available IES file
            const firstFile = sampleFiles[0];
            console.log(`📊 Loading default IES file: ${firstFile.name} from ${firstFile.path}`);
            
            const fileResponse = await fetch(firstFile.path);
            console.log('📄 File response status:', fileResponse.status, fileResponse.statusText);
            
            if (fileResponse.ok) {
                const content = await fileResponse.text();
                console.log('📝 File content length:', content.length);
                
                const luminaire = await this.loadPhotometricFile(content, firstFile.name);
                console.log('🔬 Parsed luminaire:', luminaire ? 'SUCCESS' : 'FAILED');
                
                this.uiManager.addToFileList({ 
                    name: `${firstFile.name} (Default)`, 
                    content, 
                    luminaire 
                });
                this.uiManager.displayLuminaire(luminaire);
                console.log(`✅ Default IES file loaded successfully: ${firstFile.name}`);
            } else {
                console.warn(`⚠️ Could not load default IES file: ${firstFile.name} - Status: ${fileResponse.status}`);
            }
        } catch (error) {
            console.error('❌ Error loading default IES file:', error);
            console.error('❌ Stack trace:', error.stack);
        }
    }

    async loadPhotometricFile(content, filename) {
        try {
            console.log(`📊 Parsing photometric file: ${filename}`);
            
            // Parse the file using the photometry engine
            const luminaire = PhotometryEngine.parseFile(content, filename);
            
            // Debug: Log parsed data structure
            console.log('🔍 Debug - Parsed luminaire:', {
                photometry: luminaire.photometry,
                photometryType: typeof luminaire.photometry,
                luminousFlux: luminaire.photometry.luminousFlux,
                luminousFluxType: typeof luminaire.photometry.luminousFlux,
                lor: luminaire.photometry.lor,
                dff: luminaire.photometry.dff,
                efficacy: luminaire.photometry.efficacy
            });
            
            // Calculate photometric properties
            const calculatedPhotometry = PhotometryEngine.calculatePhotometry(luminaire);
            
            // Debug: Log calculated data structure
            console.log('🔍 Debug - Calculated photometry:', {
                calculated: calculatedPhotometry,
                luminousFlux: calculatedPhotometry.luminousFlux,
                luminousFluxValue: calculatedPhotometry.luminousFlux && calculatedPhotometry.luminousFlux.value,
                luminousFluxType: typeof (calculatedPhotometry.luminousFlux && calculatedPhotometry.luminousFlux.value)
            });
            
            luminaire.photometry = calculatedPhotometry;
            
            // Store current luminaire
            this.currentLuminaire = luminaire;
            
            // Display in UI
            this.uiManager.displayLuminaire(luminaire);
            
            // Log successful parsing
            console.log('✅ File parsed successfully');
            console.log('📋 Luminaire data:', {
                manufacturer: luminaire.metadata.manufacturer,
                catalogNumber: luminaire.metadata.catalogNumber,
                fileFormat: luminaire.metadata.fileFormat,
                numberOfCPlanes: luminaire.cPlanes.length,
                numberOfGammaAngles: luminaire.gammaAngles.length,
                numberOfIntensityValues: luminaire.intensityValues.size,
                isAbsolute: luminaire.photometry.isAbsolute
            });
            
            return luminaire;
            
        } catch (error) {
            console.error('❌ Error parsing photometric file:', error);
            console.error('🔍 Error stack:', error.stack);
            this.uiManager.showToast(`Error parsing file: ${error.message}`);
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
        // Convert Map to Object for JSON serialization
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
        // Global error handler
        window.addEventListener('error', (event) => {
            console.error('🚨 Global error:', event.error);
            this.uiManager.showToast('An unexpected error occurred');
        });

        // Promise rejection handler
        window.addEventListener('unhandledrejection', (event) => {
            console.error('🚨 Unhandled promise rejection:', event.reason);
            this.uiManager.showToast('An unexpected error occurred');
            event.preventDefault();
        });
    }

    // Debug helpers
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

    // API for external integrations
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

    // Trigger custom events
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

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new PhotometryWebApp();
    
    // Make app available for debugging
    window.photometryApp = app;
    
    // Development helpers
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        console.log('🔧 Development mode active');
        console.log('📝 Available debug commands:');
        console.log('  - window.photometryApp.getAppInfo()');
        console.log('  - window.photometryApp.getCurrentLuminaire()');
        
        // Add sample file loading for development
        window.loadSampleIES = () => {
            const sampleIES = `IESNA:LM-63-1995
[TEST] Sample IES File
[MANUFAC] Test Manufacturer
[LUMCAT] TEST001
[LUMINAIRE] Test Luminaire
[LAMP] LED 10W
TILT=NONE
1 1000 1.0 21 24 1 1 0 0 0
1.0 1.0 10.0
0 5 10 15 20 25 30 35 40 45 50 55 60 65 70 75 80 85 90 95 100
0 15 30 45 60 75 90 105 120 135 150 165 180 195 210 225 240 255 270 285 300 315 330 345
1000 950 900 850 800 750 700 650 600 550 500 450 400 350 300 250 200 150 100 50 0
900 850 800 750 700 650 600 550 500 450 400 350 300 250 200 150 100 50 25 0 0
800 750 700 650 600 550 500 450 400 350 300 250 200 150 100 75 50 25 0 0 0
700 650 600 550 500 450 400 350 300 250 200 150 100 75 50 25 0 0 0 0 0
600 550 500 450 400 350 300 250 200 150 100 75 50 25 0 0 0 0 0 0 0
500 450 400 350 300 250 200 150 100 75 50 25 0 0 0 0 0 0 0 0 0
400 350 300 250 200 150 100 75 50 25 0 0 0 0 0 0 0 0 0 0 0
300 250 200 150 100 75 50 25 0 0 0 0 0 0 0 0 0 0 0 0 0
200 150 100 75 50 25 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
100 75 50 25 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
50 25 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
25 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0`;
            
            // Use a properly formatted minimal IES file
            const properIES = `IESNA:LM-63-1995
[TEST] Working IES Test
[MANUFAC] Test Manufacturer
[LUMCAT] TEST001
[LUMINAIRE] Test Luminaire
[LAMP] LED 10W
TILT=NONE
1 1000 1.0 5 4 1 1 0 0 0
1.0 1.0 10.0
0 30 60 90 120
0 90 180 270
1000 800 600 400 0
950 750 550 350 0
900 700 500 300 0
850 650 450 250 0`;
            
            app.loadPhotometricFile(properIES, 'proper-sample.ies');
        };
        
        console.log('  - window.loadSampleIES() (loads test data)');
    }
});

export { PhotometryWebApp };
