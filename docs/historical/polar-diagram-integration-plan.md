# Polar Diagram Integration – Phase 1 Plan

## Objective
Embed the standalone photometry viewer (located under `POLAR-DIAGRAM/`) into the main application's Polar Diagram collapsible section so it renders with its bundled sample IES file. This phase focuses purely on static embedding; no wiring to live application state yet.

## Constraints & Assumptions
- No build tooling changes; reuse the viewer’s existing ES module bundle.
- Keep integration non-destructive—no refactors to the viewer’s source files.
- Assets must be served from within the main app so the viewer can fetch CSS/JS/IES without cross-origin issues.
- Collapsible behaviour and existing layout in `public/index.html` must be preserved.

## Integration Steps
1. **Mirror Viewer Assets**
   - Copy the viewer’s `/public` bundle (CSS, JS, assets) plus at least one sample IES file into the host app under `public/polar-viewer/`.
   - Ensure the folder structure is retained so relative imports continue to resolve.

2. **Expose Assets via Express**
   - Update `server.js` to serve the new directory: `app.use('/polar-viewer', express.static(path.join(__dirname, 'public', 'polar-viewer')));`.
   - Optional: If sample files remain under the viewer folder, verify they’re reachable at `/polar-viewer/sample-ies-files/<file>.ies`.

3. **Inject Mount Point**
   - Replace the placeholder paragraph in the Polar Diagram collapsible (`public/index.html`, `#polar-diagram-section`) with a dedicated mount container, e.g. `<div id="polar-diagram-mount"></div>`.
   - Leave the collapsible markup and toggle script untouched.

4. **Bootstrap the Viewer**
   - Add a small module (e.g. `public/js/polarDiagramEmbed.js`) that:
     ```js
     import { createPhotometryViewer } from '/polar-viewer/js/embed/index.mjs';
     window.addEventListener('DOMContentLoaded', () => {
       createPhotometryViewer('#polar-diagram-mount', {
         autoLoadSample: true,
         assetBaseUrl: '/polar-viewer',
         defaultFile: '/polar-viewer/sample-ies-files/<sample>.ies',
         sampleFilesEndpoint: null,
         exposeGlobal: false
       });
     });
     ```
   - Reference this script from `public/index.html` (or the existing main bundle) using `<script type="module" src="/js/polarDiagramEmbed.js"></script>`.

5. **Verify Phase 1**
   - Run the app, expand the Polar Diagram card, and confirm the chart appears.
   - Check browser console for 404s or errors. Resolve any missing asset paths.

## Next Steps (Phase 2 Preview)
- Replace the static sample loader with a bridge that feeds `state.horizontalAngles`, `state.verticalAngles`, and `getActiveCandelaGrid()` into the viewer.
- Hook into `notifyCandelaListeners()` to keep the chart updated with tilt/state changes.
- Align styling with the surrounding layout (tweak `.photometry-viewer-shell` as needed).
