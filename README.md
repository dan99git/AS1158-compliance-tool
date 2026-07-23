# IES Compliance Tool

**A web application for evaluating outdoor luminaire compliance with AS/NZS 1158.3.1:2020 — Category P pedestrian lighting.**

Parse IES (LM-63-2002) photometric files, apply real-world tilt adjustments, and instantly verify DGIP, LLI, and UWLR compliance from a single workspace. Built for lighting engineers, designers, and certifiers working with the Australian/New Zealand road and public-space lighting standard series.

---

## Table of Contents

- [Why This Tool Exists](#why-this-tool-exists)
- [Features](#features)
- [Quick Start](#quick-start)
- [Documentation](#documentation)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [API Reference](#api-reference)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Licence](#licence)

---

## Why This Tool Exists

Evaluating luminaire compliance against AS/NZS 1158.3.1 typically involves:

1. Manually extracting photometric data from IES files.
2. Building spreadsheets to calculate DGIP, LLI, and UWLR for every luminaire × mounting-height × tilt combination.
3. Cross-referencing multiple tables in the standard for each project.

This tool eliminates that manual workflow. Upload an IES file, set the mounting parameters, and get instant pass/fail results with full calculation transparency — including the exact angles, intensities, and projected areas that drive each result.

---

## Features

### IES File Viewer
- Full IES LM-63-2002 parser with keyword extraction (`[TEST]`, `[TESTLAB]`, `[MANUFAC]`, `[LAMP]`, etc.)
- LDT file support (EULUMDAT format)
- Interactive candela table with angle-band highlighting (DGIP 65°–85°, LLI 80°–90°)
- Tilt adjustment — apply any installation tilt angle and see the recalculated candela distribution in real time
- C-plane rotation (realign C0 by +90°) for luminaires measured in non-standard orientations
- IES file export — download the modified (tilted/rotated) photometric data as a new IES file
- Polar intensity diagram (embedded canvas viewer)

### Compliance Checker
- **DGIP** (Discomfort Glare Index for Pedestrians) — full CIE-style spherical rotation of photometric data, projected luminous area calculation with tilt, mounting-height threshold selection, intensity validation summary
- **LLI** (Limitation of Luminous Intensity) — absolute and per-1000-lm limits at 80°–<90° and at 90°, with tilt-adjusted angle mapping
- **UWLR** (Upward Waste Light Ratio) — hemisphere flux integration, application-type and light-source-type limit selection (PA/PR/LATM × SSL/Non-SSL)

### Multi-Luminaire Evaluation Tables
- **Control of Glare & UWL LTPs** — tabular entry for multiple luminaires with auto-calculated DGIP, LLI, and UWLR per row
- **Category P LTPs** — subcategory classification (PR, PP, PC, PA, PE), maintenance factor calculation (LDD × LLD), illuminance and uniformity requirements per Tables 2.1–2.5 and 3.1–3.2

### Methodology Reference
Built-in methodology tabs explaining:
- Luminous area and projected-area geometry
- DGIP formula derivation and tilt interaction
- LLI intensity limits and scaling rules
- UWLR flux calculation and regulatory thresholds

### General
- Dark mode toggle
- Collapsible card layout — focus on the section you need
- Built-in User Guide modal
- Licence & standards reference modal (full AS/NZS 1158 series listing)
- File save/load (server-side Markdown storage)
- Dev Lab (development/experimental features, behind the app login)

---

## Quick Start

### Prerequisites

| Requirement | Version |
|-------------|---------|
| [Node.js](https://nodejs.org/) | 20.x or later |
| npm | Included with Node.js |

### Run Locally

```bash
# 1. Clone the repo (replace with your actual repository URL)
git clone https://github.com/YOUR-USERNAME/ies-compliance-tool.git
cd ies-compliance-tool

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env          # Linux/macOS
# copy .env.example .env      # Windows CMD
#    Edit .env and set APP_AUTH_USERNAME plus a strong APP_AUTH_PASSWORD

# 4. Start the server
npm start
```

Open **http://localhost:8090** in your browser.

### Run with Docker

```bash
# Option A: Docker Compose (recommended)
docker compose up -d

# Option A on macOS/Linux using the helper scripts
sh ./start.sh
sh ./stop.sh

# Option B: Manual build
docker build -t ies-tool .
docker run -p 8090:8090 --env-file .env ies-tool
```

On Windows, you can also use the included `start.bat` which tears down, rebuilds (no cache), and starts the container in the foreground:

```bat
.\start.bat
```

---

## Documentation

Detailed documentation lives in the `docs/` directory:

| Folder | Contents |
|--------|----------|
| `docs/guides/` | User-facing how-to guides (user guide, 3D printing guide, LCS calculator, Dev Lab) |
| `docs/reference/` | Technical standards research — CIE 121, CIE 140, tilt/polar analysis, DGIP methodology |
| `docs/development/` | Architecture, roadmap, refactoring plans, plugin system |
| `docs/historical/` | Completed planning documents preserved as decision records |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Server** | Node.js 20 + Express 4 |
| **Security** | helmet, cors, express-rate-limit, morgan, username/password auth, optional API-key auth |
| **Frontend** | Vanilla HTML/CSS/JS (ES modules), Canvas API |
| **Photometrics** | Custom IES LM-63-2002 parser, CIE spherical tilt rotation, zonal flux integration |
| **Container** | Docker (Alpine), Docker Compose |

No build step required — the frontend uses native ES modules loaded directly by the browser.

---

## Project Structure

```
├── server.js                  # Express entry point (API + static serving)
├── package.json               # Dependencies & scripts
├── Dockerfile                 # Production image (Node 20 Alpine)
├── docker-compose.yml         # Compose config with named volumes
├── start.bat                  # Windows Docker rebuild-and-run script
├── .env.example               # Environment variable template
│
├── public/                    # Static frontend (served at /)
│   ├── index.html             # Main single-page application
│   ├── login.html             # App login page
│   ├── dev.html               # Dev Lab
│   ├── css/
│   │   ├── styles.css         # Core layout, dark mode, cards
│   │   ├── tables.css         # Shared table styles
│   │   ├── tabs.css           # Tab navigation
│   │   ├── modals.css         # Modal dialogs
│   │   ├── warnings.css       # Warning popups
│   │   ├── compliance-table.css
│   │   ├── spec-table-glare.css   # Glare & UWL LTP table
│   │   ├── spec-table-catp.css    # Category P LTP table
│   │   └── tilt-visualization.css
│   ├── js/
│   │   ├── main.js            # App bootstrap (imports all modules)
│   │   ├── polarDiagramEmbed.js
│   │   └── modules/
│   │       ├── globals.js         # Shared application state
│   │       ├── ui.js              # Tab navigation, dark mode, collapsibles
│   │       ├── iesParser.js       # IES LM-63-2002 file parser
│   │       ├── ldtParser.js       # EULUMDAT (LDT) file parser
│   │       ├── iesExporter.js     # Export modified IES data
│   │       ├── iesCorrection.js   # C-plane rotation / C0 realignment
│   │       ├── dataDisplay.js     # Luminaire metadata & candela table rendering
│   │       ├── fileOperations.js  # Save / load / delete via API
│   │       ├── tiltCalculations.js    # CIE spherical tilt rotation maths
│   │       ├── tiltVisualization.js   # Tilt angle visualisation
│   │       ├── luminousArea.js    # Projected luminous area methodology
│   │       ├── tableManager.js    # Glare & UWL spec table logic
│   │       ├── rowCalculations.js # Per-row compliance calculations
│   │       ├── categoryP.js       # Category P LTP table logic
│   │       ├── candelaCsvSync.js  # CSV candela data sync
│   │       ├── warnings.js        # Incomplete-feature warning modals
│   │       ├── dgipMethodology.js # DGIP methodology tab content
│   │       ├── lliMethodology.js  # LLI methodology tab content
│   │       ├── uwlrMethodology.js # UWLR methodology tab content
│   │       └── calculations/
│   │           ├── index.js       # Calculation orchestrator
│   │           ├── dgip.js        # DGIP calculation engine
│   │           ├── lli.js         # LLI calculation engine
│   │           └── uwlr.js       # UWLR calculation engine
│   └── polar-viewer/          # Embedded polar diagram sub-app
│       ├── index.html
│       ├── css/
│       ├── js/
│       └── assets/
│
├── docs/                      # All project documentation
│   ├── guides/                # User-facing guides
│   ├── reference/             # Standards research & technical papers
│   ├── development/           # Architecture, roadmaps, planning
│   └── historical/            # Completed task plans (decision record)
│
├── scripts/                   # Utility scripts
│   ├── deep-audit-ies.js      # Deep IES file audit tool
│   └── verify-ies-parse.js    # IES parser verification
│
└── stored_files/              # Runtime file storage (git-ignored)
```

---

## API Reference

The server exposes a small REST API for file persistence. In production, app and API routes require the configured username/password gate unless an optional `x-api-key` is supplied by a non-browser client.

Browser logins also receive a signed workspace cookie. Stored Markdown files are scoped to that workspace, so separate browsers or machines do not share saved uploads unless they share the same workspace cookie.

### Read Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/sample-files` | List bundled sample IES files |
| `GET` | `/api/files` | List Markdown reports for the current workspace |
| `GET` | `/api/file/:filename` | Read a Markdown report from the current workspace |

### Write Endpoints

These require the app username/password gate. Non-browser clients may use `x-api-key` if `API_KEY` is configured.

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `POST` | `/api/file` | `{ "filename": "...", "content": "..." }` | Create or overwrite a Markdown file in the current workspace |
| `DELETE` | `/api/file/:filename` | — | Delete a stored file from the current workspace |

In `production`, server startup fails unless `APP_AUTH_USERNAME` and a non-default `APP_AUTH_PASSWORD` of at least 10 characters are set.

### Rate Limiting

API endpoints are rate-limited to **200 requests per 15-minute window** per IP.

---

## Environment Variables

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `PORT` | `8090` | No | HTTP listen port |
| `NODE_ENV` | `development` | No | Runtime mode. In `production`, app auth is required |
| `APP_AUTH_USERNAME` | — | **Yes** in production | Username for app access |
| `APP_AUTH_PASSWORD` | — | **Yes** in production | Password for app access |
| `API_KEY` | — | No | Optional secret for non-browser API clients |
| `CORS_ORIGINS` | — | No | Comma-separated allowed browser origins for cross-origin API access |

Copy `.env.example` to `.env` and fill in your values.

---

## Deployment

### Docker Compose (Recommended)

```bash
# Bring up in detached mode
docker compose up -d

# View logs
docker compose logs -f

# Tear down
docker compose down
```

The Compose file:
- Builds from the Dockerfile (Node 20 Alpine, non-root user)
- Reads environment from `.env`
- Persists `stored_files/` in a named Docker volume
- Includes a health check (HTTP probe every 30s)

### Behind a Reverse Proxy (Cloudflare Tunnel, nginx, etc.)

The app binds to `0.0.0.0:8090`. Place your reverse proxy in front for HTTPS termination and domain routing. CORS is enabled by default.
The included Docker Compose file publishes it on `127.0.0.1:8090` for local reverse proxies and Cloudflare Tunnel.

### Security Checklist

- [ ] Set a strong, random `APP_AUTH_PASSWORD` in `.env`
- [ ] Set `NODE_ENV=production`
- [ ] Run behind HTTPS (reverse proxy or tunnel)
- [ ] Review rate-limit settings for your traffic profile
- [ ] Ensure `stored_files/` volume is backed up

---

## Contributing

Contributions are welcome! To get started:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes (`git commit -m 'feat: add my feature'`)
4. Push to the branch (`git push origin feature/my-feature`)
5. Open a Pull Request

### Development Mode

```bash
# Linux/macOS
npm run dev

# Windows (npm run dev uses Unix shell syntax — run directly instead)
set NODE_ENV=development & node --watch server.js
```

This starts the server with `--watch` for auto-reload. The Dev Lab is accessible at `http://localhost:8090/dev`.

---

## Licence

© 2025 Eminent Services Group Pty Ltd trading as **ai Lighting**.

This project is licensed under the [Creative Commons Attribution-NonCommercial 4.0 International](https://creativecommons.org/licenses/by-nc/4.0/) licence.

**You are free to:**
- **Share** — copy and redistribute the material in any medium or format
- **Adapt** — remix, transform, and build upon the material

**Under the following terms:**
- **Attribution** — You must give appropriate credit, provide a link to the licence, and indicate if changes were made.
- **NonCommercial** — You may not use the material for commercial purposes.

Produced with approval from Standards Australia as not infringing on copyright material.

For commercial licensing enquiries, contact **support@ailighting.com**.

[![CC BY-NC 4.0](https://licensebuttons.net/l/by-nc/4.0/88x31.png)](https://creativecommons.org/licenses/by-nc/4.0/)
