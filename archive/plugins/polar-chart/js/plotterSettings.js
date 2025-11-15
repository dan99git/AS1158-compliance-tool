export class DiagramStyle {
    static SIMPLE = 1;
    static DETAILED = 2;
}

export class SnapValueAnglesTo {
    static MAX_VALUE = 1;
    static ROUND_NUMBER = 2;
}

export class DisplayHalfSpaces {
    static BOTH = 1;
    static ONLY_RELEVANT = 2;
}

export class LightDistributionPlotterTheme {
    constructor(data = {}) {
        this.backgroundColor = data.backgroundColor ?? null;
        this.coordinateLineWidth = data.coordinateLineWidth ?? 1;
        this.coordinateLineDash = data.coordinateLineDash ?? [3];
        // Use 0-255 for RGB and 0-1 for alpha
        this.coordinateColor = data.coordinateColor ?? [120, 120, 120, 1];
        this.textColor = data.textColor ?? [40, 40, 40, 1];
        this.curveLineWidth = data.curveLineWidth ?? 2.5;
        // C0/C180-like plane: Blue (stroke + translucent fill)
        this.c0Stroke = data.c0Stroke ?? [54, 99, 232, 1];      // #3663E8
        this.c0Fill = data.c0Fill ?? [54, 99, 232, 0.18];       // translucent blue fill
        this.c0Dash = data.c0Dash ?? [];
        // C90/C270-like plane: Red (stroke + translucent fill, dotted line to differentiate)
        this.c180Stroke = data.c180Stroke ?? [217, 85, 80, 1];  // #D95550
        this.c180Fill = data.c180Fill ?? [217, 85, 80, 0.18];   // translucent red fill
        this.c180Dash = data.c180Dash ?? [2, 4];
    }
}

export class LightDistributionPlotterSettings {
    constructor(data = {}) {
        this.style = data.style ?? DiagramStyle.DETAILED;
        this.showLegend = data.showLegend ?? true;
        this.showValues = data.showValues ?? true;
        this.snapValueAnglesTo = data.snapValueAnglesTo ?? SnapValueAnglesTo.ROUND_NUMBER;
        this.displayHalfSpaces = data.displayHalfSpaces ?? DisplayHalfSpaces.BOTH;

        // Intensity display configuration
        // intensityScale: multiply raw intensity by this factor before plotting and computing max
        // displayUnitLabel: string to show in the diagram (e.g., 'cd' or 'cd/klm')
        this.intensityScale = typeof data.intensityScale === 'number' ? data.intensityScale : 1;
        this.displayUnitLabel = data.displayUnitLabel ?? null;

        this.theme = data.theme instanceof LightDistributionPlotterTheme ? data.theme : new LightDistributionPlotterTheme(data.theme);
        // New: configurable padding between outer grid circle and canvas edge (device pixels, before DPR upscale)
        this.chartPadding = typeof data.chartPadding === 'number' ? data.chartPadding : 0;
        // New: whether to center plot in the full (possibly rectangular) canvas instead of forcing square cropped area
        this.useFullCanvas = data.useFullCanvas ?? true;
        // New: enable automatic high-DPI scaling (devicePixelRatio). If false we preserve existing behavior.
        this.enableHiDPIScaling = data.enableHiDPIScaling ?? true;
    }
}
