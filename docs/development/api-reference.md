# API Reference

Complete reference for the IES Compliance Tool REST API.

---

## Base URL

```
http://localhost:8090
```

Replace with your deployed hostname in production.

---

## Authentication

Write and delete endpoints are protected by API key authentication. Include the key in the `x-api-key` HTTP header:

```
x-api-key: your-secret-api-key
```

The API key is configured via the `API_KEY` environment variable. If `API_KEY` is not set, write/delete endpoints return **HTTP 503** (`"Server misconfiguration: API authentication is not configured."`) — they are disabled, not unprotected. In `production` mode, the server refuses to start without a valid `API_KEY`.

---

## Rate Limiting

All endpoints are rate-limited to **200 requests per 15-minute window** per IP address. Standard IETF rate limit headers are included in responses:

| Header | Description |
|--------|-------------|
| `RateLimit` | Combined rate-limit info (IETF draft-6 format) |
| `RateLimit-Policy` | Rate-limit policy for the endpoint |

---

## Endpoints

### List Sample IES Files

Returns the list of bundled sample IES photometric files available for loading.

```
GET /api/sample-files
```

**Response:**

```json
[
  {
    "name": "FL50W.ies",
    "path": "/sample-ies-files/FL50W.ies"
  },
  {
    "name": "example-luminaire.ies",
    "path": "/sample-ies-files/example-luminaire.ies"
  }
]
```

Returns an empty array `[]` if no sample files are available.

---

### List Stored Files

Returns the list of all Markdown files stored on the server.

```
GET /api/files
```

**Response:**

```json
["FL50w.ies.md", "IES-ERS-F75W-50x120.ies.md"]
```

Returns an array of filenames (strings). Only `.md` files are included.

**Error response (500):**

```json
{ "error": "Error reading stored files directory." }
```

---

### Read a Stored File

Reads the contents of a single stored Markdown file.

```
GET /api/file/:filename
```

**Path parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `filename` | string | The filename to read (`.md` extension added if missing) |

**Response (200):**

```json
{ "content": "# File contents here\n\nMarkdown content..." }
```

**Error response (404):**

```json
{ "error": "File not found." }
```

**Error response (500):**

```json
{ "error": "Error reading the file." }
```

**Notes:**
- Filenames are sanitised — only alphanumeric characters, dots, hyphens, and underscores are allowed.
- Path traversal is prevented by extracting only the base filename.

---

### Save/Update a File

Creates a new file or overwrites an existing one. **Requires API key.**

```
POST /api/file
```

**Headers:**

```
Content-Type: application/json
x-api-key: your-secret-api-key
```

**Request body:**

```json
{
  "filename": "my-report.md",
  "content": "# Report\n\nCompliance results for Project X..."
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `filename` | string | Yes | Target filename (`.md` added if missing) |
| `content` | string | No | File content (defaults to empty string) |

**Response (200):**

```json
{ "message": "File saved successfully." }
```

**Error response (400):**

```json
{ "error": "Filename is required." }
```

**Error response (401):**

```json
{ "error": "Unauthorized: invalid or missing x-api-key header." }
```

**Error response (500):**

```json
{ "error": "Error saving the file." }
```

---

### Delete a File

Deletes a stored file. **Requires API key.**

```
DELETE /api/file/:filename
```

**Headers:**

```
x-api-key: your-secret-api-key
```

**Path parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `filename` | string | The filename to delete |

**Response (200):**

```json
{ "message": "File deleted successfully." }
```

**Error response (401):**

```json
{ "error": "Unauthorized: invalid or missing x-api-key header." }
```

**Error response (404):**

```json
{ "error": "File not found." }
```

**Error response (500):**

```json
{ "error": "Error deleting the file." }
```

---

## Static File Serving

| Path | Serves | Description |
|------|--------|-------------|
| `/` | `public/` | Main application frontend |
| `/polar-viewer/` | `public/polar-viewer/` | Embedded polar diagram viewer |
| `/viewer/` | `templates/public/` | Template viewer (if templates exist) |
| `/sample-ies-files/` | `templates/sample-ies-files/` | Sample IES file downloads |
| `/dev` | `public/dev.html` | Dev Lab (development mode only) |
| `/dev-access` | `public/dev-access.html` | Dev access page (development mode only) |

> `/dev` and `/dev-access` routes are only available when `NODE_ENV` is not set to `production`.

---

## Error Handling

All error responses follow a consistent format:

```json
{ "error": "Human-readable error description." }
```

| Status Code | Meaning |
|-------------|---------|
| 400 | Bad request (missing required fields) |
| 401 | Unauthorized (missing or invalid API key) |
| 404 | Resource not found |
| 429 | Rate limit exceeded |
| 500 | Internal server error |

---

## Examples

### Using cURL

```bash
# List stored files
curl http://localhost:8090/api/files

# Read a file
curl http://localhost:8090/api/file/FL50w.ies.md

# Save a file
curl -X POST http://localhost:8090/api/file \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-secret" \
  -d '{"filename": "report.md", "content": "# My Report"}'

# Delete a file
curl -X DELETE http://localhost:8090/api/file/report.md \
  -H "x-api-key: your-secret"
```

### Using JavaScript (Fetch)

```javascript
// List files
const files = await fetch('/api/files').then(r => r.json());

// Read a file
const { content } = await fetch('/api/file/FL50w.ies.md').then(r => r.json());

// Save a file
await fetch('/api/file', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': 'your-secret'
  },
  body: JSON.stringify({ filename: 'report.md', content: '# Report' })
});

// Delete a file
await fetch('/api/file/report.md', {
  method: 'DELETE',
  headers: { 'x-api-key': 'your-secret' }
});
```

---

## Body Size Limit

The JSON body parser accepts a maximum payload of **5 MB**. Requests exceeding this limit receive a 413 status code.
