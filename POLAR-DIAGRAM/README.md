# Photometric Viewer Web

A browser-based viewer for IES and EULUMDAT photometric files. The project can run as a standalone Express app or be embedded as a drop-in widget inside other web experiences.

## Standalone usage

```powershell
npm install
npm run start
```

Then navigate to `http://localhost:8091` to upload IES/LDT/CSV files or explore the bundled samples.

## Drop-in widget

Install the package from your project and mount it wherever you need a polar plot:

```javascript
import { createPhotometryViewer } from 'photometric-viewer-web';

document.addEventListener('DOMContentLoaded', () => {
  const { app } = createPhotometryViewer('#photometry-container', {
    autoLoadSample: false,
    assetBaseUrl: '/node_modules/photometric-viewer-web/public',
    sampleFilesEndpoint: '/api/photometry-samples'
  });

  // Optionally load your own photometric file
  fetch('/api/my-luminaire.ies')
    .then((res) => res.text())
    .then((content) => app.loadPhotometricFile(content, 'my-luminaire.ies'));
});
```

When running under a bundler (Vite, Webpack, Next.js, etc.) the helper automatically injects the required CSS files. Override `assetBaseUrl` if your build pipeline emits the static assets to a different location.

### Factory Options

| Option | Default | Description |
| --- | --- | --- |
| `autoLoadSample` | `false` | Automatically load from `sampleFilesEndpoint` after mount. |
| `sampleFilesEndpoint` | `/api/sample-files` | REST endpoint returning an array of `{ name, path }` objects. |
| `defaultFile` | `null` | Absolute or relative URL of a photometric file to fetch on boot. |
| `assetBaseUrl` | `null` | Base URL used when injecting viewer CSS assets. Leave `null` to rely on `import.meta.url`. |
| `sampleFileDelay` | `100` | Delay (ms) before the default sample load starts. |
| `exposeGlobal` | `true` | Whether to expose `window.photometryApp` for legacy integrations. |
| `debug` | `undefined` | Force-enable or disable UI debug logging. |
| `preserveContent` | `false` | Append the viewer shell without clearing the container contents. |
| `template` | Internal default | Override the injected HTML structure. Provide your own markup when custom layout is required. |

### API Surface

The factory returns `{ app, mountNode, destroy }`:

- `app` is the `PhotometryWebApp` instance with methods such as `loadPhotometricFile`, `exportLuminaireAsJSON`, etc.
- `mountNode` is the DOM node containing the viewer shell (useful for styling or portals).
- `destroy()` removes the viewer DOM from the page; call it when tearing down the host route/component.

## Development

- `npm run dev` – start the Express server with static assets.
- Source code lives under `public/js/` (core viewer) and `src/` (embed facade).
- Addon examples live under `public/js/addons/`.

Pull requests and issues are welcome!
