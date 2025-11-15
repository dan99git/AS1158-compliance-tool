import { PhotometryWebApp } from '../public/js/photometry-web-app.js';

const REQUIRED_STYLE_FILES = [
    'css/libadwaita.css',
    'css/components.css',
    'css/main.css'
];

const DEFAULT_TEMPLATE = `
<div class="main-layout">
    <aside class="sidebar" style="display:none">
        <header class="sidebar-header">
            <span class="sidebar-title">Photometry</span>
            <button class="sidebar-add" id="sidebar-add-btn">+</button>
        </header>
        <ul id="file-list" class="file-list"></ul>
    </aside>
    <main class="content-area">
        <div class="tabs-container">
            <section id="polar-content" class="tab-content-area">
                <div class="polar-chart-wrapper">
                    <canvas id="polar-chart" width="500" height="500"></canvas>
                    <div class="chart-overlay-bottom">
                        <div id="polar-legend"></div>
                        <div id="polar-metrics"></div>
                    </div>
                </div>
                <label class="intensity-toggle" style="display:none;">
                    <input type="checkbox" id="intensity-scale-toggle" checked>
                    Absolute candela
                </label>
            </section>
        </div>
    </main>
</div>
<input type="file" id="file-input" style="display:none" accept=".ies,.ldt,.csv" />
`;

const EMBED_DEFAULTS = {
    autoLoadSample: false,
    exposeGlobal: true,
    sampleFilesEndpoint: '/api/sample-files',
    sampleFileDelay: 100,
    defaultFile: null,
    debug: undefined,
    assetBaseUrl: null,
    preserveContent: false
};

function resolveTarget(target) {
    if (typeof document === 'undefined') {
        throw new Error('createPhotometryViewer can only run in a browser environment.');
    }

    if (typeof Element !== 'undefined' && target instanceof Element) {
        return target;
    }

    if (typeof target === 'string') {
        const resolved = document.querySelector(target);
        if (!resolved) {
            throw new Error(`No element matches selector: ${target}`);
        }
        return resolved;
    }

    throw new Error('Target must be a selector string or an Element.');
}

function normalizeBaseUrl(assetBaseUrl) {
    if (!assetBaseUrl) return null;
    return assetBaseUrl.endsWith('/') ? assetBaseUrl.slice(0, -1) : assetBaseUrl;
}

function resolveAssetHref(relativePath, assetBaseUrl) {
    const normalizedBase = normalizeBaseUrl(assetBaseUrl);
    if (normalizedBase) {
        return `${normalizedBase}/${relativePath}`;
    }

    return new URL(`../public/${relativePath}`, import.meta.url).href;
}

function ensureStyles(assetBaseUrl) {
    if (typeof document === 'undefined') return;

    const head = document.head || document.querySelector('head');
    if (!head) return;

    REQUIRED_STYLE_FILES.forEach((relativePath) => {
        const href = resolveAssetHref(relativePath, assetBaseUrl);
        if (!document.querySelector(`link[data-photometry-style="${href}"]`)) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href;
            link.dataset.photometryStyle = href;
            head.appendChild(link);
        }
    });
}

function buildShell(container, template = DEFAULT_TEMPLATE, { preserveContent } = {}) {
    if (!preserveContent) {
        container.innerHTML = '';
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'photometry-viewer-shell';
    wrapper.innerHTML = template;
    container.appendChild(wrapper);
    return wrapper;
}

export function createPhotometryViewer(target, options = {}) {
    const container = resolveTarget(target);
    const settings = { ...EMBED_DEFAULTS, ...options };

    ensureStyles(settings.assetBaseUrl);
    const mountNode = buildShell(container, settings.template || DEFAULT_TEMPLATE, settings);

    const app = new PhotometryWebApp({
        root: mountNode,
        autoLoadSample: settings.autoLoadSample,
        exposeGlobal: settings.exposeGlobal,
        sampleFilesEndpoint: settings.sampleFilesEndpoint,
        defaultFile: settings.defaultFile,
        sampleFileDelay: settings.sampleFileDelay,
        debug: settings.debug
    });

    return {
        app,
        mountNode,
        destroy() {
            if (mountNode && mountNode.parentNode) {
                mountNode.parentNode.removeChild(mountNode);
            }
        }
    };
}

export { PhotometryWebApp };
