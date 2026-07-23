# Self-Hosting & Deployment Guide

Everything you need to deploy the IES Compliance Tool in production — whether on a local server, a cloud VM, or via Docker behind a Cloudflare Tunnel.

---

## Table of Contents

- [Requirements](#requirements)
- [Option 1: Docker Compose (Recommended)](#option-1-docker-compose-recommended)
- [Option 2: Bare Node.js](#option-2-bare-nodejs)
- [Environment Configuration](#environment-configuration)
- [Reverse Proxy Setup](#reverse-proxy-setup)
  - [Cloudflare Tunnel](#cloudflare-tunnel)
  - [nginx](#nginx)
- [Persistent Storage](#persistent-storage)
- [Updating](#updating)
- [Monitoring & Health Checks](#monitoring--health-checks)
- [Security Hardening](#security-hardening)
- [Backup & Restore](#backup--restore)

---

## Requirements

| Component | Minimum Version | Notes |
|-----------|----------------|-------|
| **Node.js** | 20.x LTS | Only needed for bare-metal deployment |
| **Docker** | 20.x | Only needed for containerised deployment |
| **Docker Compose** | v2 | Included with Docker Desktop |
| **RAM** | 256 MB | The app is lightweight |
| **Disk** | 100 MB + stored files | Base image + dependencies |

---

## Option 1: Docker Compose (Recommended)

This is the simplest production deployment. The included `docker-compose.yml` handles the build, networking, volumes, and health checks.

### Initial Setup

```bash
# 1. Clone the repository
git clone https://github.com/<your-org>/ies-compliance-tool.git
cd ies-compliance-tool

# 2. Create your environment file
cp .env.example .env

# 3. Edit .env — at minimum, set:
#    APP_AUTH_USERNAME=daniel
#    APP_AUTH_PASSWORD=<a-strong-random-string>
#    NODE_ENV=production

# 4. Build and start
docker compose up -d
```

The app is now running at `http://localhost:8090`.

### What the Compose file does

- **Builds** a Node 20 Alpine image with production dependencies only
- **Runs** as a non-root user (`nodejs:1001`)
- **Mounts** a named volume for `stored_files/` (persists across rebuilds)
- **Scopes** browser-saved files by signed workspace cookie under `stored_files/sessions/`
- **Reads** environment from your `.env` file
- **Publishes** the app on `127.0.0.1:8090` for local reverse proxies and Cloudflare Tunnel
- **Health checks** every 30 seconds via HTTP probe
- **Restarts** automatically unless explicitly stopped

### Useful Commands

```bash
# View logs
docker compose logs -f

# Restart after config change
docker compose restart

# Full rebuild (e.g., after code update)
docker compose down
docker compose build --no-cache
docker compose up -d

# Or use the included Windows script:
.\start.bat
```

---

## Option 2: Bare Node.js

For environments where Docker is not available.

```bash
# 1. Clone and install (replace with your actual repository URL)
git clone https://github.com/YOUR-USERNAME/ies-compliance-tool.git
cd ies-compliance-tool
npm ci --omit=dev

# 2. Configure environment
cp .env.example .env
# Edit .env

# 3. Start the server
NODE_ENV=production node server.js
```

### Running as a System Service (Linux)

Create a systemd service file at `/etc/systemd/system/ies-tool.service`:

```ini
[Unit]
Description=IES Compliance Tool
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/ies-compliance-tool
EnvironmentFile=/opt/ies-compliance-tool/.env
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable ies-tool
sudo systemctl start ies-tool
```

### Running on Windows

Use the included `start.bat` for Docker, or for bare Node.js, create a scheduled task or use a process manager like [PM2](https://pm2.keymetrics.io/):

```bash
npm install -g pm2
pm2 start server.js --name ies-tool --env production
pm2 save
pm2 startup
```

---

## Environment Configuration

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `PORT` | `8090` | No | HTTP listen port |
| `NODE_ENV` | `development` | **Yes** (set to `production`) | Disables dev routes and verbose logging |
| `APP_AUTH_USERNAME` | — | **Yes** | Username for the app access gate |
| `APP_AUTH_PASSWORD` | — | **Yes** | Password for the app access gate. Generate with: `openssl rand -base64 32` |
| `API_KEY` | — | No | Optional secret key for non-browser API clients |
| `CORS_ORIGINS` | — | No | Comma-separated allowed browser origins (e.g. `https://example.com,https://app.example.com`). If unset, CORS allows all origins. |

### Generating a Strong Password or API Key

```bash
# Linux/macOS
openssl rand -base64 32

# PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }) -as [byte[]])

# Or use any password generator — aim for 32+ random characters
```

---

## Reverse Proxy Setup

The app serves HTTP on the configured port. For HTTPS and public domain access, place a reverse proxy in front.

### Cloudflare Tunnel

Cloudflare Tunnel provides HTTPS without opening inbound ports on your firewall.

1. Install `cloudflared` on your server.
2. Create a tunnel: `cloudflared tunnel create ies-tool`
3. Configure the tunnel to route your domain to `http://localhost:8090`.
4. Set the `CLOUDFLARE_TUNNEL_TOKEN` in your `.env` (optional — for managing via the dashboard).

See [Cloudflare Tunnel docs](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) for full setup.

### nginx

Example nginx site configuration:

```nginx
server {
    listen 443 ssl http2;
    server_name ies-tool.yourdomain.com;

    ssl_certificate     /etc/letsencrypt/live/ies-tool.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/ies-tool.yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8090;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # For file uploads
        client_max_body_size 10m;
    }
}
```

If using nginx, you should also set `trust proxy` in Express. The current configuration does not set this — if you need accurate client IPs in rate limiting and logs behind a proxy, add the following to the top of `server.js`:

```javascript
app.set('trust proxy', 1);
```

---

## Persistent Storage

### Docker Volume

The Compose file creates a named volume `stored_files` for the `stored_files/` directory. This persists across container rebuilds and restarts.

```bash
# Inspect the volume
docker volume inspect ies-compliance-tool_stored_files

# List files in the volume
docker compose exec ies-tool ls /app/stored_files
```

### Bare Metal

The `stored_files/` directory is created automatically in the project root. Ensure the Node.js process user has read/write access.

---

## Updating

### Docker

```bash
cd ies-compliance-tool
git pull origin main
docker compose down
docker compose build --no-cache
docker compose up -d
```

Or use `start.bat` on Windows.

### Bare Metal

```bash
cd /opt/ies-compliance-tool
git pull origin main
npm ci --omit=dev
sudo systemctl restart ies-tool
```

---

## Monitoring & Health Checks

### Built-in Health Check

The Docker container includes a health check that probes `http://localhost:8090/` every 30 seconds:

```bash
# Check container health status
docker inspect --format='{{.State.Health.Status}}' ies-tool
```

### Log Output

- **Production** — Combined Apache-style access logs via `morgan('combined')`
- **Development** — Coloured, concise logs via `morgan('dev')`

```bash
# Docker logs
docker compose logs -f

# systemd logs
journalctl -u ies-tool -f
```

### External Monitoring

Point an uptime monitor (e.g., UptimeRobot, Healthchecks.io) at:

```
GET http://your-domain:8090/healthz
```

A 200 response indicates the app is running.

---

## Security Hardening

The app includes several security measures out of the box:

| Measure | Details |
|---------|---------|
| **helmet** | Sets security HTTP headers (X-Content-Type-Options, X-Frame-Options, etc.) |
| **cors** | CORS enabled — restrict allowed origins via `CORS_ORIGINS` env var |
| **Rate limiting** | API routes limited to 200 req/15 min per IP |
| **Username/password auth** | App and API routes require the signed-cookie login in production |
| **Workspace-scoped files** | Browser-saved Markdown files are scoped to a signed workspace cookie |
| **Optional API key auth** | Non-browser API clients may use `x-api-key` when `API_KEY` is configured |
| **Filename sanitisation** | Path traversal prevention on all file operations |
| **Non-root Docker user** | Container runs as `nodejs:1001` |
| **JSON body limit** | 5 MB max payload |

### Additional Recommendations

- [ ] Run behind HTTPS (reverse proxy or tunnel)
- [ ] Use a strong, unique `APP_AUTH_PASSWORD` (32+ random characters)
- [ ] Set `NODE_ENV=production`
- [ ] If not using CORS, set `CORS_ORIGINS` to your domain(s) only
- [ ] Regularly update dependencies: `npm audit` and `npm update`
- [ ] Back up the `stored_files/` directory or Docker volume

---

## Backup & Restore

### Docker Volume Backup

```bash
# Backup
docker run --rm -v ies-compliance-tool_stored_files:/data -v $(pwd):/backup \
  alpine tar czf /backup/stored-files-backup.tar.gz -C /data .

# Restore
docker run --rm -v ies-compliance-tool_stored_files:/data -v $(pwd):/backup \
  alpine sh -c "cd /data && tar xzf /backup/stored-files-backup.tar.gz"
```

### Bare Metal Backup

```bash
tar czf stored-files-backup.tar.gz stored_files/
```

---

*For API details, see [API Reference](api-reference.md). For the user guide, see [Getting Started](../guides/getting-started.md).*
