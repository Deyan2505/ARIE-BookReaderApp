const { app } = require('./netlify/functions/api');
const express = require('express');
const path = require('path');

const PORT = process.env.PORT || 3001;
const preview = process.argv.includes('--dist');
const siteDir = path.join(__dirname, preview ? 'dist' : 'public');
const serverApp = express();
serverApp.use(app);

// Serve static files from public
app.use(express.static(siteDir));

// Fallback to index.html for read routes
app.get('/read/*', (req, res) => {
    res.sendFile(path.join(siteDir, 'index.html'));
});

// Run server locally
const server = serverApp.listen(PORT, preview ? '127.0.0.1' : undefined, () => {
    console.log(`=== ARIE SECURE BOOK READER (READ-ONLY) RUNNING ===`);
    console.log(`Local fallback active: loading books from /uploads/`);
    console.log(`Server started on http://${preview ? '127.0.0.1' : 'localhost'}:${server.address().port}`);
});
