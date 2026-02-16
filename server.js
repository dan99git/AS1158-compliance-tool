const express = require('express');
const path = require('path');
const fs = require('fs');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');

const app = express();

const PORT = process.env.PORT || 8090;
const NODE_ENV = process.env.NODE_ENV || 'development';
const API_KEY = (process.env.API_KEY || '').trim();
const CORS_ORIGINS = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
const hasApiKey = API_KEY.length > 0;
const isDefaultApiKey = API_KEY === 'change-me-to-a-strong-secret';

if (NODE_ENV === 'production' && (!hasApiKey || isDefaultApiKey)) {
  console.error('FATAL: API_KEY must be set to a strong non-default value in production.');
  process.exit(1);
}

const storedFilesDir = path.join(__dirname, 'stored_files');
if (!fs.existsSync(storedFilesDir)) {
  fs.mkdirSync(storedFilesDir, { recursive: true });
}
const templatesPublicDir = path.join(__dirname, 'templates', 'public');
const templatesSamplesDir = path.join(__dirname, 'templates', 'sample-ies-files');
const polarViewerDir = path.join(__dirname, 'public', 'polar-viewer');

function sanitizeFilename(name) {
  const raw = typeof name === 'string' ? name : '';
  let base = path.basename(raw);
  base = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!base.toLowerCase().endsWith('.md')) {
    base += '.md';
  }
  return base;
}

// ─── Security Middleware ─────────────────────────────────────────────────────

// Security headers
app.use(helmet({
  contentSecurityPolicy: false, // Disabled to allow inline scripts in frontend
}));

// CORS
app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (NODE_ENV !== 'production' && CORS_ORIGINS.length === 0) return callback(null, true);
    if (CORS_ORIGINS.includes(origin)) return callback(null, true);
    return callback(new Error('CORS: origin not allowed'));
  },
}));

// Request logging
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,                  // limit each IP to 200 requests per window
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// JSON body parser (reduced from 50mb to 5mb)
app.use(express.json({ limit: '5mb' }));

// ─── API Key Auth Middleware ─────────────────────────────────────────────────

function requireApiKey(req, res, next) {
  if (!hasApiKey) {
    return res.status(503).json({ error: 'Server misconfiguration: API authentication is not configured.' });
  }
  const provided = req.headers['x-api-key'];
  if (provided !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized: invalid or missing x-api-key header.' });
  }
  next();
}

// ─── Static Files ────────────────────────────────────────────────────────────

if (NODE_ENV === 'production') {
  app.use((req, res, next) => {
    const blockedPaths = new Set(['/dev', '/dev.html', '/dev-access', '/dev-access.html']);
    if (blockedPaths.has(req.path) || req.path === '/js/dev.js' || req.path.startsWith('/js/dev/')) {
      return res.status(404).json({ error: 'Not found.' });
    }
    return next();
  });
}

app.use(express.static(path.join(__dirname, 'public')));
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
  fs.readdir(storedFilesDir, (err, files) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error reading stored files directory.' });
    }
    // Filter to only .md files
    const mdFiles = files.filter(file => file.endsWith('.md'));
    res.json(mdFiles);
  });
});

// Read a stored file
app.get('/api/file/:filename', (req, res) => {
  const filename = sanitizeFilename(req.params.filename);
  const filePath = path.join(storedFilesDir, filename);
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
app.post('/api/file', requireApiKey, (req, res) => {
  const body = req.body || {};
  let { filename, content = '' } = body;
  if (!filename) {
    return res.status(400).json({ error: 'Filename is required.' });
  }
  filename = sanitizeFilename(filename);
  const filePath = path.join(storedFilesDir, filename);
  fs.writeFile(filePath, content, 'utf8', (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error saving the file.' });
    }
    res.json({ message: 'File saved successfully.' });
  });
});

// Delete a file (protected)
app.delete('/api/file/:filename', requireApiKey, (req, res) => {
  const filename = sanitizeFilename(req.params.filename);
  const filePath = path.join(storedFilesDir, filename);
  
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

// ─── Dev Pages (non-production only) ─────────────────────────────────────────

if (NODE_ENV !== 'production') {
  app.get('/dev', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dev.html'));
  });

  app.get('/dev-access', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dev-access.html'));
  });
}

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
  if (NODE_ENV !== 'production') {
    console.log(`Dev lab:  http://localhost:${PORT}/dev`);
  }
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

