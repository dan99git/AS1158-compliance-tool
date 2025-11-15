const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');

const app = express();
const PORT = 8091;

// Configure multer for file uploads with limits
const storage = multer.memoryStorage();
const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 } });

// Middleware
app.use(cors({ origin: 'http://localhost:8091' }));
app.use(express.json());
app.use(express.static('public'));

// Serve sample IES files
app.use('/sample-ies-files', express.static('sample-ies-files'));

// API endpoint to list available sample IES files
app.get('/api/sample-files', (req, res) => {
    const fs = require('fs');
    const sampleDir = path.join(__dirname, 'sample-ies-files');
    
    try {
        const files = fs.readdirSync(sampleDir)
            .filter(file => file.toLowerCase().endsWith('.ies'))
            .map(file => ({
                name: file,
                path: `/sample-ies-files/${file}`
            }));
        res.json(files);
    } catch (error) {
        console.error('Error reading sample files:', error);
        res.json([]);
    }
});

// Serve static files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// File upload endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const fileContent = req.file.buffer.toString('utf8');
    const fileName = req.file.originalname;
    
    // Return file content for client-side processing
    res.json({
        filename: fileName,
        content: fileContent,
        size: req.file.size
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', port: PORT });
});

app.listen(PORT, () => {
    console.log(`🚀 Photometric Viewer Web Server running on http://localhost:${PORT}`);
    console.log(`📁 Serving files from: ${path.join(__dirname, 'public')}`);
});
