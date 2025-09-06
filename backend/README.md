# RO IoT Control Board Backend API

A professional Node.js/Express backend API for RO IoT Control Board testing and monitoring systems.

## 🚀 Features

### 🔐 **Security & Authentication**
- HMAC-SHA256 signature verification
- Timestamp-based replay attack prevention
- Rate limiting and CORS protection
- Helmet security headers

### 📊 **Device Management**
- Device registration and management
- Real-time status tracking
- Firmware version monitoring
- Device authentication

### 📈 **Telemetry Processing**
- Real-time telemetry data ingestion
- TDS, flow rate, power monitoring
- Alarm processing and management
- Historical data storage

### 🎯 **Command System**
- Remote command execution
- Command acknowledgment tracking
- Command history and status
- Asynchronous command processing

### 🔄 **OTA Updates**
- Firmware update management
- Download URL generation
- Update status tracking
- Version compatibility checks

### 📝 **Logging & Monitoring**
- Comprehensive system logging
- Winston-based log management
- Log level filtering
- System statistics and health checks

## 🛠️ **Installation & Setup**

### **Prerequisites**
- Node.js 16.0.0 or higher
- npm or yarn package manager

### **Quick Start**
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Start production server
npm start

# Run tests
npm test
```

### **Environment Variables**
Create a `.env` file in the backend directory:
```env
NODE_ENV=development
PORT=3000
FRONTEND_URL=http://localhost:3001
LOG_LEVEL=info
SEED_DATABASE=true
```

## 📚 **API Documentation**

### **Base URL**
```
http://localhost:3000
```

### **Health Check**
```http
GET /health
```

### **API Documentation**
```http
GET /api/docs
```

### **Device Management**
```http
GET    /api/devices              # List all devices
POST   /api/devices              # Register new device
GET    /api/devices/:deviceId    # Get device details
```

### **Telemetry**
```http
POST   /api/telemetry            # Submit telemetry data
GET    /api/telemetry/:deviceId  # Get device telemetry
```

### **Commands**
```http
GET    /api/commands/:deviceId        # Get pending commands
POST   /api/commands/:deviceId/ack   # Acknowledge command
```

### **OTA Updates**
```http
GET    /api/ota/:deviceId            # Check for updates
POST   /api/ota/:deviceId/download  # Initiate download
```

### **System**
```http
GET    /api/logs    # Get system logs
GET    /api/stats   # Get system statistics
```

## 🔐 **Authentication**

All API endpoints (except health check and docs) require HMAC-SHA256 authentication:

### **Required Headers**
```http
X-Device-Id: test-device-001
X-Timestamp: 1757148686
X-Signature: a1b2c3d4e5f6...
```

### **Signature Generation**
```javascript
const crypto = require('crypto');
const signature = crypto
  .createHmac('sha256', secretKey)
  .update(timestamp + JSON.stringify(body))
  .digest('hex');
```

## 📊 **Database Schema**

### **Devices Table**
- `device_id` (TEXT, UNIQUE) - Device identifier
- `name` (TEXT) - Device name
- `location` (TEXT) - Device location
- `secret_key` (TEXT) - Authentication key
- `firmware_version` (TEXT) - Current firmware version
- `status` (TEXT) - Device status (online/offline)
- `last_seen` (DATETIME) - Last activity timestamp

### **Telemetry Table**
- `device_id` (TEXT) - Device identifier
- `msg_id` (TEXT, UNIQUE) - Message identifier
- `timestamp` (DATETIME) - Telemetry timestamp
- `tds_input/output` (INTEGER) - TDS readings
- `flow_pulses/liters` (INTEGER/REAL) - Flow data
- `power_voltage` (REAL) - Power readings
- `network_rssi/rat` (INTEGER/TEXT) - Network info

### **Commands Table**
- `command_id` (TEXT, UNIQUE) - Command identifier
- `device_id` (TEXT) - Target device
- `command_type` (TEXT) - Command type
- `command_data` (TEXT) - Command payload
- `status` (TEXT) - Command status

## 🧪 **Testing**

### **Test Telemetry Submission**
```bash
curl -X POST http://localhost:3000/api/telemetry \
  -H "Content-Type: application/json" \
  -H "X-Device-Id: test-device-001" \
  -H "X-Timestamp: $(date +%s)" \
  -H "X-Signature: [HMAC_SIGNATURE]" \
  -d '{
    "msg_id": "test-msg-001",
    "ts": "'$(date +%s)'",
    "deviceId": "test-device-001",
    "tds": {"in": 220, "out": 11},
    "flow": {"pulses": 345, "liters": 6.72},
    "power": {"v": 24.1},
    "status": "produce"
  }'
```

### **Test Device Registration**
```bash
curl -X POST http://localhost:3000/api/devices \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "test-device-004",
    "name": "RO System Delta",
    "location": "Jordan - Aqaba",
    "secretKey": "test-secret-key-004"
  }'
```

## 📈 **Performance Features**

- **SQLite Database**: Lightweight, embedded database
- **Connection Pooling**: Efficient database connections
- **Rate Limiting**: 1000 requests per 15 minutes per IP
- **Compression**: Gzip compression for responses
- **Logging**: Structured logging with Winston
- **Error Handling**: Comprehensive error management

## 🔧 **Development**

### **Project Structure**
```
backend/
├── src/
│   ├── middleware/     # Authentication middleware
│   ├── models/        # Data models
│   ├── routes/        # API routes
│   └── utils/         # Utility functions
├── data/              # SQLite database files
├── logs/              # Log files
├── public/            # Static files
├── server.js          # Main server file
└── package.json       # Dependencies
```

### **Available Scripts**
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run test suite
- `npm run lint` - Run ESLint
- `npm run seed` - Seed database with sample data

## 👨‍💼 **Professional Information**

- **Developer**: Dr. ALMotasem Bellah Younis, PhD
- **Company**: Natural Power Jordan
- **Email**: motasem.youniss@gmail.com
- **Specialization**: Water Treatment Solutions
- **License**: MIT License

## 🚀 **Deployment**

### **Production Setup**
1. Set `NODE_ENV=production`
2. Configure proper CORS origins
3. Set up reverse proxy (nginx)
4. Configure SSL/TLS certificates
5. Set up monitoring and logging

### **Docker Support**
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 📞 **Support**

For technical support or questions:
- **Email**: motasem.youniss@gmail.com
- **Company**: Natural Power Jordan
- **Project**: RO IoT Control Board Testing Suite

---

**Ready for professional IoT backend development!** 🎯
