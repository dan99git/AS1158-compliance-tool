import { LightDistributionPlotterSettings, DiagramStyle, SnapValueAnglesTo, DisplayHalfSpaces, LightDistributionPlotterTheme } from './plotterSettings.js';
import { cartesianToScreen } from './utils.js';

export class LightDistributionPlotter {
    constructor(settings = null) {
        this.size = 300;
        this.center = [150, 150];
        this.flipCPlanes = false;
        this._ui = { flip: { rect: null, hovered: false } };
        if (settings !== null) {
            this.settings = settings;
        } else {
            this.settings = new LightDistributionPlotterSettings();
        }
    }

    _getMaxValueRatio() {
        if (this.center[1] === this.size / 2) {
            return 0.4;
        } else {
            return 0.72;
        }
    }

    draw(canvas, luminaire) {
        const ctx = canvas.getContext('2d');

        // HiDPI scaling (optional)
        if (this.settings.enableHiDPIScaling) {
            const dpr = window.devicePixelRatio || 1;
            // Detect if intrinsic size already accounts for DPR by comparing style size
            const styleW = canvas.clientWidth || canvas.width;
            const styleH = canvas.clientHeight || canvas.height;
            // If intrinsic == CSS size but DPR>1, upscale once
            if (dpr > 1 && (canvas.width === styleW || canvas.height === styleH)) {
                canvas.width = Math.round(styleW * dpr);
                canvas.height = Math.round(styleH * dpr);
                ctx.setTransform(1,0,0,1,0,0);
                ctx.scale(dpr, dpr);
            }
        }

        const padding = this._getCanvasPadding();

        if (this.settings.useFullCanvas) {
            // Use the entire (possibly rectangular) canvas; radius limited by shortest half-dimension minus padding
            const w = canvas.width / (window.devicePixelRatio || 1); // logical pixels after potential scaling
            const h = canvas.height / (window.devicePixelRatio || 1);
            const radius = Math.min(w, h) / 2 - padding;
            this.size = radius * 2; // logical diameter used for computations relying on size
            this.center = [w / 2, h / 2];
            this.maxPlotRadius = radius; // preliminary; may be refined below
        } else {
            const side = Math.min(canvas.width || 0, canvas.height || 0) / (window.devicePixelRatio || 1);
            if (side > 0) this.size = side;
            this.center = this._getCenter(luminaire);
        }

        this._drawBackground(ctx); // now fills only logical square if backgroundColor specified

        // Ensure curves respect the same trimmed boundary used by the grid
        {
            const maxCandelas = this._getMaxCandela(luminaire);
            const majorDivisions = 6;
            const minorPerMajor = 5;
            const totalSteps = majorDivisions * minorPerMajor;
            const step = maxCandelas / totalSteps;

            const ringValues = [];
            for (let i = 1; i <= totalSteps; i++) ringValues.push(i * step);

            const maxR = (this.size / 2) - padding;
            const radii = ringValues.map(v => (v / maxCandelas) * maxR);

            const lastIdx = Math.max(0, radii.length - 1);
            const outerIdx = lastIdx;
            const outerR = radii[outerIdx] || maxR;

            // Set before drawing curves so they stop at the same boundary
            this.maxPlotRadius = outerR;
        }

        // Draw angular highlight sectors before curves so curves remain visible
        this._drawAngleHighlights(ctx);

        try {
            this._drawCurve(ctx, luminaire);
        } catch (error) {
            console.warn('Error drawing photometric curve:', error);
            // Optionally draw an error message on the canvas
        }

        this._drawCoordinateSystem(ctx, luminaire);
        this._drawLegend(ctx);
        // Draw metrics inside the canvas so everything is contained
        this._drawMetrics(ctx, luminaire);
        this._drawFlipControl(ctx);
    }

    _getCenter(luminaire) {
        if (this.settings.displayHalfSpaces === DisplayHalfSpaces.BOTH) {
            return [this.size / 2, this.size / 2];
        }

        let maxLowerHalf = 0;
        let maxUpperHalf = 0;
        let maxOther = 0;

        // Assuming getValuesForCAngle returns a Map<gamma, intensity>
        // Consider all available C-planes; fallback to principal axes
        const cAnglesToCheck = (Array.isArray(luminaire?.cPlanes) && luminaire.cPlanes.length)
            ? luminaire.cPlanes
            : [0, 90, 180, 270];

        for (const cAngle of cAnglesToCheck) {
            const values = luminaire.getValuesForCAngle(cAngle);
            for (const [angle, candelas] of values.entries()) {
                if (angle < 45 && candelas > maxLowerHalf) {
                    maxLowerHalf = candelas;
                }
                if (angle >= 135 && candelas > maxUpperHalf) {
                    maxUpperHalf = candelas;
                }
                if (angle >= 45 && angle < 135 && candelas > maxOther) {
                    maxOther = candelas;
                }
            }
        }

        if (maxOther > maxUpperHalf && maxOther > maxLowerHalf) {
            return [this.size / 2, this.size / 2];
        } else if (maxUpperHalf < 0.1 * maxLowerHalf) {
            return [this.size / 2, this.size * 0.1];
        } else if (maxLowerHalf < 0.1 * maxUpperHalf) {
            return [this.size / 2, this.size * 0.9];
        } else {
            return [this.size / 2, this.size * 0.5];
        }
    }

    _getMaxCandela(luminaire) {
        let maxCandelas = 0;

        const cAnglesToCheck = (Array.isArray(luminaire?.cPlanes) && luminaire.cPlanes.length)
            ? luminaire.cPlanes
            : [0, 90, 180, 270];
        for (const cAngle of cAnglesToCheck) {
            const values = luminaire.getValuesForCAngle(cAngle);
            for (const [, candelas] of values.entries()) {
                const scaled = (candelas || 0) * (this.settings.intensityScale ?? 1);
                if (scaled > maxCandelas) {
                    maxCandelas = scaled;
                }
            }
        }

        if (this.settings.snapValueAnglesTo === SnapValueAnglesTo.MAX_VALUE) {
            return maxCandelas;
        }

        // For ROUND_NUMBER, find the closest round value greater than maxCandelas
        const roundValues = [
            30, 48, 60, 90, 100,
            300, 480, 600, 900, 1000,
            3000, 4800, 6000, 9000, 10000,
            30000, 48000, 60000, 90000, 100000
        ];

        let lastRoundValue = 0;
        for (const roundValue of roundValues) {
            if (maxCandelas > lastRoundValue) {
                lastRoundValue = roundValue;
            }
        }

        // If maxCandelas is larger than the largest round value, return maxCandelas
        if (maxCandelas > lastRoundValue) {
            return maxCandelas;
        }

        // Find the next round value that is greater than or equal to maxCandelas
        for (const roundValue of roundValues) {
            if (roundValue >= maxCandelas) {
                return roundValue;
            }
        }
        
        return maxCandelas; // Fallback
    }

    _getCanvasPadding() {
        return typeof this.settings.chartPadding === 'number' ? this.settings.chartPadding : 0;
    }

    _drawBackground(ctx) {
        if (this.settings.theme.backgroundColor === null) {
            return;
        }
        ctx.fillStyle = `rgba(${this.settings.theme.backgroundColor.join(',')})`;
        if (this.settings.useFullCanvas) {
            // Attempt to detect logical CSS size (after potential DPR scaling)
            const logicalW = (ctx.canvas.clientWidth || this.size);
            const logicalH = (ctx.canvas.clientHeight || this.size);
            ctx.fillRect(0, 0, logicalW, logicalH);
        } else {
            ctx.fillRect(0, 0, this.size, this.size);
        }
    }

    _drawCoordinateSystem(ctx, luminaire) {
        console.groupCollapsed('[Viz] drawCoordinateSystem');
        try {
            ctx.lineWidth = this.settings.theme.coordinateLineWidth;
            ctx.setLineDash(this.settings.theme.coordinateLineDash);
            ctx.strokeStyle = `rgba(${this.settings.theme.coordinateColor.join(',')})`;

            const ratio = this._getMaxValueRatio();
            const maxCandelas = this._getMaxCandela(luminaire);

            // Major/minor ring system similar to your reference:
            // 6 major rings, each split into 5 minor subdivisions (thin)
            const majorDivisions = 6;
            const minorPerMajor = 5;
            const maxScale = maxCandelas;
            const totalSteps = majorDivisions * minorPerMajor;
            const step = maxScale / totalSteps;

            const ringValues = [];
            for (let i = 1; i <= totalSteps; i++) ringValues.push(i * step);

            console.log('[Viz] maxCandelas', maxCandelas, 'ringValues', ringValues);

    // Convert ring values to radii
    // Ensure the entire diagram fits within the canvas with generous padding for labels
    const padding = this._getCanvasPadding();
    const maxR = (this.size / 2) - padding;
            const radii = ringValues.map(v => (v / maxScale) * maxR);
            const lastIdx = Math.max(0, radii.length - 1);
            const originalOuterIdx = lastIdx;
            const ringDrawIdx = lastIdx;
            const outerR = radii[originalOuterIdx] || maxR; // keep original radius for spokes and labels
            this.maxPlotRadius = outerR;
            // Remember which ring index is the last one actually drawn so labels don't exceed it
            this.maxLabelRingIndex = ringDrawIdx;

            // Draw minor and major rings with different emphasis (charcoal grid)
            for (let i = 0; i < radii.length; i++) {
                if (i > ringDrawIdx) continue; // do not draw the removed rings
                const radius = radii[i];
                const isMajor = ((i + 1) % minorPerMajor) === 0;
                ctx.beginPath();
                ctx.setLineDash(isMajor ? [] : [3, 4]);
                const cc = this.settings.theme.coordinateColor;
                const alpha = isMajor ? 1.0 : 0.35;
                ctx.strokeStyle = `rgba(${cc[0]}, ${cc[1]}, ${cc[2]}, ${alpha})`;
                ctx.lineWidth = isMajor ? Math.max(1.25, this.settings.theme.coordinateLineWidth) : this.settings.theme.coordinateLineWidth;
                ctx.arc(this.center[0], this.center[1], radius, 0, 2 * Math.PI);
                ctx.stroke();
            }

            // Spokes
            const spokeRadius = radii[ringDrawIdx] || outerR; // Use the radius of the outermost visible ring
            const drawSpokes = (stepDeg, lineDash, alpha = 1, lineWidth = this.settings.theme.coordinateLineWidth) => {
                ctx.save();
                ctx.setLineDash(lineDash ?? this.settings.theme.coordinateLineDash);
                const cc = this.settings.theme.coordinateColor;
                ctx.strokeStyle = `rgba(${cc[0]}, ${cc[1]}, ${cc[2]}, ${alpha})`;
                ctx.lineWidth = lineWidth;
                const orient = Math.PI / 2; // 0° (γ0) at 6 o'clock (bottom); rotate spokes 180°
                for (let a = 0; a < 360; a += stepDeg) {
                    const rad = (a * Math.PI) / 180 + orient;
                    const x = this.center[0] + Math.cos(rad) * spokeRadius;
                    const y = this.center[1] + Math.sin(rad) * spokeRadius;
                    ctx.beginPath();
                    ctx.moveTo(this.center[0], this.center[1]);
                    ctx.lineTo(x, y);
                    ctx.stroke();
                }
                ctx.restore();
            };
            drawSpokes(15, [3, 4], 0.8);
            drawSpokes(45, [], 1, Math.max(1.5, this.settings.theme.coordinateLineWidth + 0.5));
            // Cardinal axes
            drawSpokes(90, [], 1, Math.max(2, this.settings.theme.coordinateLineWidth + 1));

            // Labels
            this._drawValues(this.center, ctx, luminaire, radii, ringValues, maxScale);
            this._drawAngularLabels(ctx, outerR);
        } finally {
            console.groupEnd();
        }
    }

    _niceStep(raw) {
        const exp = Math.floor(Math.log10(raw || 1));
        const f = raw / Math.pow(10, exp);
        let nf;
        if (f <= 1) nf = 1; else if (f <= 2) nf = 2; else if (f <= 5) nf = 5; else nf = 10;
        return nf * Math.pow(10, exp);
    }

    _drawValues(center, ctx, luminaire, radii, ringValues, maxScale) {
        if (!this.settings.showValues) return;
        ctx.fillStyle = `rgba(${this.settings.theme.textColor.join(',')})`;
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const unit = this.settings.displayUnitLabel || (luminaire.photometry.isAbsolute ? 'cd' : 'cd/klm');

        // Label only MAJOR rings along the upper vertical axis (inside rings), numbers only
        ctx.textAlign = 'left';
        const minorPerMajor = 5;
        
        // Get display scaling from settings
        const displayScale = this.settings.displayScale || 1;
        
        const maxLabelIdx = (typeof this.maxLabelRingIndex === 'number') ? this.maxLabelRingIndex : (radii.length - 1);
        for (let i = 0; i < radii.length; i++) {
            if (i > maxLabelIdx) continue; // do not label removed outer rings
            if (((i + 1) % minorPerMajor) !== 0) continue;
            const r = radii[i];
            // Apply display scaling to the label value
            const displayValue = ringValues[i] * displayScale;
            const label = `${Math.round(displayValue)}`;
            const x = center[0] + 6;
            const yTop = center[1] - r + 12;     // just below the ring at the top
            ctx.fillText(label, x, yTop);
        }

        // Caption near top-right
        ctx.textAlign = 'right';
        ctx.textBaseline = 'alphabetic';
        const outerIdx = (typeof this.maxLabelRingIndex === 'number') ? this.maxLabelRingIndex : (radii.length - 1);
        const outer = radii[outerIdx] || (this.size * 0.7);
        ctx.fillText(`Values in ${unit}`, center[0] + outer - 10, center[1] - outer + 14);
    }

    _drawAngularLabels(ctx, radius) {
        ctx.save();
        ctx.fillStyle = `rgba(${this.settings.theme.textColor.join(',')})`;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const degrees = [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 255, 270, 285, 300, 315, 330, 345];
        const labelInset = 5;
        const r = radius - labelInset; // draw labels further inside proportional to size to avoid clipping on large canvases

        for (const deg of degrees) {
            const rad = (deg * Math.PI) / 180 + Math.PI / 2; // 0° (γ0) at 6 o'clock; labels advance clockwise
            const x = this.center[0] + Math.cos(rad) * r;
            const y = this.center[1] + Math.sin(rad) * r;
            const label = (360 - deg) % 360;
            ctx.fillText(`${label}°`, x, y);
        }
        ctx.restore();
    }

    _normalizeAngle(a) {
        return ((a % 360) + 360) % 360;
    }

    _nearestCPlane(cPlanes, target) {
        if (!Array.isArray(cPlanes) || cPlanes.length === 0) return target;
        const norm = (x) => ((x % 360) + 360) % 360;
        const t = norm(target);
        let best = cPlanes[0];
        let bestDiff = Infinity;
        for (const a of cPlanes) {
            const da = Math.abs(norm(a) - t);
            const diff = Math.min(da, 360 - da);
            if (diff < bestDiff) { best = a; bestDiff = diff; }
        }
        return best;
    }

    _drawCurve(ctx, luminaire) {
        const theme = this.settings.theme;
        ctx.lineWidth = theme.curveLineWidth;
        const maxCandelas = this._getMaxCandela(luminaire);

        // Determine the best matching orthogonal C-planes available in the data
        const availableC = (Array.isArray(luminaire?.cPlanes) && luminaire.cPlanes.length) ? luminaire.cPlanes : [0, 90, 180, 270];

                let c0 = this._nearestCPlane(availableC, 0);
                let c180Target = this._normalizeAngle(c0 + 180);
                let c180 = this._nearestCPlane(availableC, c180Target);

                let c90 = this._nearestCPlane(availableC, 90);
                let c270Target = this._normalizeAngle(c90 + 180);
                let c270 = this._nearestCPlane(availableC, c270Target);

                // If flipping, swap styling assignments between the two orthogonal pairs
                const drawPairs = this.flipCPlanes
                        ? [
                                { cA: c0, cB: c180, dash: theme.c180Dash, stroke: theme.c180Stroke, fill: theme.c180Fill },
                                { cA: c90, cB: c270, dash: theme.c0Dash, stroke: theme.c0Stroke, fill: theme.c0Fill }
                            ]
                        : [
                                { cA: c0, cB: c180, dash: theme.c0Dash, stroke: theme.c0Stroke, fill: theme.c0Fill },
                                { cA: c90, cB: c270, dash: theme.c180Dash, stroke: theme.c180Stroke, fill: theme.c180Fill }
                            ];

                for (const pair of drawPairs) {
                        ctx.setLineDash(pair.dash);
                        this._drawCPlane(ctx, luminaire, maxCandelas, pair.cA, pair.stroke, pair.fill);
                        this._drawCPlane(ctx, luminaire, maxCandelas, pair.cB, pair.stroke, pair.fill);
                }
    }

    _drawCPlane(ctx, luminaire, maxCandelas, cAngle, stroke, fill) {
        // Use the same outer radius as the grid so the curve fits the container exactly
        const maxCandelasScale = (typeof this.maxPlotRadius === 'number' && this.maxPlotRadius > 0)
            ? this.maxPlotRadius
            : this.size * this._getMaxValueRatio();
        const angleModifier = cAngle < 180 ? 1 : -1;

        ctx.beginPath();
        ctx.moveTo(this.center[0], this.center[1]); // Start from the center for filling

        const values = luminaire.getValuesForCAngle(cAngle);
        const sortedGammaAngles = Array.from(values.keys()).sort((a, b) => a - b);

        for (const gammaAngle of sortedGammaAngles) {
            const raw = values.get(gammaAngle);
            const candelas = (raw || 0) * (this.settings.intensityScale ?? 1);
            const distance = (candelas / maxCandelas) * maxCandelasScale;
            const angleRad = (gammaAngle * Math.PI) / 180;

            const adjustedAngleRad = (angleModifier * angleRad) - Math.PI / 2;
            const cartesianPoint = [
                Math.cos(adjustedAngleRad) * distance,
                Math.sin(adjustedAngleRad) * distance
            ];
            const point = cartesianToScreen(this.center, cartesianPoint);
            ctx.lineTo(point[0], point[1]);
        }

        ctx.closePath(); // Close the path back to the center automatically

        // Disable area fills to show only lines

        ctx.strokeStyle = `rgba(${stroke.join(',')})`;
        ctx.stroke();
    }

    _drawLegend(ctx) {
        if (!this.settings.showLegend) {
            return;
        }
        ctx.save();
        ctx.lineWidth = this.settings.theme.curveLineWidth;
        ctx.font = '12px sans-serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';

        // Place legend inside the plot near the top-left area to avoid bottom metrics
        const padding = this._getCanvasPadding(); // This is 0
        const startX = 15; // Position from left edge
        let y = 15; // Position from top edge

        // Background behind legend for readability
        const boxW = 140;
        const boxH = 36;
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(startX - 10, y - 16, boxW, boxH);
        ctx.fill();
        ctx.stroke();
        
    // Reset text color
    ctx.fillStyle = `rgba(${this.settings.theme.textColor.join(',')})`;

        // When flipped, swap which style represents each label
        const styleC0 = this.flipCPlanes
            ? { dash: this.settings.theme.c180Dash, stroke: this.settings.theme.c180Stroke }
            : { dash: this.settings.theme.c0Dash, stroke: this.settings.theme.c0Stroke };
        const styleC90 = this.flipCPlanes
            ? { dash: this.settings.theme.c0Dash, stroke: this.settings.theme.c0Stroke }
            : { dash: this.settings.theme.c180Dash, stroke: this.settings.theme.c180Stroke };

        // C0-C180 legend
        ctx.setLineDash(styleC0.dash);
        ctx.strokeStyle = `rgba(${styleC0.stroke.join(',')})`;
        ctx.beginPath();
        ctx.moveTo(startX, y);
        ctx.lineTo(startX + 26, y);
        ctx.stroke();
        ctx.fillText('C0-C180', startX + 32, y);

        // Next line for C90-C270 (dotted)
        y += 16;
        ctx.setLineDash(styleC90.dash);
        ctx.strokeStyle = `rgba(${styleC90.stroke.join(',')})`;
        ctx.beginPath();
        ctx.moveTo(startX, y);
        ctx.lineTo(startX + 26, y);
        ctx.stroke();
        ctx.fillText('C90-C270', startX + 32, y);

        // Ensure dash state does not leak
        ctx.setLineDash([]);
        ctx.restore();
    }

    _drawMetrics(ctx, luminaire) {
        // Draw summary metrics: total flux and max intensity inside the canvas
        try {
            const flux = (luminaire && luminaire.photometry && luminaire.photometry.luminousFlux && luminaire.photometry.luminousFlux.value) ?? null;
            const actualMaxCd = this._getActualMaxCandela(luminaire);
            const displayScale = this.settings.displayScale || 1;
            const unitLabel = this.settings.displayUnitLabel || (luminaire?.photometry?.isAbsolute ? 'cd' : 'cd/klm');

            ctx.save();
            ctx.fillStyle = `rgba(${this.settings.theme.textColor.join(',')})`;
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'alphabetic';

            // Position slightly above the bottom-most grid radius, centered
            const padding = this._getCanvasPadding(); // This is 0
            const x = this.size / 2;
            let y = this.size - 12; // Position from bottom edge

            // Two-line metrics stacked from bottom upwards
            const maxText = `Maximum Intensity: ${Math.round(actualMaxCd * displayScale)} ${unitLabel}`;
            ctx.fillText(maxText, x, y);
            y -= 16;
            if (flux !== null && !isNaN(flux)) {
                const fluxText = `Total Flux: ${Math.round(flux)} lm`;
                ctx.fillText(fluxText, x, y);
            }
            ctx.restore();
        } catch (e) {
            // Non-fatal
            console.warn('[Viz] metrics draw error', e);
        }
    }

    _getActualMaxCandela(luminaire) {
        let maxCandelas = 0;
        const cAnglesToCheck = (Array.isArray(luminaire?.cPlanes) && luminaire.cPlanes.length)
            ? luminaire.cPlanes
            : [0, 90, 180, 270];
        for (const cAngle of cAnglesToCheck) {
            const values = luminaire.getValuesForCAngle(cAngle);
            for (const [, candelas] of values.entries()) {
                const scaled = (candelas || 0) * (this.settings.intensityScale ?? 1);
                if (scaled > maxCandelas) {
                    maxCandelas = scaled;
                }
            }
        }
        return maxCandelas;
    }

    _drawAngleHighlights(ctx) {
        // Angular sectors for compliance demonstration
        // Base: Green 65–85°, Orange 80–90°. Mirror across horizontal axis to the other side.
        const baseSectors = [
            { from: 65, to: 85, color: [76, 175, 80], labels: ['65°', '85°'] },
            { from: 80, to: 90, color: [255, 165, 0], labels: ['80°', '90°'] }
        ];
        // Mirror across horizontal axis: θ' = 360° - θ
        const mirrored = baseSectors.map(s => ({
            from: (360 - s.to + 360) % 360,
            to: (360 - s.from + 360) % 360,
            color: s.color,
            // Reverse labels so they align with start/end after mirroring
            labels: Array.isArray(s.labels) ? [s.labels[1], s.labels[0]] : s.labels
        }));
        const sectors = [...baseSectors, ...mirrored];

        const padding = this._getCanvasPadding();
        const maxR = (typeof this.maxPlotRadius === 'number' && this.maxPlotRadius > 0)
            ? this.maxPlotRadius
            : (this.size / 2) - padding;
        const cx = this.center[0];
        const cy = this.center[1];
        // Push labels just beyond the spoke ends but keep within padding
    const labelOut = Math.max(4, Math.min(20, Math.max(padding - 4, 0)));

        for (const s of sectors) {
            // Align with diagram where 0° is at the bottom (6 o'clock)
            const start = (s.from * Math.PI / 180) + Math.PI / 2;
            const end = (s.to * Math.PI / 180) + Math.PI / 2;

            // Wedge path
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, maxR, start, end, false);
            ctx.closePath();

            // Radial gradient from center (transparent) to edge (tinted)
            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
            grad.addColorStop(0.0, `rgba(${s.color[0]}, ${s.color[1]}, ${s.color[2]}, 0.00)`);
            grad.addColorStop(1.0, `rgba(${s.color[0]}, ${s.color[1]}, ${s.color[2]}, 0.18)`);
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.restore();

            // Draw boundary spokes
            ctx.save();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = `rgba(${s.color[0]}, ${s.color[1]}, ${s.color[2]}, 0.85)`;
            const drawRay = (theta) => {
                const x = cx + Math.cos(theta) * maxR;
                const y = cy + Math.sin(theta) * maxR;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(x, y);
                ctx.stroke();
            };
            drawRay(start);
            drawRay(end);
            ctx.restore();

            // Edge angle labels in corresponding colors (keep same text on both sides)
            ctx.save();
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = `rgba(${s.color[0]}, ${s.color[1]}, ${s.color[2]}, 0.9)`;
            const thetas = [start, end];
            const texts = Array.isArray(s.labels) ? s.labels : [`${s.from}°`, `${s.to}°`];
            for (let i = 0; i < thetas.length; i++) {
                const th = thetas[i];
                const r = maxR + labelOut;
                const x = cx + Math.cos(th) * r;
                const y = cy + Math.sin(th) * r;
                ctx.fillText(texts[i], x, y);
            }
            ctx.restore();
        }
    }

    _drawErrorMessage(ctx, message) {
        ctx.fillStyle = `rgba(${this.settings.theme.textColor.join(',')})`;
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(message, this.size / 2, this.size / 2);
    }

    _drawFlipControl(ctx) {
        // Draw a compact toggle pill at top-right inside the chart
        const padding = this._getCanvasPadding();
        const maxR = (this.size / 2) - padding;
        const xRight = this.center[0] + maxR - 12;
        const yTop = this.center[1] - maxR + 30;
        const w = 108;
        const h = 22;

        // Store click hitbox
        this._ui.flip.rect = { x: xRight - w, y: yTop, w, h };

        ctx.save();
        ctx.setLineDash([]);
        // background
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeStyle = 'rgba(0,0,0,0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(xRight - w, yTop, w, h);
        ctx.fill();
        ctx.stroke();

        // text
        ctx.fillStyle = `rgba(${this.settings.theme.textColor.join(',')})`;
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = this.flipCPlanes ? 'Flip: ON' : 'Flip: OFF';
        ctx.fillText(label, xRight - w/2, yTop + h/2);
        ctx.restore();
    }

    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        if (newSettings.theme) {
            this.settings.theme = new LightDistributionPlotterTheme({ ...this.settings.theme, ...newSettings.theme });
        }
    }
}

export class VisualizationManager {
    constructor() {
        this.plotter = new LightDistributionPlotter(new LightDistributionPlotterSettings({
            chartPadding: 0,
            useFullCanvas: true,
            enableHiDPIScaling: true
        }));
        try {
            this.unitMode = localStorage.getItem('photometry-intensity-unit') || 'auto';
        } catch {
            this.unitMode = 'auto';
        }
        try {
            this.flipCPlanes = localStorage.getItem('photometry-flip-cplanes') === 'true';
        } catch { this.flipCPlanes = false; }
        this.setupThemeDetection();
    }

    setupThemeDetection() {
        const updateTheme = () => {
            const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            // Use charcoal tones regardless of theme for better readability
            const coord = [80, 80, 80, 1];
            const text = [32, 32, 32, 1];
            const newThemeSettings = new LightDistributionPlotterTheme({
                coordinateColor: coord,
                textColor: text
            });
            this.plotter.updateSettings({ theme: newThemeSettings, showLegend: true });
        };
        updateTheme();
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        if (mq && mq.addEventListener) {
            mq.addEventListener('change', updateTheme);
        } else if (mq && mq.addListener) {
            mq.addListener(updateTheme);
        }
    }

    setIntensityUnitMode(mode) {
        this.unitMode = mode || 'auto';
        try { localStorage.setItem('photometry-intensity-unit', this.unitMode); } catch {}
    }

    getIntensityUnitMode() {
        // Check if toggle is available and get its state
        const toggle = document.getElementById('intensity-scale-toggle');
        if (toggle) {
            return toggle.checked ? 'cd/klm' : 'cd';
        }
        return this.unitMode || 'auto';
    }

    setFlipCPlanes(on) {
        this.flipCPlanes = !!on;
        try { localStorage.setItem('photometry-flip-cplanes', String(this.flipCPlanes)); } catch {}
    }

    computeIntensityConfig(luminaire) {
        const mode = this.getIntensityUnitMode();
        const isAbs = !!(luminaire?.photometry?.isAbsolute);
        const flux = luminaire?.photometry?.luminousFlux?.value;
        const lamps = luminaire?.lamps?.[0];
        const fallbackFlux = (lamps?.numberOfLamps && lamps?.lumensPerLamp) ? (lamps.numberOfLamps * lamps.lumensPerLamp) : null;
        const klm = (flux ?? fallbackFlux) ? ((flux ?? fallbackFlux) / 1000) : 0;

        // Always keep the same scale (1) for diagram size - only change the display labels
        if (mode === 'cd/klm') {
            // For cd/klm display, divide candela values by kilolumens
            const displayScale = klm > 0 ? (1 / klm) : 1;
            return { scale: 1, label: 'cd/klm', displayScale, klm };
        } else {
            // For cd display, show raw candela values
            return { scale: 1, label: 'cd', displayScale: 1, klm };
        }
    }

    drawLightDistribution(canvas, luminaire) {
        if (!canvas || !luminaire) {
            console.warn('Canvas or luminaire not provided to visualization');
            return;
        }
        
        // Clear canvas before drawing
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const cfg = this.computeIntensityConfig(luminaire);
        this.plotter.updateSettings({ 
            intensityScale: cfg.scale, 
            displayUnitLabel: cfg.label,
            displayScale: cfg.displayScale 
        });
        this.plotter.flipCPlanes = !!this.flipCPlanes;

        this.plotter.size = Math.min(canvas.width, canvas.height);
        this.plotter.draw(canvas, luminaire);
        this._lastLuminaire = luminaire;
        this._ensureCanvasInteractions(canvas);
    }

    exportCanvasAsImage(canvas, format = 'png') {
        return new Promise((resolve) => {
            canvas.toBlob((blob) => {
                resolve(blob);
            }, `image/${format}`);
        });
    }

    exportCanvasAsDataURL(canvas, format = 'png') {
        return canvas.toDataURL(`image/${format}`);
    }

    _ensureCanvasInteractions(canvas) {
        if (!this._handlersBound) {
            this._handlersBound = true;
            canvas.addEventListener('mousemove', (e) => {
                const rect = canvas.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const box = this.plotter?._ui?.flip?.rect;
                const over = !!(box && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h);
                canvas.style.cursor = over ? 'pointer' : '';
            });
            canvas.addEventListener('mouseleave', () => {
                canvas.style.cursor = '';
            });
            canvas.addEventListener('click', (e) => {
                const rect = canvas.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const box = this.plotter?._ui?.flip?.rect;
                if (box && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
                    // Toggle flip and redraw
                    this.setFlipCPlanes(!this.flipCPlanes);
                    if (this._lastLuminaire) {
                        this.drawLightDistribution(canvas, this._lastLuminaire);
                    }
                }
            });
        }
    }

    renderPolarChart(canvasId, intensities, gammaAngles = null) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn('Canvas not found:', canvasId);
            return;
        }
        
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const maxRadius = Math.min(w, h) / 2 * 0.85;
        
        if (!intensities || intensities.length === 0) {
            ctx.fillStyle = '#666';
            ctx.font = '16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('No data available', cx, cy);
            return;
        }
        
        const maxCd = Math.max(...intensities);
        if (maxCd === 0) {
            ctx.fillStyle = '#666';
            ctx.font = '16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('No intensity data', cx, cy);
            return;
        }
        
        // Dynamic rings: 1-2-5 scaling
        const rings = this.getDynamicRings(maxCd);
        
        // Draw rings
        rings.forEach((ringValue, i) => {
            const radius = (ringValue / maxCd) * maxRadius;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
            ctx.strokeStyle = '#ddd';
            ctx.lineWidth = 1;
            ctx.stroke();
            
            // Ring labels
            ctx.fillStyle = '#666';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(ringValue + ' cd', cx + radius + 5, cy - 5);
        });
        
        // Draw angular lines and labels
        for (let angle = 0; angle < 360; angle += 30) {
            const rad = angle * Math.PI / 180;
            const x = cx + Math.cos(rad - Math.PI / 2) * maxRadius;
            const y = cy + Math.sin(rad - Math.PI / 2) * maxRadius;
            
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(x, y);
            ctx.strokeStyle = '#eee';
            ctx.lineWidth = 1;
            ctx.stroke();
            
            // Angle labels
            const labelX = cx + Math.cos(rad - Math.PI / 2) * (maxRadius + 15);
            const labelY = cy + Math.sin(rad - Math.PI / 2) * (maxRadius + 15);
            ctx.fillStyle = '#666';
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(angle + '°', labelX, labelY);
        }
        
        // Plot intensity curve
        ctx.beginPath();
        intensities.forEach((cd, i) => {
            const angle = (i / intensities.length) * 2 * Math.PI;
            const radius = (cd / maxCd) * maxRadius;
            const x = cx + Math.cos(angle - Math.PI / 2) * radius;
            const y = cy + Math.sin(angle - Math.PI / 2) * radius;
            
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        ctx.closePath();
        ctx.strokeStyle = '#3182ce';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = 'rgba(49, 130, 206, 0.1)';
        ctx.fill();
        
        // Update legend
        const legend = document.getElementById('polar-legend');
        if (legend) {
            legend.innerHTML = '<span style="color:#3182ce">●</span> Luminous intensity distribution';
        }
    }
    
    getDynamicRings(maxCd) {
        const rings = [];
        let step = Math.pow(10, Math.floor(Math.log10(maxCd)));
        if (step === 0) step = 1;
        
        let value = step;
        while (value < maxCd) {
            rings.push(Math.round(value));
            if (value * 2.5 < maxCd) {
                value *= 2.5;
            } else if (value * 2 < maxCd) {
                value *= 2;
            } else {
                value *= 1.25;
            }
        }
        rings.push(Math.ceil(maxCd));
        return rings;
    }
}

const visualizer = new VisualizationManager();
window.visualizer = visualizer;
window.VisualizationManager = VisualizationManager;
export { visualizer };
