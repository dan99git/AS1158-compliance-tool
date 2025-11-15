const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();

const PORT = process.env.PORT || 8090;
const storedFilesDir = path.join(__dirname, 'stored_files');
const templatesPublicDir = path.join(__dirname, 'templates', 'public');
const templatesSamplesDir = path.join(__dirname, 'templates', 'sample-ies-files');
const polarViewerDir = path.join(__dirname, 'public', 'polar-viewer');
// const pluginsDir = path.join(__dirname, 'plugins');
// const candelaCsvPath = path.join(pluginsDir, 'polar-chart', 'sample-ies-files', 'candella-array.csv');
// const defaultCsvPath = path.join(pluginsDir, 'polar-chart', 'sample-ies-files', 'default.csv');

// Deprecated polar chart CSV initialization retained for reference.
// function initializeCandelaCsv() {
//   if (fs.existsSync(defaultCsvPath)) {
//    fs.copyFileSync(defaultCsvPath, candelaCsvPath);
//    console.log('Initialized candella-array.csv from default.csv');
//   } else {
//    console.warn('default.csv not found, candella-array.csv not initialized');
//   }
// }
// Middleware to parse JSON bodies
app.use(express.json({ limit: '50mb' })); // Increased limit to 50mb

// Serve static files from public folder
app.use(express.static(path.join(__dirname, 'public')));
app.use('/polar-viewer', express.static(polarViewerDir));

// Serve the template viewer (replicated as-is) under /viewer
app.use('/viewer', express.static(templatesPublicDir));
// Serve sample IES files for the viewer
app.use('/sample-ies-files', express.static(templatesSamplesDir));
// app.use('/plugins', express.static(pluginsDir)); // Deprecated polar chart plugin assets

// API endpoint to list available sample IES files (for the viewer)
app.get('/api/sample-files', (req, res) => {
  try {
    const fs = require('fs');
    const files = fs.readdirSync(templatesSamplesDir)
      .filter(file => file.toLowerCase().endsWith('.ies'))
      .map(file => ({ name: file, path: `/sample-ies-files/${file}` }));
    res.json(files);
  } catch (error) {
    console.error('Error reading sample files:', error);
    res.json([]);
  }
});

// API endpoint to get list of stored markdown files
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

// API endpoint to get the content of a given file
app.get('/api/file/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(storedFilesDir, filename);
  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error reading the file.' });
    }
    res.json({ content: data });
  });
});

// API endpoint to save/update a file
app.post('/api/file', (req, res) => {
  let { filename, content } = req.body;
  if (!filename || !content) {
    return res.status(400).json({ error: 'Filename and content are required.' });
  }
  // Ensure the file has .md extension
  if (!filename.endsWith('.md')) {
    filename += '.md';
  }
  const filePath = path.join(storedFilesDir, filename);
  fs.writeFile(filePath, content, 'utf8', (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error saving the file.' });
    }
    res.json({ message: 'File saved successfully.' });
  });
});

// API endpoint to delete a file
app.delete('/api/file/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(storedFilesDir, filename);
  
  fs.unlink(filePath, (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error deleting the file.' });
    }
    res.json({ message: 'File deleted successfully.' });
  });
});

/*
// Deprecated candela CSV export kept for archival purposes.
function formatAngle(angle) {
  const num = Number(angle);
  if (!Number.isFinite(num)) {
    return '';
  }
  return num % 1 === 0 ? num.toString() : num.toFixed(2).replace(/\.0+$/, '');
}

app.post('/api/candela-csv', (req, res) => {
  const { horizontalAngles, verticalAngles, rows } = req.body || {};

  if (!Array.isArray(horizontalAngles) || !Array.isArray(verticalAngles) || !Array.isArray(rows)) {
    return res.status(400).json({ error: 'Invalid payload: expected angle arrays and rows.' });
  }

  if (rows.length !== verticalAngles.length) {
    return res.status(400).json({ error: 'Row count must match vertical angles length.' });
  }

  const expectedColumns = horizontalAngles.length;

  const header = ['ÃŽÂ³', ...horizontalAngles.map((angle) => `C${formatAngle(angle)}`)];

  const csvLines = [header.join(',')];

  for (let v = 0; v < verticalAngles.length; v += 1) {
    const row = Array.isArray(rows[v]) ? rows[v] : [];
    if (row.length !== expectedColumns) {
      return res.status(400).json({ error: `Row ${v} length mismatch.` });
    }

    const formattedRow = row.map((value) => {
      if (value === null || value === undefined) {
        return '';
      }

      const num = Number(value);
      return Number.isFinite(num) ? Math.round(num) : '';
    });

    const verticalLabel = `${formatAngle(verticalAngles[v])} Ã‚Â°`;
    csvLines.push([verticalLabel, ...formattedRow].join(','));
  }

  fs.writeFile(candelaCsvPath, `${csvLines.join('\n')}\n`, 'utf8', (err) => {
    if (err) {
      console.error('Error writing candela CSV:', err);
      return res.status(500).json({ error: 'Failed to write candela CSV.' });
    }
    res.json({ message: 'Candela CSV updated.' });
  });
});

initializeCandelaCsv();
*/

// Explicit routes for HTML pages
app.get('/dev', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dev.html'));
});

app.get('/dev-access', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dev-access.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Main app: http://localhost:${PORT}/`);
  console.log(`Dev lab: http://localhost:${PORT}/dev`);
});
