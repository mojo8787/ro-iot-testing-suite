const winston = require('winston');
const path = require('path');

class Logger {
  constructor() {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      defaultMeta: { service: 'ro-iot-backend' },
      transports: [
        // Console transport
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        }),
        // File transport
        new winston.transports.File({
          filename: path.join(__dirname, '..', 'logs', 'error.log'),
          level: 'error'
        }),
        new winston.transports.File({
          filename: path.join(__dirname, '..', 'logs', 'combined.log')
        })
      ]
    });

    // Ensure logs directory exists
    const logsDir = path.join(__dirname, '..', 'logs');
    if (!require('fs').existsSync(logsDir)) {
      require('fs').mkdirSync(logsDir, { recursive: true });
    }
  }

  info(message, meta = {}) {
    this.logger.info(message, meta);
  }

  error(message, meta = {}) {
    this.logger.error(message, meta);
  }

  warn(message, meta = {}) {
    this.logger.warn(message, meta);
  }

  debug(message, meta = {}) {
    this.logger.debug(message, meta);
  }

  getStream() {
    return {
      write: (message) => {
        this.info(message.trim());
      }
    };
  }

  async getLogs(options = {}) {
    const { level, limit = 100, offset = 0 } = options;
    
    // In a real implementation, this would query the database
    // For now, return sample logs
    const sampleLogs = [
      {
        id: 1,
        level: 'info',
        message: 'System initialized successfully',
        device_id: null,
        created_at: new Date().toISOString()
      },
      {
        id: 2,
        level: 'info',
        message: 'Device test-device-001 connected',
        device_id: 'test-device-001',
        created_at: new Date(Date.now() - 300000).toISOString()
      },
      {
        id: 3,
        level: 'warning',
        message: 'TDS output high on device test-device-001',
        device_id: 'test-device-001',
        created_at: new Date(Date.now() - 600000).toISOString()
      }
    ];

    let filteredLogs = sampleLogs;
    if (level && level !== 'all') {
      filteredLogs = sampleLogs.filter(log => log.level === level);
    }

    return filteredLogs.slice(offset, offset + limit);
  }
}

module.exports = Logger;
