const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3002;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Database setup
const db = new sqlite3.Database('iot_test_data.db');

// Create tables
db.serialize(() => {
    // Telemetry data table
    db.run(`CREATE TABLE IF NOT EXISTS telemetry (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        device_id TEXT,
        tds_input INTEGER,
        tds_output INTEGER,
        flow_rate REAL,
        power REAL,
        status TEXT,
        total_produced REAL,
        daily_produced REAL,
        quota_remaining REAL,
        alarms TEXT,
        firmware_version TEXT
    )`);

    // Test results table
    db.run(`CREATE TABLE IF NOT EXISTS test_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        test_type TEXT,
        status TEXT,
        response_time INTEGER,
        message TEXT,
        details TEXT
    )`);

    // System logs table
    db.run(`CREATE TABLE IF NOT EXISTS system_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        level TEXT,
        message TEXT,
        source TEXT
    )`);
});

// API Routes

// Store telemetry data
app.post('/api/telemetry', (req, res) => {
    const { device_id, tds_input, tds_output, flow_rate, power, status, total_produced, daily_produced, quota_remaining, alarms, firmware_version } = req.body;
    
    db.run(`INSERT INTO telemetry (device_id, tds_input, tds_output, flow_rate, power, status, total_produced, daily_produced, quota_remaining, alarms, firmware_version) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [device_id, tds_input, tds_output, flow_rate, power, status, total_produced, daily_produced, quota_remaining, JSON.stringify(alarms), firmware_version],
        function(err) {
            if (err) {
                console.error('Error storing telemetry:', err);
                res.status(500).json({ error: 'Failed to store telemetry data' });
            } else {
                res.json({ success: true, id: this.lastID });
            }
        }
    );
});

// Get telemetry data
app.get('/api/telemetry', (req, res) => {
    const { limit = 100, device_id } = req.query;
    let query = 'SELECT * FROM telemetry';
    let params = [];

    if (device_id) {
        query += ' WHERE device_id = ?';
        params.push(device_id);
    }

    query += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(parseInt(limit));

    db.all(query, params, (err, rows) => {
        if (err) {
            console.error('Error fetching telemetry:', err);
            res.status(500).json({ error: 'Failed to fetch telemetry data' });
        } else {
            res.json(rows);
        }
    });
});

// Store test results
app.post('/api/test-results', (req, res) => {
    const { test_type, status, response_time, message, details } = req.body;
    
    db.run(`INSERT INTO test_results (test_type, status, response_time, message, details) 
            VALUES (?, ?, ?, ?, ?)`,
        [test_type, status, response_time, message, details],
        function(err) {
            if (err) {
                console.error('Error storing test result:', err);
                res.status(500).json({ error: 'Failed to store test result' });
            } else {
                res.json({ success: true, id: this.lastID });
            }
        }
    );
});

// Get test results
app.get('/api/test-results', (req, res) => {
    const { limit = 100, test_type } = req.query;
    let query = 'SELECT * FROM test_results';
    let params = [];

    if (test_type) {
        query += ' WHERE test_type = ?';
        params.push(test_type);
    }

    query += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(parseInt(limit));

    db.all(query, params, (err, rows) => {
        if (err) {
            console.error('Error fetching test results:', err);
            res.status(500).json({ error: 'Failed to fetch test results' });
        } else {
            res.json(rows);
        }
    });
});

// Store system logs
app.post('/api/logs', (req, res) => {
    const { level, message, source } = req.body;
    
    db.run(`INSERT INTO system_logs (level, message, source) VALUES (?, ?, ?)`,
        [level, message, source],
        function(err) {
            if (err) {
                console.error('Error storing log:', err);
                res.status(500).json({ error: 'Failed to store log' });
            } else {
                res.json({ success: true, id: this.lastID });
            }
        }
    );
});

// Get system logs
app.get('/api/logs', (req, res) => {
    const { limit = 100, level } = req.query;
    let query = 'SELECT * FROM system_logs';
    let params = [];

    if (level) {
        query += ' WHERE level = ?';
        params.push(level);
    }

    query += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(parseInt(limit));

    db.all(query, params, (err, rows) => {
        if (err) {
            console.error('Error fetching logs:', err);
            res.status(500).json({ error: 'Failed to fetch logs' });
        } else {
            res.json(rows);
        }
    });
});

// Get dashboard statistics
app.get('/api/stats', (req, res) => {
    const stats = {};

    // Get total telemetry count
    db.get('SELECT COUNT(*) as count FROM telemetry', (err, row) => {
        if (err) {
            console.error('Error getting telemetry count:', err);
            return res.status(500).json({ error: 'Failed to get statistics' });
        }
        stats.totalTelemetry = row.count;

        // Get total test results count
        db.get('SELECT COUNT(*) as count FROM test_results', (err, row) => {
            if (err) {
                console.error('Error getting test results count:', err);
                return res.status(500).json({ error: 'Failed to get statistics' });
            }
            stats.totalTests = row.count;

            // Get latest telemetry
            db.get('SELECT * FROM telemetry ORDER BY timestamp DESC LIMIT 1', (err, row) => {
                if (err) {
                    console.error('Error getting latest telemetry:', err);
                    return res.status(500).json({ error: 'Failed to get statistics' });
                }
                stats.latestTelemetry = row;

                res.json(stats);
            });
        });
    });
});

// Export data to CSV
app.get('/api/export/telemetry', (req, res) => {
    const { device_id, start_date, end_date } = req.query;
    let query = 'SELECT * FROM telemetry';
    let params = [];

    if (device_id) {
        query += ' WHERE device_id = ?';
        params.push(device_id);
    }

    if (start_date && end_date) {
        query += device_id ? ' AND' : ' WHERE';
        query += ' timestamp BETWEEN ? AND ?';
        params.push(start_date, end_date);
    }

    query += ' ORDER BY timestamp ASC';

    db.all(query, params, (err, rows) => {
        if (err) {
            console.error('Error exporting telemetry:', err);
            res.status(500).json({ error: 'Failed to export data' });
        } else {
            // Convert to CSV
            const csv = convertToCSV(rows);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=telemetry_data.csv');
            res.send(csv);
        }
    });
});

// Convert data to CSV
function convertToCSV(data) {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];
    
    for (const row of data) {
        const values = headers.map(header => {
            const value = row[header];
            return typeof value === 'string' ? `"${value}"` : value;
        });
        csvRows.push(values.join(','));
    }
    
    return csvRows.join('\n');
}

// Serve dashboard
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 IoT Testing Backend running at http://localhost:${PORT}`);
    console.log(`📊 Dashboard: http://localhost:${PORT}`);
    console.log(`👨‍💼 Developer: Dr. ALMotasem Bellah Younis, PhD`);
    console.log(`🏢 Company: Natural Power Jordan`);
    console.log(`📧 Email: motasem.youniss@gmail.com`);
    console.log(`⏰ Ready for 48-hour continuous testing!`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down gracefully...');
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err);
        } else {
            console.log('✅ Database connection closed');
        }
        process.exit(0);
    });
});

module.exports = app;
