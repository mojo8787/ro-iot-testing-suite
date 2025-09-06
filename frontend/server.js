const express = require('express');
const path = require('path');

const app = express();
const PORT = 3001;

// Serve static files
app.use(express.static(__dirname));

// Route for the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 RO IoT Dashboard running at http://localhost:${PORT}`);
    console.log(`📊 Dashboard: http://localhost:${PORT}`);
    console.log(`👨‍💼 Developer: Dr. ALMotasem Bellah Younis, PhD`);
    console.log(`🏢 Company: Natural Power Jordan`);
    console.log(`📧 Email: motasem.youniss@gmail.com`);
});

module.exports = app;
