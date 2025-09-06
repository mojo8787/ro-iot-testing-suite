const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const crypto = require('crypto');
const path = require('path');

// Import custom modules
const Database = require('./src/database');
const DeviceManager = require('./src/deviceManager');
const TelemetryProcessor = require('./src/telemetryProcessor');
const CommandProcessor = require('./src/commandProcessor');
const OTAManager = require('./src/otaManager');
const Logger = require('./src/logger');
const AuthMiddleware = require('./src/middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize components
const db = new Database();
const deviceManager = new DeviceManager(db);
const telemetryProcessor = new TelemetryProcessor(db);
const commandProcessor = new CommandProcessor(db);
const otaManager = new OTAManager(db);
const logger = new Logger();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", "https://cdnjs.cloudflare.com"],
    },
  },
}));

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3001',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Device-Id', 'X-Timestamp', 'X-Signature']
}));

// Compression and logging
app.use(compression());
app.use(morgan('combined', { stream: logger.getStream() }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use('/public', express.static(path.join(__dirname, 'public')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// API Documentation endpoint
app.get('/api/docs', (req, res) => {
  res.json({
    title: 'RO IoT Control Board API',
    version: '1.0.0',
    description: 'Professional API for RO IoT Control Board testing and monitoring',
    developer: 'Dr. ALMotasem Bellah Younis, PhD',
    company: 'Natural Power Jordan',
    endpoints: {
      'GET /api/devices': 'List all devices',
      'POST /api/devices': 'Register new device',
      'GET /api/devices/:id': 'Get device details',
      'POST /api/telemetry': 'Submit telemetry data',
      'GET /api/telemetry/:deviceId': 'Get device telemetry',
      'GET /api/commands/:deviceId': 'Get pending commands',
      'POST /api/commands/:deviceId/ack': 'Acknowledge command',
      'GET /api/ota/:deviceId': 'Check for firmware updates',
      'GET /api/logs': 'Get system logs',
      'GET /api/stats': 'Get system statistics'
    }
  });
});

// Device Management Routes
app.get('/api/devices', async (req, res) => {
  try {
    const devices = await deviceManager.getAllDevices();
    res.json({
      success: true,
      data: devices,
      count: devices.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error fetching devices:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch devices',
      message: error.message
    });
  }
});

app.post('/api/devices', [
  body('deviceId').isLength({ min: 1 }).withMessage('Device ID is required'),
  body('name').optional().isLength({ min: 1 }).withMessage('Device name must not be empty'),
  body('location').optional().isLength({ min: 1 }).withMessage('Location must not be empty'),
  body('secretKey').isLength({ min: 8 }).withMessage('Secret key must be at least 8 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const device = await deviceManager.registerDevice(req.body);
    logger.info(`Device registered: ${device.device_id}`);
    
    res.status(201).json({
      success: true,
      data: device,
      message: 'Device registered successfully'
    });
  } catch (error) {
    logger.error('Error registering device:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to register device',
      message: error.message
    });
  }
});

app.get('/api/devices/:deviceId', async (req, res) => {
  try {
    const device = await deviceManager.getDevice(req.params.deviceId);
    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found'
      });
    }
    
    res.json({
      success: true,
      data: device
    });
  } catch (error) {
    logger.error('Error fetching device:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch device',
      message: error.message
    });
  }
});

// Telemetry Routes
app.post('/api/telemetry', [
  body('msg_id').isLength({ min: 1 }).withMessage('Message ID is required'),
  body('ts').isNumeric().withMessage('Timestamp must be numeric'),
  body('deviceId').isLength({ min: 1 }).withMessage('Device ID is required')
], AuthMiddleware.verifyHMAC, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const telemetryData = await telemetryProcessor.processTelemetry(req.body);
    logger.info(`Telemetry received from device: ${req.body.deviceId}`);
    
    res.json({
      success: true,
      data: telemetryData,
      message: 'Telemetry data processed successfully'
    });
  } catch (error) {
    logger.error('Error processing telemetry:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process telemetry',
      message: error.message
    });
  }
});

app.get('/api/telemetry/:deviceId', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { limit = 100, offset = 0 } = req.query;
    
    const telemetry = await telemetryProcessor.getTelemetry(deviceId, {
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
    
    res.json({
      success: true,
      data: telemetry,
      count: telemetry.length,
      deviceId: deviceId
    });
  } catch (error) {
    logger.error('Error fetching telemetry:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch telemetry',
      message: error.message
    });
  }
});

// Commands Routes
app.get('/api/commands/:deviceId', AuthMiddleware.verifyHMAC, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const commands = await commandProcessor.getPendingCommands(deviceId);
    
    res.json({
      success: true,
      data: commands,
      count: commands.length,
      deviceId: deviceId
    });
  } catch (error) {
    logger.error('Error fetching commands:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch commands',
      message: error.message
    });
  }
});

app.post('/api/commands/:deviceId/ack', [
  body('commandId').isLength({ min: 1 }).withMessage('Command ID is required'),
  body('status').isIn(['success', 'failed']).withMessage('Status must be success or failed'),
  body('message').optional().isLength({ min: 1 }).withMessage('Message must not be empty')
], AuthMiddleware.verifyHMAC, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { deviceId } = req.params;
    const { commandId, status, message } = req.body;
    
    await commandProcessor.acknowledgeCommand(deviceId, commandId, status, message);
    logger.info(`Command acknowledged: ${commandId} by device: ${deviceId}`);
    
    res.json({
      success: true,
      message: 'Command acknowledged successfully'
    });
  } catch (error) {
    logger.error('Error acknowledging command:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to acknowledge command',
      message: error.message
    });
  }
});

// OTA Routes
app.get('/api/ota/:deviceId', AuthMiddleware.verifyHMAC, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const updateInfo = await otaManager.checkForUpdates(deviceId);
    
    res.json({
      success: true,
      data: updateInfo
    });
  } catch (error) {
    logger.error('Error checking OTA updates:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check for updates',
      message: error.message
    });
  }
});

app.post('/api/ota/:deviceId/download', AuthMiddleware.verifyHMAC, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const downloadInfo = await otaManager.initiateDownload(deviceId);
    
    res.json({
      success: true,
      data: downloadInfo
    });
  } catch (error) {
    logger.error('Error initiating OTA download:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initiate download',
      message: error.message
    });
  }
});

// System Routes
app.get('/api/logs', async (req, res) => {
  try {
    const { level, limit = 100, offset = 0 } = req.query;
    const logs = await logger.getLogs({
      level,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
    
    res.json({
      success: true,
      data: logs,
      count: logs.length
    });
  } catch (error) {
    logger.error('Error fetching logs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch logs',
      message: error.message
    });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const stats = await db.getSystemStats();
    
    res.json({
      success: true,
      data: stats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    message: `The requested endpoint ${req.method} ${req.originalUrl} does not exist`
  });
});

// Initialize database and start server
async function startServer() {
  try {
    await db.initialize();
    logger.info('Database initialized successfully');
    
    // Seed with sample data if needed
    if (process.env.SEED_DATABASE === 'true') {
      await db.seedDatabase();
      logger.info('Database seeded with sample data');
    }
    
    app.listen(PORT, () => {
      logger.info(`🚀 RO IoT Backend API running on port ${PORT}`);
      logger.info(`📊 API Documentation: http://localhost:${PORT}/api/docs`);
      logger.info(`🏥 Health Check: http://localhost:${PORT}/health`);
      logger.info(`👨‍💼 Developer: Dr. ALMotasem Bellah Younis, PhD`);
      logger.info(`🏢 Company: Natural Power Jordan`);
      logger.info(`📧 Email: motasem.youniss@gmail.com`);
      logger.info(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await db.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await db.close();
  process.exit(0);
});

// Start the server
startServer();

module.exports = app;