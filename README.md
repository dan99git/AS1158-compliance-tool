# IES Compliance Tool

A web-based IES LM-63-2002 compliance verification tool built with Node.js and Express. Upload, parse, and validate IES photometric data files against industry standards.

## Features

- **IES File Parsing** — Parse and validate IES LM-63-2002 photometric data files
- **Compliance Verification** — Check files against AS/NZS 1158 and related standards
- **Polar Diagram Viewer** — Visualise luminous intensity distribution
- **File Storage** — Save and manage analysis results as Markdown reports
- **Dev Lab** — Development environment for testing and experimentation

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) 20.x or later
- npm (included with Node.js)

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd ies-compliance-tool

# Install dependencies
npm install

# Copy the environment template and configure
cp .env.example .env
# Edit .env and set a strong API_KEY

# Start the server
npm start
```

The application will be available at `http://localhost:8090`.

### Docker

```bash
# Build and run with Docker Compose
docker compose up -d

# Or build manually
docker build -t ies-tool .
docker run -p 8090:8090 --env-file .env ies-tool
```

## Project Structure

```
├── server.js              # Express application entry point
├── public/                # Static frontend assets
│   ├── index.html         # Main application page
│   ├── css/               # Stylesheets
│   ├── js/                # Client-side JavaScript modules
│   └── polar-viewer/      # Polar diagram sub-application
├── docs/                  # All project documentation
│   ├── guides/            # User-facing how-to guides
│   ├── reference/         # Technical standards & research
│   ├── development/       # Architecture, roadmaps, planning
│   └── historical/        # Completed task plans (decision record)
├── scripts/               # Utility & audit scripts
├── start.bat              # Docker rebuild-and-run script
├── Dockerfile             # Production Docker image
├── docker-compose.yml     # Docker Compose configuration
└── .env.example           # Environment variable template
```

## API Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/sample-files` | List available sample IES files | No |
| `GET` | `/api/files` | List stored markdown reports | No |
| `GET` | `/api/file/:filename` | Read a stored file | No |
| `POST` | `/api/file` | Save/update a file | API Key |
| `DELETE` | `/api/file/:filename` | Delete a file | API Key |

**Authentication:** Write/delete endpoints require an `x-api-key` header matching the `API_KEY` environment variable.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8090` | Server port |
| `NODE_ENV` | `production` | Environment (`development` / `production`) |
| `API_KEY` | — | Required. Secret key for write/delete API endpoints |

## Development

```bash
# Run in development mode with auto-reload
npm run dev

# The dev lab is available at http://localhost:8090/dev
# (only accessible when NODE_ENV !== 'production')
```

## License

ISC
