const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;

  const content = fs.readFileSync(filePath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex <= 0) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) continue;

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const app = express();
app.set('trust proxy', 1);

const PORT = process.env.PORT || 8090;
const NODE_ENV = process.env.NODE_ENV || 'development';
const APP_AUTH_USERNAME = (process.env.APP_AUTH_USERNAME || '').trim();
const APP_AUTH_PASSWORD = (process.env.APP_AUTH_PASSWORD || '').trim();
const RAW_API_KEY = (process.env.API_KEY || '').trim();
const CORS_ORIGINS = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
const hasAppAuth = APP_AUTH_USERNAME.length > 0 && APP_AUTH_PASSWORD.length > 0;
const isDefaultAppPassword = APP_AUTH_PASSWORD === 'change-me-to-a-strong-password';
const isWeakAppPassword = APP_AUTH_PASSWORD.length > 0 && APP_AUTH_PASSWORD.length < 10;
const isDefaultApiKey = RAW_API_KEY === 'change-me-to-a-strong-secret';
const API_KEY = (!isDefaultApiKey && RAW_API_KEY.length >= 32) ? RAW_API_KEY : '';
const hasApiKey = API_KEY.length > 0;
const AUTH_COOKIE_NAME = 'ies_tool_session';
const AUTH_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const WORKSPACE_COOKIE_NAME = 'ies_tool_workspace';
const WORKSPACE_COOKIE_TTL_MS = 180 * 24 * 60 * 60 * 1000;
const AUTH_SESSION_SECRET = crypto
  .createHash('sha256')
  .update([APP_AUTH_USERNAME, APP_AUTH_PASSWORD, API_KEY].join('\0'))
  .digest();

if (NODE_ENV === 'production' && (!hasAppAuth || isDefaultAppPassword || isWeakAppPassword)) {
  console.error('FATAL: APP_AUTH_USERNAME and a non-default APP_AUTH_PASSWORD of at least 10 characters must be set in production.');
  process.exit(1);
}

if (NODE_ENV === 'production' && RAW_API_KEY.length > 0 && !hasApiKey) {
  console.warn('WARNING: API_KEY is default or too short and will be ignored.');
}

const storedFilesDir = path.join(__dirname, 'stored_files');
if (!fs.existsSync(storedFilesDir)) {
  fs.mkdirSync(storedFilesDir, { recursive: true });
}
const sessionFilesDir = path.join(storedFilesDir, 'sessions');
const apiFilesDir = path.join(storedFilesDir, 'api');
const publicDir = path.join(__dirname, 'public');
const templatesPublicDir = path.join(__dirname, 'templates', 'public');
const templatesSamplesDir = path.join(__dirname, 'templates', 'sample-ies-files');
const polarViewerDir = path.join(publicDir, 'polar-viewer');

function sanitizeFilename(name) {
  const raw = typeof name === 'string' ? name : '';
  let base = path.basename(raw);
  base = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!base.toLowerCase().endsWith('.md')) {
    base += '.md';
  }
  return base;
}

function scopedStoredFilesDir(req) {
  if (req.workspaceId) {
    return path.join(sessionFilesDir, req.workspaceId);
  }
  if (req.authenticatedByApiKey) {
    return apiFilesDir;
  }
  return storedFilesDir;
}

function ensureScopedStoredFilesDir(req) {
  const dir = scopedStoredFilesDir(req);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function scopedStoredFilePath(req, filename) {
  return path.join(ensureScopedStoredFilesDir(req), filename);
}

// ─── Security Middleware ─────────────────────────────────────────────────────

// Security headers
app.use(helmet({
  contentSecurityPolicy: false, // Disabled to allow inline scripts in frontend
}));

// CORS
function isSameHostOrigin(origin, req) {
  try {
    const originHost = new URL(origin).host;
    const forwardedHost = (req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    const requestHost = forwardedHost || req.headers.host || '';
    return originHost === requestHost;
  } catch (_error) {
    return false;
  }
}

app.use((req, res, next) => cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (isSameHostOrigin(origin, req)) return callback(null, true);
    if (NODE_ENV !== 'production' && CORS_ORIGINS.length === 0) return callback(null, true);
    if (CORS_ORIGINS.includes(origin)) return callback(null, true);
    return callback(new Error('CORS: origin not allowed'));
  },
})(req, res, next));

// Request logging
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,                  // limit each IP to 200 requests per window
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

// JSON body parser (reduced from 50mb to 5mb)
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));

app.get('/healthz', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

// ─── App Auth Middleware ─────────────────────────────────────────────────────

function safeEqual(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length) return false;
  return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(';')) {
    const separatorIndex = part.indexOf('=');
    if (separatorIndex < 0) continue;
    const key = part.slice(0, separatorIndex).trim();
    const value = part.slice(separatorIndex + 1).trim();
    if (!key) continue;

    try {
      cookies[key] = decodeURIComponent(value);
    } catch (_error) {
      cookies[key] = value;
    }
  }

  return cookies;
}

function serializeCookie(name, value, options = {}) {
  const segments = [`${name}=${encodeURIComponent(value)}`];

  if (options.maxAge !== undefined) {
    segments.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge))}`);
  }
  if (options.expires) {
    segments.push(`Expires=${options.expires.toUTCString()}`);
  }
  if (options.path) {
    segments.push(`Path=${options.path}`);
  }
  if (options.httpOnly) {
    segments.push('HttpOnly');
  }
  if (options.secure) {
    segments.push('Secure');
  }
  if (options.sameSite) {
    segments.push(`SameSite=${options.sameSite}`);
  }

  return segments.join('; ');
}

function appendSetCookie(res, cookie) {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', cookie);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookie]);
  } else {
    res.setHeader('Set-Cookie', [existing, cookie]);
  }
}

function isSecureRequest(req) {
  const forwardedProto = (req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return req.secure || forwardedProto === 'https';
}

function signSessionPayload(payload) {
  return crypto
    .createHmac('sha256', AUTH_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
}

function createSessionToken() {
  const payload = Buffer.from(JSON.stringify({
    u: APP_AUTH_USERNAME,
    exp: Date.now() + AUTH_SESSION_TTL_MS,
    n: crypto.randomBytes(16).toString('hex'),
  })).toString('base64url');
  return `${payload}.${signSessionPayload(payload)}`;
}

function readSession(req) {
  const token = parseCookies(req.headers.cookie || '')[AUTH_COOKIE_NAME];
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  if (!safeEqual(signature, signSessionPayload(payload))) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (
      session &&
      safeEqual(session.u || '', APP_AUTH_USERNAME) &&
      Number.isFinite(session.exp) &&
      session.exp > Date.now()
    ) {
      return session;
    }
  } catch (_error) {
    return null;
  }

  return null;
}

function sessionMatches(req) {
  return readSession(req) !== null;
}

function signWorkspaceId(workspaceId) {
  return crypto
    .createHmac('sha256', AUTH_SESSION_SECRET)
    .update(workspaceId)
    .digest('base64url');
}

function createWorkspaceId() {
  return crypto.randomBytes(18).toString('base64url');
}

function createWorkspaceToken(workspaceId) {
  return `${workspaceId}.${signWorkspaceId(workspaceId)}`;
}

function readWorkspaceId(req) {
  const token = parseCookies(req.headers.cookie || '')[WORKSPACE_COOKIE_NAME];
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [workspaceId, signature] = parts;
  if (!/^[a-zA-Z0-9_-]{20,80}$/.test(workspaceId)) return null;
  if (!safeEqual(signature, signWorkspaceId(workspaceId))) return null;
  return workspaceId;
}

function setAuthCookie(req, res) {
  appendSetCookie(res, serializeCookie(AUTH_COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    maxAge: AUTH_SESSION_TTL_MS / 1000,
    path: '/',
    sameSite: 'Lax',
    secure: isSecureRequest(req),
  }));
}

function clearAuthCookie(req, res) {
  appendSetCookie(res, serializeCookie(AUTH_COOKIE_NAME, '', {
    expires: new Date(0),
    httpOnly: true,
    maxAge: 0,
    path: '/',
    sameSite: 'Lax',
    secure: isSecureRequest(req),
  }));
}

function setWorkspaceCookie(req, res, workspaceId) {
  appendSetCookie(res, serializeCookie(WORKSPACE_COOKIE_NAME, createWorkspaceToken(workspaceId), {
    httpOnly: true,
    maxAge: WORKSPACE_COOKIE_TTL_MS / 1000,
    path: '/',
    sameSite: 'Lax',
    secure: isSecureRequest(req),
  }));
}

function ensureWorkspace(req, res) {
  const workspaceId = readWorkspaceId(req) || createWorkspaceId();
  req.workspaceId = workspaceId;

  if (!readWorkspaceId(req)) {
    setWorkspaceCookie(req, res, workspaceId);
  }

  return workspaceId;
}

function sanitizeRedirectPath(value) {
  if (typeof value !== 'string' || !value) return '/';
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  return value;
}

function loginRedirectUrl(req) {
  const nextPath = encodeURIComponent(sanitizeRedirectPath(req.originalUrl || '/'));
  return `/login?next=${nextPath}`;
}

function apiKeyMatches(req) {
  const provided = req.headers['x-api-key'];
  if (Array.isArray(provided) || !hasApiKey) return false;
  return safeEqual(provided || '', API_KEY);
}

function basicCredentials(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) return null;

  try {
    const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
    const separatorIndex = decoded.indexOf(':');
    if (separatorIndex < 0) return null;
    return {
      username: decoded.slice(0, separatorIndex),
      password: decoded.slice(separatorIndex + 1),
    };
  } catch (_error) {
    return null;
  }
}

function validAppCredentials(credentials) {
  return Boolean(
    credentials &&
    safeEqual(credentials.username, APP_AUTH_USERNAME) &&
    safeEqual(credentials.password, APP_AUTH_PASSWORD)
  );
}

function serveLoginPage(req, res) {
  if (!hasAppAuth || sessionMatches(req)) {
    if (hasAppAuth) {
      ensureWorkspace(req, res);
    }
    return res.redirect(sanitizeRedirectPath(req.query.next));
  }

  res.set('Cache-Control', 'no-store');
  return res.sendFile(path.join(publicDir, 'login.html'));
}

app.get('/login', serveLoginPage);
app.get('/login.html', serveLoginPage);
app.get('/css/login.css', (_req, res) => res.sendFile(path.join(publicDir, 'css', 'login.css')));
app.get('/js/login.js', (_req, res) => res.sendFile(path.join(publicDir, 'js', 'login.js')));
app.get('/images/logo-light.png', (_req, res) => res.sendFile(path.join(publicDir, 'images', 'logo-light.png')));
app.get('/images/logo-dark.png', (_req, res) => res.sendFile(path.join(publicDir, 'images', 'logo-dark.png')));

app.post('/login', loginLimiter, (req, res) => {
  if (!hasAppAuth) {
    return res.redirect(sanitizeRedirectPath(req.body.next));
  }

  const credentials = {
    username: typeof req.body.username === 'string' ? req.body.username.trim() : '',
    password: typeof req.body.password === 'string' ? req.body.password : '',
  };
  const nextPath = sanitizeRedirectPath(req.body.next);

  if (!validAppCredentials(credentials)) {
    clearAuthCookie(req, res);
    return res.redirect(`/login?error=1&next=${encodeURIComponent(nextPath)}`);
  }

  setAuthCookie(req, res);
  ensureWorkspace(req, res);
  return res.redirect(nextPath);
});

function logout(req, res) {
  clearAuthCookie(req, res);
  return res.redirect('/login?logged_out=1');
}

app.get('/logout', logout);
app.post('/logout', logout);

function requireAppAuth(req, res, next) {
  if (!hasAppAuth) return next();

  if (apiKeyMatches(req)) {
    req.authenticatedByApiKey = true;
    req.workspaceId = readWorkspaceId(req);
    return next();
  }

  if (sessionMatches(req)) {
    req.authenticatedByAppPassword = true;
    ensureWorkspace(req, res);
    return next();
  }

  const credentials = basicCredentials(req);
  if (validAppCredentials(credentials)) {
    req.authenticatedByAppPassword = true;
    setAuthCookie(req, res);
    ensureWorkspace(req, res);
    return next();
  }

  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.method === 'GET') {
    return res.redirect(loginRedirectUrl(req));
  }
  return res.status(401).send('Authentication required.');
}

app.use(requireAppAuth);

// ─── Write Auth Middleware ───────────────────────────────────────────────────

function requireWriteAccess(req, res, next) {
  if (req.authenticatedByAppPassword || req.authenticatedByApiKey) {
    return next();
  }

  if (!hasApiKey) {
    return res.status(503).json({ error: 'Server misconfiguration: API authentication is not configured.' });
  }
  if (!apiKeyMatches(req)) {
    return res.status(401).json({ error: 'Unauthorized: invalid or missing x-api-key header.' });
  }
  next();
}

// ─── Static Files ────────────────────────────────────────────────────────────

app.use(express.static(publicDir));
app.use('/polar-viewer', express.static(polarViewerDir));
app.use('/viewer', express.static(templatesPublicDir));
app.use('/sample-ies-files', express.static(templatesSamplesDir));

// ─── API Routes ──────────────────────────────────────────────────────────────

// List available sample IES files
app.get('/api/sample-files', (req, res) => {
  try {
    const files = fs.readdirSync(templatesSamplesDir)
      .filter(file => file.toLowerCase().endsWith('.ies'))
      .map(file => ({ name: file, path: `/sample-ies-files/${file}` }));
    res.json(files);
  } catch (error) {
    console.error('Error reading sample files:', error);
    res.json([]);
  }
});

// List stored markdown files
app.get('/api/files', (req, res) => {
  const dir = ensureScopedStoredFilesDir(req);
  fs.readdir(dir, { withFileTypes: true }, (err, files) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error reading stored files directory.' });
    }
    // Filter to only .md files
    const mdFiles = files
      .filter(file => file.isFile() && file.name.endsWith('.md'))
      .map(file => file.name);
    res.json(mdFiles);
  });
});

// Read a stored file
app.get('/api/file/:filename', (req, res) => {
  const filename = sanitizeFilename(req.params.filename);
  const filePath = scopedStoredFilePath(req, filename);
  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      if (err.code === 'ENOENT') {
        return res.status(404).json({ error: 'File not found.' });
      }
      return res.status(500).json({ error: 'Error reading the file.' });
    }
    res.json({ content: data });
  });
});

// Save/update a file (protected)
app.post('/api/file', requireWriteAccess, (req, res) => {
  const body = req.body || {};
  let { filename, content = '' } = body;
  if (!filename) {
    return res.status(400).json({ error: 'Filename is required.' });
  }
  filename = sanitizeFilename(filename);
  const filePath = scopedStoredFilePath(req, filename);
  fs.writeFile(filePath, content, 'utf8', (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error saving the file.' });
    }
    res.json({ message: 'File saved successfully.' });
  });
});

// Delete a file (protected)
app.delete('/api/file/:filename', requireWriteAccess, (req, res) => {
  const filename = sanitizeFilename(req.params.filename);
  const filePath = scopedStoredFilePath(req, filename);
  
  fs.unlink(filePath, (err) => {
    if (err) {
      console.error(err);
      if (err.code === 'ENOENT') {
        return res.status(404).json({ error: 'File not found.' });
      }
      return res.status(500).json({ error: 'Error deleting the file.' });
    }
    res.json({ message: 'File deleted successfully.' });
  });
});

// ─── Dev Pages ───────────────────────────────────────────────────────────────

app.get('/dev', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dev.html'));
});

app.get('/dev-access', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dev-access.html'));
});

// ─── 404 & Error Handling ────────────────────────────────────────────────────

app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

// ─── Start Server ────────────────────────────────────────────────────────────

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} [${NODE_ENV}]`);
  console.log(`Main app: http://localhost:${PORT}/`);
  console.log(`Dev lab:  http://localhost:${PORT}/dev`);
});

// ─── Graceful Shutdown ───────────────────────────────────────────────────────

function shutdown(signal) {
  console.log(`\n${signal} received — shutting down gracefully...`);
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
  // Force exit after 10s
  setTimeout(() => process.exit(1), 10000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

