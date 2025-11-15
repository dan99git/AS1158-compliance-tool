# IES Compliance Tool - Detailed Refactoring Plan

Based on our discussion and code review, I've developed a comprehensive refactoring plan to address the maintainability, extensibility, and technical debt issues in your IES Compliance Tool. This plan is organized into phases to ensure a methodical approach while maintaining functionality throughout the process.

## Architectural Vision

```mermaid
graph TD
    subgraph "Application Core"
        State[State Manager] --> Models
        Models --> Services
        Services --> Calculations
    end
    
    subgraph "UI Layer"
        Components --> Views
        Views --> State
    end
    
    subgraph "Data Layer"
        FileIO[File Operations] --> State
        FileIO --> API[API Client]
    end
    
    API --> Backend[Express Backend]
```

## Phase 1: Foundation - State Management & Core Architecture (2-3 weeks)

### 1.1 Implement State Manager

Create a centralized state manager that decouples data from UI and enforces a unidirectional data flow.

```javascript
// state/StateManager.js
export class StateManager {
    #state = {};
    #subscribers = [];
    
    constructor(initialState = {}) {
        this.#state = { ...initialState };
    }
    
    getState() {
        return { ...this.#state }; // Return copy to prevent direct mutations
    }
    
    updateState(selector, newData) {
        // Update only a specific section of state
        this.#state = {
            ...this.#state,
            [selector]: {
                ...this.#state[selector],
                ...newData
            }
        };
        this.notifySubscribers();
    }
    
    // Replace entire state (use sparingly)
    setState(newState) {
        this.#state = { ...newState };
        this.notifySubscribers();
    }
    
    subscribe(callback) {
        this.#subscribers.push(callback);
        return () => {
            this.#subscribers = this.#subscribers.filter(cb => cb !== callback);
        };
    }
    
    notifySubscribers() {
        this.#subscribers.forEach(callback => callback(this.#state));
    }
}
```

### 1.2 Define Clear Domain Models

Create typed models that represent the core data structures:

```javascript
// models/LuminaireData.js
export class LuminaireData {
    constructor(data = {}) {
        this.numberOfLamps = data.numberOfLamps || 0;
        this.lumensPerLamp = data.lumensPerLamp || 0;
        this.candelaMultiplier = data.candelaMultiplier || 1;
        this.width = data.width || 0; // LP
        this.length = data.length || 0; // LR
        this.height = data.height || 0;
        this.ballastFactor = data.ballastFactor || 1;
        this.inputWatts = data.inputWatts || 0;
        // Other properties...
    }
    
    // Validation methods
    isValid() {
        return this.width > 0 && this.length > 0;
    }
    
    // Calculated properties
    getTotalLumens() {
        return this.numberOfLamps * this.lumensPerLamp * this.ballastFactor;
    }
}

// models/IESData.js
export class IESData {
    constructor(data = {}) {
        this.luminaireData = new LuminaireData(data.luminaireData);
        this.keywords = data.keywords || {};
        this.verticalAngles = data.verticalAngles || [];
        this.horizontalAngles = data.horizontalAngles || [];
        this.candelaValues = data.candelaValues || [];
        this.tiltData = data.tiltData || {};
        this.tiltAngle = data.tiltAngle || 0;
    }
    
    getAdjustedVerticalAngles() {
        return this.verticalAngles.map(angle => angle + this.tiltAngle);
    }
}
```

### 1.3 Define Initial State Structure

```javascript
// state/initialState.js
export const initialState = {
    iesData: {
        luminaireData: {},
        keywords: {},
        verticalAngles: [],
        horizontalAngles: [],
        candelaValues: [],
        tiltData: {},
        tiltAngle: 0,
        currentFileName: '',
    },
    complianceResults: {
        DGIP: null,
        LLI: null,
        UWLR: null
    },
    ui: {
        activeTab: 'IESViewer',
        activeMethodologyTab: 'MethodDGIP',
        isDarkMode: false,
        mountingHeight: 'below', // below or above 6m
        luminaireApplication: 'PA',
        lightSourceType: 'SSL',
    },
    specTable: {
        rows: []
    },
    availableFiles: []
};
```

## Phase 2: Business Logic Isolation (3-4 weeks)

### 2.1 Create Pure Calculation Services

Refactor calculation modules to be pure functions without UI dependencies:

```javascript
// services/calculations/DGIPService.js
export class DGIPService {
    /**
     * Calculate DGIP without any UI dependencies
     */
    calculate(iesData, options = {}) {
        const { luminaireData, verticalAngles, horizontalAngles, candelaValues, tiltAngle } = iesData;
        const { mountingHeight, luminaireApplication } = options;
        
        // Apply all the DGIP calculation logic from dgip.js here
        // but without any DOM manipulation or direct state updates
        
        // Example of the core calculation logic:
        let maxDGIP = 0, maxIntensity = 0, criticalAngle = 0;
        const results = {};
        
        // Calculation logic goes here...
        
        // Return calculation results as a pure data object
        return {
            value: maxDGIP,
            max: this.#getDGIPThreshold(luminaireApplication, mountingHeight),
            status: maxDGIP <= this.#getDGIPThreshold(luminaireApplication, mountingHeight) ? 'Compliant' : 'Non-Compliant',
            criticalAngle: criticalAngle,
            intensity: maxIntensity,
            // Additional calculation details...
            calculationSteps: [], // Detailed steps for UI display
        };
    }
    
    #getDGIPThreshold(application, mountingHeight) {
        // Logic to determine threshold based on application and mounting height
        // Extracted from the original calculation function
    }
}
```

### 2.2 Create File Operation Service

```javascript
// services/FileOperationService.js
export class FileOperationService {
    constructor(stateManager) {
        this.stateManager = stateManager;
    }
    
    async fetchStoredFiles() {
        try {
            const response = await fetch('/api/files');
            const files = await response.json();
            this.stateManager.updateState('availableFiles', files);
            return files;
        } catch (error) {
            console.error('Error fetching files:', error);
            throw error;
        }
    }
    
    async loadStoredFile(filename) {
        try {
            const response = await fetch(`/api/file/${filename}`);
            const data = await response.json();
            
            // Extract IES data from markdown
            const jsonMatch = data.content.match(/```json([\s\S]*?)```/);
            if (jsonMatch && jsonMatch[1]) {
                const parsedData = JSON.parse(jsonMatch[1]);
                this.stateManager.updateState('iesData', {
                    ...parsedData,
                    currentFileName: filename
                });
                return parsedData;
            }
            throw new Error('Invalid file format');
        } catch (error) {
            console.error('Error loading file:', error);
            throw error;
        }
    }
    
    // Additional methods for saving files, etc.
}
```

### 2.3 Create IES Parser Service

```javascript
// services/IESParserService.js
export class IESParserService {
    constructor(stateManager) {
        this.stateManager = stateManager;
    }
    
    parseIESFile(text, fileName) {
        // Extract all IES parsing logic from iesParser.js
        // but update state through stateManager instead of directly
        
        try {
            const parsedData = {
                luminaireData: {},
                keywords: {},
                verticalAngles: [],
                horizontalAngles: [],
                candelaValues: [],
                tiltData: {},
                tiltAngle: 0,
                currentFileName: fileName
            };
            
            // Parsing logic goes here...
            
            // Update state through manager instead of direct modifications
            this.stateManager.updateState('iesData', parsedData);
            
            return parsedData;
        } catch (error) {
            console.error('Error parsing IES file:', error);
            throw error;
        }
    }
}
```

## Phase 3: UI Decoupling (3-4 weeks)

### 3.1 Create UI Component Base Class

```javascript
// ui/Component.js
export class Component {
    constructor(container, stateManager) {
        this.container = container;
        this.stateManager = stateManager;
        this.unsubscribe = null;
    }
    
    init() {
        this.unsubscribe = this.stateManager.subscribe(state => {
            this.render(state);
        });
        this.setupEventListeners();
        return this;
    }
    
    render(state) {
        // Override in subclasses
    }
    
    setupEventListeners() {
        // Override in subclasses
    }
    
    destroy() {
        if (this.unsubscribe) {
            this.unsubscribe();
        }
    }
}
```

### 3.2 Implement UI Components

```javascript
// ui/components/ComplianceResultsComponent.js
import { Component } from '../Component.js';

export class ComplianceResultsComponent extends Component {
    render(state) {
        const { complianceResults } = state;
        
        // Update DGIP results
        if (complianceResults.DGIP) {
            this.updateElement('dgip-value', complianceResults.DGIP.value);
            this.updateElement('dgip-max', complianceResults.DGIP.max);
            this.updateElement('dgip-status', complianceResults.DGIP.status);
            this.updateElementClass('dgip-status', 
                complianceResults.DGIP.status === 'Compliant' ? 'compliant' : 'non-compliant');
            // Update other DGIP elements...
        }
        
        // Similar updates for LLI and UWLR
    }
    
    updateElement(id, value) {
        const element = this.container.querySelector(`#${id}`);
        if (element) {
            element.textContent = value || '-';
        }
    }
    
    updateElementClass(id, className) {
        const element = this.container.querySelector(`#${id}`);
        if (element) {
            element.className = className;
        }
    }
}
```

### 3.3 Create View Controllers

```javascript
// ui/views/ComplianceView.js
import { Component } from '../Component.js';
import { ComplianceResultsComponent } from '../components/ComplianceResultsComponent.js';
import { DGIPService } from '../../services/calculations/DGIPService.js';
import { LLIService } from '../../services/calculations/LLIService.js';
import { UWLRService } from '../../services/calculations/UWLRService.js';

export class ComplianceView extends Component {
    constructor(container, stateManager) {
        super(container, stateManager);
        
        this.dgipService = new DGIPService();
        this.lliService = new LLIService();
        this.uwlrService = new UWLRService();
        
        this.resultsComponent = new ComplianceResultsComponent(
            container.querySelector('#compliance-results'),
            stateManager
        ).init();
    }
    
    setupEventListeners() {
        this.container.querySelector('#calculate-compliance').addEventListener('click', 
            () => this.calculateCompliance());
            
        // Add other event listeners...
    }
    
    calculateCompliance() {
        const state = this.stateManager.getState();
        const { iesData, ui } = state;
        
        // Calculate all compliance metrics
        const dgipResults = this.dgipService.calculate(iesData, {
            mountingHeight: ui.mountingHeight,
            luminaireApplication: ui.luminaireApplication
        });
        
        const lliResults = this.lliService.calculate(iesData, {
            luminaireApplication: ui.luminaireApplication
        });
        
        const uwlrResults = this.uwlrService.calculate(iesData, {
            lightSourceType: ui.lightSourceType,
            luminaireApplication: ui.luminaireApplication
        });
        
        // Update state with calculation results
        this.stateManager.updateState('complianceResults', {
            DGIP: dgipResults,
            LLI: lliResults,
            UWLR: uwlrResults
        });
    }
    
    destroy() {
        super.destroy();
        if (this.resultsComponent) {
            this.resultsComponent.destroy();
        }
    }
}
```

## Phase 4: Integration & Testing (2-3 weeks)

### 4.1 Create Application Entry Point

```javascript
// main.js
import { StateManager } from './state/StateManager.js';
import { initialState } from './state/initialState.js';
import { IESParserService } from './services/IESParserService.js';
import { FileOperationService } from './services/FileOperationService.js';
import { IESViewerView } from './ui/views/IESViewerView.js';
import { ComplianceView } from './ui/views/ComplianceView.js';
import { MethodologyView } from './ui/views/MethodologyView.js';

class App {
    constructor() {
        // Initialize state manager
        this.stateManager = new StateManager(initialState);
        
        // Initialize services
        this.iesParserService = new IESParserService(this.stateManager);
        this.fileService = new FileOperationService(this.stateManager);
        
        // Initialize views
        this.views = {};
    }
    
    async init() {
        // Fetch initial data
        await this.fileService.fetchStoredFiles();
        
        // Initialize views
        this.initializeViews();
        
        // Setup global event listeners
        this.setupEventListeners();
        
        console.log('IES Tool application initialized successfully.');
    }
    
    initializeViews() {
        // Initialize all views
        this.views.iesViewer = new IESViewerView(
            document.getElementById('IESViewer'),
            this.stateManager
        ).init();
        
        this.views.compliance = new ComplianceView(
            document.getElementById('Compliance'),
            this.stateManager
        ).init();
        
        this.views.methodology = new MethodologyView(
            document.getElementById('Methodology'),
            this.stateManager
        ).init();
        
        // Initialize more views...
    }
    
    setupEventListeners() {
        // Setup tab navigation
        const tablinks = document.getElementsByClassName("tablinks");
        for (let i = 0; i < tablinks.length; i++) {
            tablinks[i].addEventListener('click', (event) => {
                const tabName = event.currentTarget.getAttribute('data-tab');
                this.openTab(tabName);
            });
        }
        
        // Dark mode toggle
        document.getElementById('toggle-dark').addEventListener('click', () => {
            const state = this.stateManager.getState();
            this.stateManager.updateState('ui', { isDarkMode: !state.ui.isDarkMode });
            document.body.classList.toggle('dark-mode');
        });
        
        // More global event listeners...
    }
    
    openTab(tabName) {
        // Update UI
        const tabContent = document.getElementsByClassName("tabcontent");
        for (let i = 0; i < tabContent.length; i++) {
            tabContent[i].style.display = 'none';
        }
        document.getElementById(tabName).style.display = 'block';
        
        // Update state
        this.stateManager.updateState('ui', { activeTab: tabName });
    }
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
});
```

### 4.2 Implementation Process

1. **Setup the new directory structure** while keeping the old code intact
2. **Start with the core** - implement StateManager and models first
3. **Extract calculation logic** into pure services
4. **Create UI components** that subscribe to state changes
5. **Test each module** in isolation
6. **Integrate gradually**, replacing old modules one by one

## Phase 5: Optimization & Documentation (1-2 weeks)

### 5.1 Performance Optimization

1. Implement lazy loading for methodology content
2. Add memoization for expensive calculations
3. Batch DOM updates where possible

### 5.2 Documentation

1. Create architecture diagram
2. Document state management patterns
3. Add JSDoc comments to all public methods
4. Create developer guides for extending calculations
5. Document testing strategy

## Risk Mitigation Strategy

1. **Incremental Approach**: Refactor one module at a time while maintaining functionality
2. **Parallel Implementation**: Develop new structure alongside existing code
3. **Feature Parity Checklist**: Ensure all existing features work before removing old code
4. **Comprehensive Testing**: Create tests for core calculations to verify correctness

## Next Steps

1. Get team feedback on the architecture plan
2. Set up the new project structure
3. Start implementing the core state management
4. Begin extracting calculation services
5. Develop UI components that work with the new architecture

## Implementation Timeline

```mermaid
gantt
    title IES Compliance Tool Refactoring
    dateFormat  YYYY-MM-DD
    
    section Phase 1: Foundation
    State Management       :a1, 2025-04-01, 7d
    Domain Models          :a2, after a1, 7d
    Initial State Structure:a3, after a2, 3d
    
    section Phase 2: Business Logic
    DGIP Service           :b1, after a3, 10d
    LLI Service            :b2, after a3, 5d
    UWLR Service           :b3, after a3, 5d
    File Operations        :b4, after a3, 8d
    
    section Phase 3: UI Decoupling
    UI Component Base      :c1, after b1, 5d
    IES Viewer Components  :c2, after c1, 8d
    Compliance Components  :c3, after c1, 8d
    Methodology Components :c4, after c1, 8d
    
    section Phase 4: Integration
    App Main Class         :d1, after c2, 7d
    Integration Testing    :d2, after d1, 10d
    
    section Phase 5: Finalization
    Optimization           :e1, after d2, 7d
    Documentation          :e2, after d2, 10d