const crypto = require('crypto');

class AuthMiddleware {
  static verifyHMAC(req, res, next) {
    try {
      const deviceId = req.headers['x-device-id'];
      const timestamp = req.headers['x-timestamp'];
      const signature = req.headers['x-signature'];

      if (!deviceId || !timestamp || !signature) {
        return res.status(401).json({
          success: false,
          error: 'Missing authentication headers',
          message: 'X-Device-Id, X-Timestamp, and X-Signature headers are required'
        });
      }

      // Verify timestamp (prevent replay attacks)
      const now = Date.now();
      const requestTime = parseInt(timestamp) * 1000; // Convert to milliseconds
      const timeDiff = Math.abs(now - requestTime);
      
      if (timeDiff > 3000000) { // 50 minutes tolerance for testing
        return res.status(401).json({
          success: false,
          error: 'Request timestamp too old',
          message: 'Request timestamp is outside acceptable range'
        });
      }

      // Get device secret key (in real implementation, fetch from database)
      const secretKey = AuthMiddleware.getDeviceSecretKey(deviceId);
      if (!secretKey) {
        return res.status(401).json({
          success: false,
          error: 'Invalid device ID',
          message: 'Device not found or not authorized'
        });
      }

      // Verify HMAC signature
      const bodyString = JSON.stringify(req.body);
      const expectedSignature = AuthMiddleware.generateHMAC(timestamp + bodyString, secretKey);
      
      if (signature !== expectedSignature) {
        return res.status(401).json({
          success: false,
          error: 'Invalid signature',
          message: 'HMAC signature verification failed'
        });
      }

      // Add device info to request
      req.deviceId = deviceId;
      req.deviceSecretKey = secretKey;
      
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: 'Authentication error',
        message: error.message
      });
    }
  }

  static generateHMAC(data, secretKey) {
    return crypto.createHmac('sha256', secretKey).update(data).digest('hex');
  }

  static getDeviceSecretKey(deviceId) {
    // In real implementation, this would query the database
    // For now, return test keys for demo devices
    const testKeys = {
      'test-device-001': 'test-secret-key-001',
      'test-device-002': 'test-secret-key-002',
      'test-device-003': 'test-secret-key-003'
    };
    
    return testKeys[deviceId] || null;
  }

  static generateSignature(data, secretKey) {
    return this.generateHMAC(data, secretKey);
  }
}

module.exports = AuthMiddleware;
