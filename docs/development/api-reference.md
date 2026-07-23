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

In production, every app and API route except `/healthz` is protected by the app login using:

```
APP_AUTH_USERNAME
APP_AUTH_PASSWORD
```

Browser users sign in at `/login`; the server then sets a signed, HTTP-only session cookie and a signed workspace cookie. Non-browser clients may still send HTTP Basic credentials directly, or include an `x-api-key` header if the optional `API_KEY` environment variable is configured.

Stored files are scoped by the workspace cookie. Two browsers using the same username and password get separate stored-file lists unless they share the same workspace cookie. API-key requests without a workspace cookie use the non-browser API storage bucket.

In `production` mode, the server refuses to start unless `APP_AUTH_USERNAME` and a non-default `APP_AUTH_PASSWORD` of at least 10 characters are set.

---

## Rate Limiting

API endpoints are rate-limited to **200 requests per 15-minute window** per IP address. Standard IETF rate limit headers are included in responses:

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

Returns the list of Markdown files stored in the current workspace.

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

Reads the contents of a single Markdown file from the current workspace.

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

Creates a new file or overwrites an existing one in the current workspace. **Requires app authentication.**

```
POST /api/file
```

**Headers:**

```
Content-Type: application/json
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
{ "error": "Authentication required." }
```

**Error response (500):**

```json
{ "error": "Error saving the file." }
```

---

### Delete a File

Deletes a stored file from the current workspace. **Requires app authentication.**

```
DELETE /api/file/:filename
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
{ "error": "Authentication required." }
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
| `/login` | `public/login.html` | App login page |
| `/polar-viewer/` | `public/polar-viewer/` | Embedded polar diagram viewer |
| `/viewer/` | `templates/public/` | Template viewer (if templates exist) |
| `/sample-ies-files/` | `templates/sample-ies-files/` | Sample IES file downloads |
| `/dev` | `public/dev.html` | Dev Lab |
| `/dev-access` | `public/dev-access.html` | Dev access page |

> Static app routes require a valid login session in production, except the login page and its own assets.

---

## Error Handling

Most JSON API errors follow this format:

```json
{ "error": "Human-readable error description." }
```

| Status Code | Meaning |
|-------------|---------|
| 400 | Bad request (missing required fields) |
| 401 | Unauthorized (missing or invalid login session, Basic credentials, or API key) |
| 404 | Resource not found |
| 429 | Rate limit exceeded |
| 500 | Internal server error |

---

## Examples

### Using cURL

```bash
# List stored files
curl -u daniel:your-password http://localhost:8090/api/files

# Read a file
curl -u daniel:your-password http://localhost:8090/api/file/FL50w.ies.md

# Save a file
curl -u daniel:your-password -X POST http://localhost:8090/api/file \
  -H "Content-Type: application/json" \
  -d '{"filename": "report.md", "content": "# My Report"}'

# Delete a file
curl -u daniel:your-password -X DELETE http://localhost:8090/api/file/report.md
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
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ filename: 'report.md', content: '# Report' })
});

// Delete a file
await fetch('/api/file/report.md', {
  method: 'DELETE'
});
```

---

## Body Size Limit

The JSON body parser accepts a maximum payload of **5 MB**. Requests exceeding this limit receive a 413 status code.
