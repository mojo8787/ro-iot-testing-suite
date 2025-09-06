const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

class Database {
  constructor() {
    this.db = null;
    this.dbPath = path.join(__dirname, 'data', 'iot_database.db');
  }

  async initialize() {
    // Ensure data directory exists
    const dataDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          reject(err);
        } else {
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  async createTables() {
    const tables = [
      // Devices table
      `CREATE TABLE IF NOT EXISTS devices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id TEXT UNIQUE NOT NULL,
        name TEXT,
        location TEXT,
        secret_key TEXT NOT NULL,
        firmware_version TEXT DEFAULT '1.0.0',
        status TEXT DEFAULT 'offline',
        last_seen DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Telemetry table
      `CREATE TABLE IF NOT EXISTS telemetry (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id TEXT NOT NULL,
        msg_id TEXT UNIQUE NOT NULL,
        timestamp DATETIME NOT NULL,
        uptime_s INTEGER,
        network_rssi INTEGER,
        network_rat TEXT,
        power_voltage REAL,
        status TEXT,
        tds_input INTEGER,
        tds_output INTEGER,
        flow_pulses INTEGER,
        flow_liters REAL,
        total_liters REAL,
        daily_liters REAL,
        quota_remaining REAL,
        quota_locked BOOLEAN,
        alarms TEXT,
        firmware_version TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (device_id) REFERENCES devices (device_id)
      )`,

      // Commands table
      `CREATE TABLE IF NOT EXISTS commands (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        command_id TEXT UNIQUE NOT NULL,
        device_id TEXT NOT NULL,
        command_type TEXT NOT NULL,
        command_data TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        acknowledged_at DATETIME,
        response TEXT,
        FOREIGN KEY (device_id) REFERENCES devices (device_id)
      )`,

      // OTA updates table
      `CREATE TABLE IF NOT EXISTS ota_updates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id TEXT NOT NULL,
        firmware_version TEXT NOT NULL,
        download_url TEXT,
        file_size INTEGER,
        checksum TEXT,
        status TEXT DEFAULT 'available',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        downloaded_at DATETIME,
        FOREIGN KEY (device_id) REFERENCES devices (device_id)
      )`,

      // System logs table
      `CREATE TABLE IF NOT EXISTS system_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        level TEXT NOT NULL,
        message TEXT NOT NULL,
        device_id TEXT,
        metadata TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Alarms table
      `CREATE TABLE IF NOT EXISTS alarms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id TEXT NOT NULL,
        alarm_type TEXT NOT NULL,
        severity TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        resolved_at DATETIME,
        FOREIGN KEY (device_id) REFERENCES devices (device_id)
      )`
    ];

    for (const table of tables) {
      await this.run(table);
    }

    // Create indexes for better performance
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_devices_device_id ON devices(device_id)',
      'CREATE INDEX IF NOT EXISTS idx_telemetry_device_id ON telemetry(device_id)',
      'CREATE INDEX IF NOT EXISTS idx_telemetry_timestamp ON telemetry(timestamp)',
      'CREATE INDEX IF NOT EXISTS idx_commands_device_id ON commands(device_id)',
      'CREATE INDEX IF NOT EXISTS idx_commands_status ON commands(status)',
      'CREATE INDEX IF NOT EXISTS idx_logs_level ON system_logs(level)',
      'CREATE INDEX IF NOT EXISTS idx_logs_created_at ON system_logs(created_at)',
      'CREATE INDEX IF NOT EXISTS idx_alarms_device_id ON alarms(device_id)',
      'CREATE INDEX IF NOT EXISTS idx_alarms_status ON alarms(status)'
    ];

    for (const index of indexes) {
      await this.run(index);
    }
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  async getSystemStats() {
    const stats = await this.all(`
      SELECT 
        (SELECT COUNT(*) FROM devices) as total_devices,
        (SELECT COUNT(*) FROM devices WHERE status = 'online') as online_devices,
        (SELECT COUNT(*) FROM telemetry WHERE created_at > datetime('now', '-24 hours')) as telemetry_24h,
        (SELECT COUNT(*) FROM commands WHERE status = 'pending') as pending_commands,
        (SELECT COUNT(*) FROM alarms WHERE status = 'active') as active_alarms,
        (SELECT COUNT(*) FROM system_logs WHERE created_at > datetime('now', '-1 hour')) as logs_1h
    `);
    
    return stats[0];
  }

  async seedDatabase() {
    // Insert sample devices
    await this.run(`
      INSERT OR IGNORE INTO devices (device_id, name, location, secret_key, firmware_version, status, last_seen)
      VALUES 
        ('test-device-001', 'RO System Alpha', 'Jordan - Amman', 'test-secret-key-001', '1.0.3', 'online', datetime('now')),
        ('test-device-002', 'RO System Beta', 'Jordan - Irbid', 'test-secret-key-002', '1.0.2', 'offline', datetime('now', '-2 hours')),
        ('test-device-003', 'RO System Gamma', 'Jordan - Zarqa', 'test-secret-key-003', '1.0.3', 'online', datetime('now', '-5 minutes'))
    `);

    // Insert sample telemetry
    const sampleTelemetry = [
      {
        device_id: 'test-device-001',
        msg_id: 'msg-001-' + Date.now(),
        timestamp: new Date().toISOString(),
        uptime_s: 86400,
        network_rssi: -72,
        network_rat: 'LTE',
        power_voltage: 24.1,
        status: 'produce',
        tds_input: 220,
        tds_output: 11,
        flow_pulses: 345,
        flow_liters: 6.72,
        total_liters: 126.4,
        daily_liters: 12.3,
        quota_remaining: 3.6,
        quota_locked: false,
        alarms: '[]',
        firmware_version: '1.0.3'
      }
    ];

    for (const telemetry of sampleTelemetry) {
      await this.run(`
        INSERT INTO telemetry (
          device_id, msg_id, timestamp, uptime_s, network_rssi, network_rat,
          power_voltage, status, tds_input, tds_output, flow_pulses, flow_liters,
          total_liters, daily_liters, quota_remaining, quota_locked, alarms, firmware_version
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        telemetry.device_id, telemetry.msg_id, telemetry.timestamp, telemetry.uptime_s,
        telemetry.network_rssi, telemetry.network_rat, telemetry.power_voltage, telemetry.status,
        telemetry.tds_input, telemetry.tds_output, telemetry.flow_pulses, telemetry.flow_liters,
        telemetry.total_liters, telemetry.daily_liters, telemetry.quota_remaining,
        telemetry.quota_locked, telemetry.alarms, telemetry.firmware_version
      ]);
    }

    // Insert sample commands
    await this.run(`
      INSERT OR IGNORE INTO commands (command_id, device_id, command_type, command_data, status)
      VALUES 
        ('cmd-001', 'test-device-001', 'restart', '{"delay": 5}', 'pending'),
        ('cmd-002', 'test-device-001', 'calibrate', '{"sensor": "tds"}', 'pending')
    `);

    // Insert sample logs
    await this.run(`
      INSERT INTO system_logs (level, message, device_id)
      VALUES 
        ('info', 'System initialized successfully', NULL),
        ('info', 'Device test-device-001 connected', 'test-device-001'),
        ('warning', 'TDS output high on device test-device-001', 'test-device-001'),
        ('info', 'Telemetry data received from test-device-001', 'test-device-001')
    `);
  }

  async close() {
    return new Promise((resolve) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            console.error('Error closing database:', err);
          }
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}

module.exports = Database;
