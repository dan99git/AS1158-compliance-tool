// Photometry Engine - Core parsing and calculation logic
// Converted from Python photometric_viewer backend

// Data Models
export class PhotometryMetadata {
    constructor(data = {}) {
        this.luminaire = data.luminaire || null;
        this.catalogNumber = data.catalogNumber || null;
        this.manufacturer = data.manufacturer || null;
        this.fileSource = data.fileSource || null;
        this.fileUnits = data.fileUnits || 'METERS';
        this.luminaireType = data.luminaireType || null;
        this.measurement = data.measurement || null;
        this.dateAndUser = data.dateAndUser || null;
        this.conversionFactor = data.conversionFactor || null;
        this.filename = data.filename || null;
        this.additionalProperties = data.additionalProperties || {};
        this.symmetry = data.symmetry || 'NONE';
        this.directRatiosForRoomIndices = data.directRatiosForRoomIndices || {};
        this.fileFormat = data.fileFormat || null;
    }
}

export class LuminairePhotometricProperties {
    constructor(data = {}) {
        this.isAbsolute = data.isAbsolute || false;
        this.luminousFlux = data.luminousFlux instanceof Calculable ? data.luminousFlux : new Calculable(data.luminousFlux);
        this.efficacy = data.efficacy instanceof Calculable ? data.efficacy : new Calculable(data.efficacy);
        this.lor = data.lor instanceof Calculable ? data.lor : new Calculable(data.lor);
        this.dff = data.dff instanceof Calculable ? data.dff : new Calculable(data.dff);
    }
}

export class Calculable {
    constructor(value = null, isCalculated = false) {
        this.value = value;
        this.isCalculated = isCalculated;
    }

    toCalculated(value) {
        if (this.value === null && value !== null) {
            return new Calculable(value, true);
        }
        return this;
    }

    fromPercent() {
        if (this.value === null) {
            return new Calculable(null, this.isCalculated);
        }
        return new Calculable(this.value / 100, this.isCalculated);
    }
}

export class Lamps {
    constructor(data = {}) {
        this.numberOfLamps = data.numberOfLamps || null;
        this.description = data.description || null;
        this.catalogNumber = data.catalogNumber || null;
        this.position = data.position || null;
        this.lumensPerLamp = data.lumensPerLamp || null;
        this.wattage = data.wattage || null;
        this.color = data.color || null;
        this.cri = data.cri || null;
        this.ballastDescription = data.ballastDescription || null;
        this.ballastCatalogNumber = data.ballastCatalogNumber || null;
    }
}

export class LuminousOpeningGeometry {
    constructor(width, length, height, shape, heightC90 = null, heightC180 = null, heightC270 = null) {
        this.width = width;
        this.length = length;
        this.height = height;
        this.shape = shape;
        this.heightC90 = heightC90;
        this.heightC180 = heightC180;
        this.heightC270 = heightC270;
    }
}

export class LuminaireGeometry {
    constructor(width, length, height, shape) {
        this.width = width;
        this.length = length;
        this.height = height;
        this.shape = shape;
    }
}

export class Luminaire {
    constructor(data = {}) {
        this.gammaAngles = data.gammaAngles || [];
        this.cPlanes = data.cPlanes || [];
        this.intensityValues = data.intensityValues || new Map();
        this.luminousOpeningGeometry = data.luminousOpeningGeometry || null;
        this.geometry = data.geometry || null;
        this.lamps = data.lamps || [];
        this.metadata = new PhotometryMetadata(data.metadata);
        this._photometry = new LuminairePhotometricProperties(data.photometry);
    }

    get photometry() {
        return this._photometry;
    }

    set photometry(value) {
        this._photometry = value;
    }

    getValuesForCAngle(angle) {
        const values = new Map();
        
        if (this.cPlanes.includes(angle)) {
            return this._valuesForAngle(angle);
        } else if (angle < 180 && this.cPlanes.includes(angle + 180)) {
            return this._valuesForAngle(angle + 180);
        } else if (angle >= 180 && this.cPlanes.includes(angle - 180)) {
            return this._valuesForAngle(angle - 180);
        }
        
        return values;
    }

    _valuesForAngle(angle) {
        const values = new Map();
        for (const [key, candelas] of this.intensityValues) {
            const keyParts = key.split(',');
            if (parseFloat(keyParts[0]) === angle) {
                values.set(parseFloat(keyParts[1]), candelas);
            }
        }
        return values;
    }
}

// Utility Functions
export class ConversionUtils {
    static safeInt(value) {
        if (value === null || value === undefined || value === '') {
            return null;
        }
        const parsed = parseInt(value);
        return isNaN(parsed) ? null : parsed;
    }

    static safeFloat(value) {
        if (value === null || value === undefined || value === '') {
            return null;
        }
        const parsed = parseFloat(value);
        return isNaN(parsed) ? null : parsed;
    }

    static firstNonEmptyLine(content) {
        const lines = content.split(/\r?\n/);
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed) {
                return trimmed;
            }
        }
        return null;
    }

    static getNValues(lines, startIndex, n) {
        const values = [];
        let currentIndex = startIndex;
        
        while (values.length < n && currentIndex < lines.length) {
            const line = lines[currentIndex].trim();
            if (line) {
                const lineValues = line.split(/\s+/);
                // Convert to numbers and add them to values array
                for (const val of lineValues) {
                    const numVal = parseFloat(val);
                    if (!isNaN(numVal)) {
                        values.push(numVal);
                        if (values.length >= n) break;
                    }
                }
            }
            currentIndex++;
        }
        
        return values.slice(0, n);
    }

    static readTillEnd(lines, startIndex) {
        const values = [];
        
        for (let i = startIndex; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line) {
                const lineValues = line.split(/\s+/);
                values.push(...lineValues);
            }
        }
        
        return values;
    }
}

// IES File Parser
export class IESParser {
    static parseContent(content) {
        const lines = content.split(/\r?\n/);
        let lineIndex = 0;

        // Extract header
        const header = ConversionUtils.firstNonEmptyLine(content);
        if (header) {
            lineIndex = this._findLineIndex(lines, header) + 1;
        }

        // Extract metadata
        const metadata = [];
        while (lineIndex < lines.length) {
            const line = lines[lineIndex].trim();
            if (!line) {
                lineIndex++;
                continue;
            }
            if (line.startsWith('[') && line.includes(']')) {
                const closingBracket = line.indexOf(']');
                const key = line.substring(1, closingBracket);
                const value = line.substring(closingBracket + 1).trim();
                metadata.push({ key, value });
                lineIndex++;
            } else {
                break;
            }
        }

        // Extract inline attributes and lamp attributes (allow possibility that lamp values are on the same line)
        const headerValues = this._readInlineAndLampValues(lines, lineIndex);
        const inlineValues = headerValues.inlineValues;
        const lampValues = headerValues.lampValues;
        lineIndex = headerValues.nextIndex;

        const inlineAttributes = {
            numberOfLamps: ConversionUtils.safeInt(inlineValues[0]),
            lumensPerLamp: ConversionUtils.safeFloat(inlineValues[1]),
            multiplier: ConversionUtils.safeFloat(inlineValues[2]) || 1.0,
            numberOfVerticalAngles: ConversionUtils.safeInt(inlineValues[3]),
            numberOfHorizontalAngles: ConversionUtils.safeInt(inlineValues[4]),
            photometricType: ConversionUtils.safeInt(inlineValues[5]),
            unitsType: ConversionUtils.safeInt(inlineValues[6]),
            luminousOpeningWidth: ConversionUtils.safeFloat(inlineValues[7]),
            luminousOpeningLength: ConversionUtils.safeFloat(inlineValues[8]),
            luminousOpeningHeight: ConversionUtils.safeFloat(inlineValues[9])
        };

        const lampAttributes = {
            ballastFactor: ConversionUtils.safeFloat(lampValues[0]) || 1.0,
            futureUse: ConversionUtils.safeFloat(lampValues[1]) || 1,
            inputWatts: ConversionUtils.safeFloat(lampValues[2])
        };

        // Extract vertical angles
        const vAngles = ConversionUtils.getNValues(lines, lineIndex, inlineAttributes.numberOfVerticalAngles || 0)
            .map(v => ConversionUtils.safeFloat(v)).filter(v => v !== null);
        lineIndex = this._skipToNextData(lines, lineIndex, inlineAttributes.numberOfVerticalAngles || 0);

        // Extract horizontal angles
        const hAngles = ConversionUtils.getNValues(lines, lineIndex, inlineAttributes.numberOfHorizontalAngles || 0)
            .map(v => ConversionUtils.safeFloat(v)).filter(v => v !== null);
        lineIndex = this._skipToNextData(lines, lineIndex, inlineAttributes.numberOfHorizontalAngles || 0);

        // Extract intensities
        const expectedIntensities = (inlineAttributes.numberOfVerticalAngles || 0) * (inlineAttributes.numberOfHorizontalAngles || 0);
        const intensityValues = ConversionUtils.readTillEnd(lines, lineIndex)
            .map(v => ConversionUtils.safeFloat(v)).filter(v => v !== null);

        return {
            header,
            metadata,
            inlineAttributes,
            lampAttributes,
            vAngles,
            hAngles,
            intensityValues
        };
    }

    static _readInlineAndLampValues(lines, startIndex) {
        // Read first 13 numeric tokens after TILT= line: 10 inline + 3 lamp values.
        // Handles files where the 3 lamp values appear on the same line as the 10 inline values.
        const tokens = [];
        let idx = startIndex;
        while (idx < lines.length && tokens.length < 13) {
            const parts = (lines[idx] || '').trim().split(/\s+/).filter(Boolean);
            for (const p of parts) {
                const num = parseFloat(p);
                if (!isNaN(num)) {
                    tokens.push(num);
                    if (tokens.length >= 13) break;
                }
            }
            idx++;
        }
        const inlineValues = tokens.slice(0, 10);
        const lampValues = tokens.slice(10, 13);
        // Continue parsing on the line after we consumed the needed tokens
        return { inlineValues, lampValues, nextIndex: idx };
    }

    static convertToLuminaire(parsedData) {
        const { header, metadata, inlineAttributes, lampAttributes, vAngles, hAngles, intensityValues } = parsedData;

        // Convert metadata array to object
        const metadataObj = {};
        metadata.forEach(item => {
            metadataObj[item.key] = item.value;
        });

        // Determine if photometry is absolute
        const isAbsolute = inlineAttributes.lumensPerLamp === -1;

        // Create intensity values map
        // IES files store intensity data by horizontal angle first, then all vertical angles for that horizontal angle
        const intensityMap = new Map();
        let intensityIndex = 0;

        for (const hAngle of hAngles) {
            for (const vAngle of vAngles) {
                if (intensityIndex < intensityValues.length) {
                    const key = `${hAngle},${vAngle}`;
                    intensityMap.set(key, intensityValues[intensityIndex]);
                    intensityIndex++;
                }
            }
        }

        // Create luminous opening geometry
        let luminousOpeningGeometry = null;
        if (inlineAttributes.luminousOpeningWidth || inlineAttributes.luminousOpeningLength || inlineAttributes.luminousOpeningHeight) {
            const shape = this._determineLuminousOpeningShape(
                inlineAttributes.luminousOpeningWidth,
                inlineAttributes.luminousOpeningLength,
                inlineAttributes.luminousOpeningHeight
            );
            
            luminousOpeningGeometry = new LuminousOpeningGeometry(
                Math.abs(inlineAttributes.luminousOpeningWidth || 0),
                Math.abs(inlineAttributes.luminousOpeningLength || 0),
                Math.abs(inlineAttributes.luminousOpeningHeight || 0),
                shape
            );
        }

        // Create lamp information
        const lamp = new Lamps({
            numberOfLamps: inlineAttributes.numberOfLamps,
            lumensPerLamp: isAbsolute ? null : inlineAttributes.lumensPerLamp,
            description: metadataObj.LAMP,
            catalogNumber: metadataObj.LAMPCAT,
            position: metadataObj.LAMPPOSITION,
            ballastCatalogNumber: metadataObj.BALLASTCAT,
            ballastDescription: metadataObj.BALLAST,
            wattage: lampAttributes.inputWatts,
            color: metadataObj.COLORTEMP,
            cri: metadataObj.CRI
        });

        // Create photometric properties
        // For IES: if relative (lumensPerLamp != -1), use header values as total luminous flux
        const totalLuminousFlux = isAbsolute
            ? null
            : (typeof inlineAttributes.lumensPerLamp === 'number' && !isNaN(inlineAttributes.lumensPerLamp)
                ? (inlineAttributes.numberOfLamps || 1) * inlineAttributes.lumensPerLamp
                : null);

        const photometry = new LuminairePhotometricProperties({
            isAbsolute,
            luminousFlux: new Calculable(totalLuminousFlux),
            lor: new Calculable(null),
            dff: new Calculable(null),
            efficacy: new Calculable(null)
        });

        // Create metadata
        const photometryMetadata = new PhotometryMetadata({
            catalogNumber: metadataObj.LUMCAT || metadataObj.TEST,
            luminaire: metadataObj.LUMINAIRE || metadataObj.LUMCAT,
            manufacturer: metadataObj.MANUFAC,
            fileFormat: 'IES',
            fileUnits: inlineAttributes.unitsType === 1 ? 'FEET' : 'METERS',
            luminaireType: this._determineLuminaireType(inlineAttributes.photometricType),
            measurement: metadataObj.TESTLAB,
            dateAndUser: metadataObj.ISSUEDATE,
            additionalProperties: metadataObj,
            symmetry: 'NONE'
        });

        return new Luminaire({
            gammaAngles: vAngles,
            cPlanes: hAngles,
            intensityValues: intensityMap,
            luminousOpeningGeometry,
            geometry: null,
            lamps: [lamp],
            metadata: photometryMetadata,
            photometry
        });
    }

    static _findLineIndex(lines, targetLine) {
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].trim() === targetLine) {
                return i;
            }
        }
        return 0;
    }

    static _skipToNextData(lines, currentIndex, expectedValues) {
        let valueCount = 0;
        let lineIndex = currentIndex;

        while (valueCount < expectedValues && lineIndex < lines.length) {
            const line = lines[lineIndex].trim();
            if (line) {
                const lineValues = line.split(/\s+/);
                valueCount += lineValues.length;
            }
            lineIndex++;
        }

        return lineIndex;
    }

    static _determineLuminousOpeningShape(width, length, height) {
        if (!width && !length && !height) return 'POINT';
        
        if (width < 0 && length < 0 && height < 0) return 'SPHERE';
        if (width < 0 && length < 0) return 'ROUND';
        if (width < 0 && height < 0) return 'HORIZONTAL_CYLINDER_ALONG_LENGTH';
        if (length < 0 && height < 0) return 'HORIZONTAL_CYLINDER_ALONG_WIDTH';
        
        return 'RECTANGULAR';
    }

    static _determineLuminaireType(photometricType) {
        switch (photometricType) {
            case 1: return 'POINT_SOURCE_WITH_VERTICAL_SYMMETRY';
            case 2: return 'LINEAR';
            case 3: return 'POINT_SOURCE_WITH_OTHER_SYMMETRY';
            default: return null;
        }
    }
}

// LDT File Parser
export class LDTParser {
    static parseContent(content) {
        const lines = content.split(/\r?\n/).map(line => line.trim()).filter(line => line);
        let lineIndex = 0;

        const data = {
            header: lines[lineIndex++] || '',
            typeIndicator: ConversionUtils.safeInt(lines[lineIndex++]),
            symmetryIndicator: ConversionUtils.safeInt(lines[lineIndex++]),
            numberOfCPlanes: ConversionUtils.safeInt(lines[lineIndex++]),
            distanceBetweenCPlanes: ConversionUtils.safeFloat(lines[lineIndex++]),
            numberOfIntensities: ConversionUtils.safeInt(lines[lineIndex++]),
            distanceBetweenIntensities: ConversionUtils.safeFloat(lines[lineIndex++]),
            measurementReport: lines[lineIndex++] || '',
            luminaireName: lines[lineIndex++] || '',
            luminaireNumber: lines[lineIndex++] || '',
            fileName: lines[lineIndex++] || '',
            dateAndUser: lines[lineIndex++] || '',
            lengthOfLuminaire: ConversionUtils.safeFloat(lines[lineIndex++]),
            widthOfLuminaire: ConversionUtils.safeFloat(lines[lineIndex++]),
            heightOfLuminaire: ConversionUtils.safeFloat(lines[lineIndex++]),
            lengthOfLuminousArea: ConversionUtils.safeFloat(lines[lineIndex++]),
            widthOfLuminousArea: ConversionUtils.safeFloat(lines[lineIndex++]),
            heightOfLuminousAreaC0: ConversionUtils.safeFloat(lines[lineIndex++]),
            heightOfLuminousAreaC90: ConversionUtils.safeFloat(lines[lineIndex++]),
            heightOfLuminousAreaC180: ConversionUtils.safeFloat(lines[lineIndex++]),
            heightOfLuminousAreaC270: ConversionUtils.safeFloat(lines[lineIndex++]),
            dffPercent: ConversionUtils.safeFloat(lines[lineIndex++]),
            lorPercent: ConversionUtils.safeFloat(lines[lineIndex++]),
            conversionFactor: ConversionUtils.safeFloat(lines[lineIndex++]),
            tilt: ConversionUtils.safeFloat(lines[lineIndex++]),
            numberOfLampSets: ConversionUtils.safeInt(lines[lineIndex++])
        };

        // Extract lamp sets
        data.lampSets = [];
        for (let i = 0; i < (data.numberOfLampSets || 0); i++) {
            data.lampSets.push({
                numberOfLamps: ConversionUtils.safeInt(lines[lineIndex++]),
                typeOfLamp: lines[lineIndex++] || '',
                totalLumens: ConversionUtils.safeFloat(lines[lineIndex++]),
                lightColor: lines[lineIndex++] || '',
                cri: lines[lineIndex++] || '',
                wattage: ConversionUtils.safeFloat(lines[lineIndex++])
            });
        }

        // Direct ratios for room indices
        data.directRatiosForRoomIndices = [];
        for (let i = 0; i < 10; i++) {
            data.directRatiosForRoomIndices.push(ConversionUtils.safeFloat(lines[lineIndex++]));
        }

        // C angles
        data.cAngles = [];
        for (let i = 0; i < (data.numberOfCPlanes || 0); i++) {
            data.cAngles.push(ConversionUtils.safeFloat(lines[lineIndex++]));
        }

        // Gamma angles
        data.gammaAngles = [];
        for (let i = 0; i < (data.numberOfIntensities || 0); i++) {
            data.gammaAngles.push(ConversionUtils.safeFloat(lines[lineIndex++]));
        }

        // Intensity values
        data.intensities = [];
        while (lineIndex < lines.length) {
            const intensity = ConversionUtils.safeFloat(lines[lineIndex++]);
            if (intensity !== null) {
                data.intensities.push(intensity);
            }
        }

        return data;
    }

    static convertToLuminaire(parsedData) {
        const isAbsolute = this._isAbsolute(parsedData);
        
        // Create intensity values map
        const intensityMap = new Map();
        let intensityIndex = 0;

        for (const cAngle of parsedData.cAngles) {
            for (const gammaAngle of parsedData.gammaAngles) {
                if (intensityIndex < parsedData.intensities.length) {
                    const key = `${cAngle},${gammaAngle}`;
                    intensityMap.set(key, parsedData.intensities[intensityIndex]);
                    intensityIndex++;
                }
            }
        }

        // Create luminous opening geometry
        const luminousOpeningGeometry = this._extractLuminousOpeningGeometry(parsedData);

        // Create luminaire geometry
        const luminaireGeometry = this._extractLuminaireGeometry(parsedData);

        // Extract lamp sets
        const lamps = parsedData.lampSets.map(lampSet => new Lamps({
            numberOfLamps: lampSet.numberOfLamps,
            description: lampSet.typeOfLamp,
            lumensPerLamp: lampSet.totalLumens,
            wattage: lampSet.wattage,
            color: lampSet.lightColor,
            cri: lampSet.cri
        }));

        // Create photometric properties
        const photometry = new LuminairePhotometricProperties({
            isAbsolute,
            luminousFlux: new Calculable(this._extractLuminousFlux(parsedData)),
            lor: new Calculable(parsedData.lorPercent).fromPercent(),
            dff: new Calculable(parsedData.dffPercent).fromPercent(),
            efficacy: new Calculable(this._extractEfficacy(parsedData))
        });

        // Create metadata
        const photometryMetadata = new PhotometryMetadata({
            catalogNumber: parsedData.luminaireNumber,
            luminaire: parsedData.luminaireName,
            manufacturer: parsedData.header,
            fileFormat: 'LDT',
            fileUnits: 'MILLIMETERS',
            luminaireType: this._extractLightSourceType(parsedData),
            measurement: parsedData.measurementReport,
            dateAndUser: parsedData.dateAndUser,
            conversionFactor: parsedData.conversionFactor,
            filename: parsedData.fileName,
            additionalProperties: {},
            symmetry: this._extractSymmetry(parsedData),
            directRatiosForRoomIndices: this._extractDirectRatiosForRoomIndices(parsedData)
        });

        return new Luminaire({
            gammaAngles: parsedData.gammaAngles,
            cPlanes: parsedData.cAngles,
            intensityValues: intensityMap,
            luminousOpeningGeometry,
            geometry: luminaireGeometry,
            lamps,
            metadata: photometryMetadata,
            photometry
        });
    }

    static _isAbsolute(data) {
        return data.conversionFactor === 1;
    }

    static _extractLuminousOpeningGeometry(data) {
        const width = data.widthOfLuminousArea || 0;
        const length = data.lengthOfLuminousArea || 0;
        const height = data.heightOfLuminousAreaC0 || 0;

        const shape = this._determineLuminousOpeningShape(data);

        return new LuminousOpeningGeometry(
            width / 1000, // Convert from mm to m
            length / 1000,
            height / 1000,
            shape,
            (data.heightOfLuminousAreaC90 || 0) / 1000,
            (data.heightOfLuminousAreaC180 || 0) / 1000,
            (data.heightOfLuminousAreaC270 || 0) / 1000
        );
    }

    static _extractLuminaireGeometry(data) {
        return new LuminaireGeometry(
            (data.widthOfLuminaire || 0) / 1000,
            (data.lengthOfLuminaire || 0) / 1000,
            (data.heightOfLuminaire || 0) / 1000,
            'RECTANGULAR'
        );
    }

    static _determineLuminousOpeningShape(data) {
        // Simplified shape determination based on type indicator
        switch (data.typeIndicator) {
            case 1: return 'POINT';
            case 2: return 'RECTANGULAR';
            case 3: return 'ROUND';
            default: return 'RECTANGULAR';
        }
    }

    static _extractLuminousFlux(data) {
        // For IES files, prioritize the lumensPerLamp from inline attributes
        if (data.lumensPerLamp && data.lumensPerLamp > 0) {
            return data.lumensPerLamp;
        }
        
        // Fallback to lamp sets if available
        if (data.lampSets && data.lampSets.length > 0) {
            return data.lampSets.reduce((sum, lamp) => 
                sum + (lamp.totalLumens || 0) * (lamp.numberOfLamps || 1), 0
            );
        }
        return null;
    }

    static _extractEfficacy(data) {
        const flux = this._extractLuminousFlux(data);
        const totalWattage = data.lampSets?.reduce((sum, lamp) => 
            sum + (lamp.wattage || 0) * (lamp.numberOfLamps || 1), 0
        ) || 0;
        
        return totalWattage > 0 ? flux / totalWattage : null;
    }

    static _extractLightSourceType(data) {
        // Simplified type determination
        return 'POINT_SOURCE_WITH_VERTICAL_SYMMETRY';
    }

    static _extractSymmetry(data) {
        switch (data.symmetryIndicator) {
            case 0: return 'NONE';
            case 1: return 'TO_VERTICAL_AXIS';
            case 2: return 'TO_C0_C180';
            case 3: return 'TO_C90_C270';
            case 4: return 'TO_C0_C180_C90_C270';
            default: return 'NONE';
        }
    }

    static _extractDirectRatiosForRoomIndices(data) {
        const ratios = {};
        const roomIndices = [0.6, 0.8, 1.0, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0];
        
        data.directRatiosForRoomIndices.forEach((ratio, index) => {
            if (index < roomIndices.length && ratio !== null) {
                ratios[roomIndices[index]] = ratio;
            }
        });
        
        return ratios;
    }
}

// CSV Photometry Parser
export class CSVParser {
    static looksLikeCSV(content) {
        if (!content) return false;
        const firstLine = ConversionUtils.firstNonEmptyLine(content) || '';
        const commaCount = (firstLine.match(/,/g) || []).length;
        if (commaCount === 0) return false;
        const normalized = firstLine.toUpperCase();
        return normalized.includes('C0') || normalized.includes('C-') || normalized.includes('γ') || normalized.includes('GAMMA');
    }

    static parseContent(content, filename = '') {
        const lines = content.split(/\r?\n/).map(line => line.trim()).filter(line => line.length);
        if (!lines.length) {
            throw new Error('CSV file is empty');
        }

        const headerCells = lines[0].split(',').map(cell => cell.trim());
        if (headerCells.length < 2) {
            throw new Error('CSV header must include at least one C-plane column');
        }

        const cPlanes = headerCells.slice(1).map(value => {
            const angle = this._parseAngle(value);
            if (angle === null) {
                throw new Error(`Unable to read C-plane angle from "${value}"`);
            }
            return angle;
        });

        const gammaAngles = [];
        const intensityRows = [];

        for (let i = 1; i < lines.length; i++) {
            const rawLine = lines[i];
            if (!rawLine) continue;
            const cells = rawLine.split(',').map(cell => cell.trim());
            if (!cells.length) continue;

            const gamma = this._parseAngle(cells[0]);
            if (gamma === null) {
                continue; // Skip rows without a valid gamma angle
            }

            const row = [];
            for (let j = 1; j < headerCells.length; j++) {
                const cell = cells[j] !== undefined ? cells[j] : '';
                const value = this._parseNumber(cell);
                row.push(value !== null ? value : 0);
            }

            gammaAngles.push(gamma);
            intensityRows.push(row);
        }

        if (!gammaAngles.length) {
            throw new Error('No gamma angles found in CSV');
        }

        return {
            filename,
            columnHeaders: headerCells,
            cPlanes,
            gammaAngles,
            intensityRows
        };
    }

    static convertToLuminaire(parsedData) {
        const { cPlanes, gammaAngles, intensityRows } = parsedData;
        const intensityMap = new Map();

        gammaAngles.forEach((gamma, rowIdx) => {
            const row = intensityRows[rowIdx] || [];
            cPlanes.forEach((cPlane, colIdx) => {
                const candela = row[colIdx];
                const value = typeof candela === 'number' && !Number.isNaN(candela) ? candela : 0;
                intensityMap.set(`${cPlane},${gamma}`, value);
            });
        });

        const photometryMetadata = new PhotometryMetadata({
            luminaire: parsedData.filename || 'CSV Photometry',
            manufacturer: null,
            fileFormat: 'CSV',
            fileUnits: 'UNKNOWN',
            additionalProperties: {
                columnHeaders: parsedData.columnHeaders,
                source: 'CSV Photometric Import'
            },
            symmetry: 'NONE'
        });

        const lamp = new Lamps({
            numberOfLamps: 1,
            lumensPerLamp: null,
            wattage: null,
            description: 'CSV candela dataset'
        });

        const photometry = new LuminairePhotometricProperties({
            isAbsolute: true,
            luminousFlux: new Calculable(null),
            lor: new Calculable(null),
            dff: new Calculable(null),
            efficacy: new Calculable(null)
        });

        return new Luminaire({
            gammaAngles,
            cPlanes,
            intensityValues: intensityMap,
            luminousOpeningGeometry: null,
            geometry: null,
            lamps: [lamp],
            metadata: photometryMetadata,
            photometry
        });
    }

    static _parseAngle(cell) {
        if (cell === undefined || cell === null) return null;
        const cleaned = cell.replace(/[^0-9.+-]/g, '');
        if (!cleaned) return null;
        const value = parseFloat(cleaned);
        return Number.isNaN(value) ? null : value;
    }

    static _parseNumber(cell) {
        if (cell === undefined || cell === null || cell === '') return null;
        const cleaned = cell.replace(/[^0-9.+-eE]/g, '');
        if (!cleaned) return null;
        const value = parseFloat(cleaned);
        return Number.isNaN(value) ? null : value;
    }
}

// Main Photometry Engine
export class PhotometryEngine {
    static parseFile(content, filename) {
        console.groupCollapsed('[Engine] parseFile', filename);
        try {
            const extension = (typeof filename === 'string' && filename.lastIndexOf('.') >= 0)
                ? filename.slice(filename.lastIndexOf('.') + 1).toLowerCase()
                : '';

            if (extension === 'csv' || CSVParser.looksLikeCSV(content)) {
                const parsedData = CSVParser.parseContent(content, filename);
                console.log('[Engine] CSV parsed', parsedData);
                const luminaire = CSVParser.convertToLuminaire(parsedData);
                luminaire.metadata.filename = filename;
                luminaire.metadata.fileSource = content;
                console.log('[Engine] CSV luminaire', luminaire);
                return luminaire;
            }

            const firstLine = ConversionUtils.firstNonEmptyLine(content);
            console.log('[Engine] header', firstLine);
            if (firstLine && /IES|IESNA|LM-63/i.test(firstLine)) {
                const parsedData = IESParser.parseContent(content);
                console.log('[Engine] IES parsed', parsedData);
                const luminaire = IESParser.convertToLuminaire(parsedData);
                luminaire.metadata.filename = filename;
                luminaire.metadata.fileSource = content;
                console.log('[Engine] IES luminaire', luminaire);
                return luminaire;
            } else {
                const parsedData = LDTParser.parseContent(content);
                console.log('[Engine] LDT parsed', parsedData);
                const luminaire = LDTParser.convertToLuminaire(parsedData);
                luminaire.metadata.filename = filename;
                luminaire.metadata.fileSource = content;
                console.log('[Engine] LDT luminaire', luminaire);
                return luminaire;
            }
        } catch (err) {
            console.error('[Engine] parseFile error', err);
            throw err;
        } finally {
            console.groupEnd();
        }
    }

    static calculatePhotometry(luminaire) {
        console.groupCollapsed('[Engine] calculatePhotometry');
        try {
            const result = this._calculatePhotometry(luminaire);
            console.log('[Engine] calc result', result);
            return result;
        } catch (error) {
            console.warn('[Engine] calculatePhotometry error', error);
            return new LuminairePhotometricProperties();
        } finally {
            console.groupEnd();
        }
    }

    static _calculatePhotometry(luminaire) {
        if (!luminaire?.intensityValues?.size) {
            throw new Error('No intensity values available');
        }
        const isAbsolute = luminaire.photometry.isAbsolute;
        const lamps = luminaire.lamps[0];
        const ratio = isAbsolute ? 1 : (lamps.lumensPerLamp * lamps.numberOfLamps) / 1000;
        if (!Array.isArray(luminaire.gammaAngles) || luminaire.gammaAngles.length < 2) {
            throw new Error('Insufficient gamma angles');
        }

        // Robust trapezoidal integration over the ACTUAL gamma list (no extrapolation)
        const deg2rad = (d) => d * Math.PI / 180;
        const gammas = luminaire.gammaAngles.slice().sort((a, b) => a - b);

        let fluxLuminaire = 0;
        let fluxLowerLuminaire = 0;

        // Use unique C-planes to compute azimuthal step (handles 0 and 360 duplication)
        const uniquePlanesCount = Array.from(new Set(luminaire.cPlanes.map(a => ((a % 360) + 360) % 360))).length || luminaire.cPlanes.length || 1;
        const deltaPhi = 2 * Math.PI / uniquePlanesCount;

        for (const c of luminaire.cPlanes) {
            let planeFlux = 0;
            let planeLowerFlux = 0;

            for (let i = 1; i < gammas.length; i++) {
                const g0 = gammas[i - 1];
                const g1 = gammas[i];
                const key0 = `${c},${g0}`;
                const key1 = `${c},${g1}`;
                const I0 = (luminaire.intensityValues.get(key0) || 0) * ratio;
                const I1 = (luminaire.intensityValues.get(key1) || 0) * ratio;

                // Trapezoid over this gamma band
                const band = Math.cos(deg2rad(g0)) - Math.cos(deg2rad(g1));
                const Iavg = 0.5 * (I0 + I1);
                planeFlux += Iavg * band;

                // Lower hemisphere contribution (gamma < 90) with partial band if crossing 90
                if (g0 < 90) {
                    const cap = Math.min(g1, 90);
                    const frac = g1 > g0 ? (cap - g0) / (g1 - g0) : 0;
                    const Icap = I0 + (I1 - I0) * frac;
                    const bandLower = Math.cos(deg2rad(g0)) - Math.cos(deg2rad(cap));
                    const IavgLower = 0.5 * (I0 + Icap);
                    planeLowerFlux += IavgLower * bandLower;
                }
            }

            fluxLuminaire += planeFlux * deltaPhi;
            fluxLowerLuminaire += planeLowerFlux * deltaPhi;
        }

        const lor = isAbsolute
            ? 1
            : (lamps && lamps.lumensPerLamp && lamps.numberOfLamps ? (fluxLuminaire / (lamps.lumensPerLamp * lamps.numberOfLamps)) : null);
        const efficacy = (isAbsolute && lamps && lamps.wattage) ? (fluxLuminaire / lamps.wattage) : null;

        const result = new LuminairePhotometricProperties({
            isAbsolute: luminaire.photometry.isAbsolute
        });

            const originalFluxValue = luminaire.photometry.luminousFlux?.value;
            const originalFluxCalculated = luminaire.photometry.luminousFlux?.isCalculated === true;
            let resolvedFluxValue = originalFluxValue;
            let resolvedFluxCalculated = originalFluxCalculated;

        if ((resolvedFluxValue === null || resolvedFluxValue === undefined) && Number.isFinite(fluxLuminaire) && fluxLuminaire > 0) {
            resolvedFluxValue = fluxLuminaire;
            resolvedFluxCalculated = true;
        }

        result.luminousFlux = new Calculable(resolvedFluxValue ?? null, resolvedFluxCalculated);
        result.lor = luminaire.photometry.lor.toCalculated(lor);
        const dffRatio = (fluxLuminaire > 0) ? (fluxLowerLuminaire / fluxLuminaire) : null;
        result.dff = luminaire.photometry.dff.toCalculated(dffRatio);
        result.efficacy = luminaire.photometry.efficacy.toCalculated(efficacy);
        
        return result;
    }

    static _findClosestGamma(gammaAngles, target) {
        return gammaAngles.reduce((prev, curr) => 
            Math.abs(curr - target) < Math.abs(prev - target) ? curr : prev
        );
    }

    // Utility calculations
    static calculateRequiredLuminaires(fluxLuminaire, maintenanceFactor, avgIlluminance, area) {
        return Math.ceil((avgIlluminance * area) / (fluxLuminaire * maintenanceFactor));
    }

    static calculateIlluminance(fluxLuminaire, maintenanceFactor, area) {
        return fluxLuminaire * maintenanceFactor / area;
    }

    static calculateAnnualPowerConsumption(wattage, dailyHours) {
        if (wattage < 0) throw new Error("Wattage cannot be negative");
        if (dailyHours > 24 || dailyHours < 0) throw new Error("Daily hours must be between 0 and 24");
        
        return (wattage / 1000) * dailyHours * 365;
    }

    static calculateEnergyCost(powerConsumptionKwh, priceKwh) {
        if (powerConsumptionKwh < 0) throw new Error("Power consumption cannot be negative");
        if (priceKwh < 0) throw new Error("Price per kWh cannot be negative");
        
        return powerConsumptionKwh * priceKwh;
    }
}

// Export to global scope for browser compatibility
// Export the PhotometryEngine class with its static methods
window.PhotometryEngine = PhotometryEngine;

// Also make other classes available for convenience
window.PhotometryEngine.Luminaire = Luminaire;
window.PhotometryEngine.Lamps = Lamps;
window.PhotometryEngine.LuminousOpeningGeometry = LuminousOpeningGeometry;
window.PhotometryEngine.PhotometryMetadata = PhotometryMetadata;
window.PhotometryEngine.LuminairePhotometricProperties = LuminairePhotometricProperties;
window.PhotometryEngine.Calculable = Calculable;
window.PhotometryEngine.IESParser = IESParser;
window.PhotometryEngine.LDTParser = LDTParser;
window.PhotometryEngine.CSVParser = CSVParser;
window.PhotometryEngine.ConversionUtils = ConversionUtils;
