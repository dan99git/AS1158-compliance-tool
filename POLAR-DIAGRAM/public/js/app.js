// Main Application Entry Point
// Coordinates the photometry engine and UI manager

import { PhotometryEngine } from './photometry-engine.js';
import { UIManager } from './ui-manager.js';
import { initAddons } from './addons/index.js';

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

    // Initialize addon plugins
    initAddons();
        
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

                import { PhotometryWebApp } from './photometry-web-app.js';

                // Initialize the application when DOM is ready
                document.addEventListener('DOMContentLoaded', () => {
                    const app = new PhotometryWebApp();

                    if (typeof window !== 'undefined') {
                        window.photometryApp = app;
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
                0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
                0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
                0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
                0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0`;
                            app.loadPhotometricFile(sampleIES, 'Sample.ies');
                        };
                    }
                });
                catalogNumber: luminaire.metadata.catalogNumber,
