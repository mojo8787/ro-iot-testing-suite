class DeviceManager {
  constructor(database) {
    this.db = database;
  }

  async getAllDevices() {
    const devices = await this.db.all(`
      SELECT 
        device_id,
        name,
        location,
        firmware_version,
        status,
        last_seen,
        created_at,
        updated_at
      FROM devices 
      ORDER BY created_at DESC
    `);

    return devices.map(device => ({
      ...device,
      last_seen: device.last_seen ? new Date(device.last_seen).toISOString() : null,
      created_at: new Date(device.created_at).toISOString(),
      updated_at: new Date(device.updated_at).toISOString()
    }));
  }

  async getDevice(deviceId) {
    const device = await this.db.get(`
      SELECT 
        device_id,
        name,
        location,
        firmware_version,
        status,
        last_seen,
        created_at,
        updated_at
      FROM devices 
      WHERE device_id = ?
    `, [deviceId]);

    if (!device) {
      return null;
    }

    return {
      ...device,
      last_seen: device.last_seen ? new Date(device.last_seen).toISOString() : null,
      created_at: new Date(device.created_at).toISOString(),
      updated_at: new Date(device.updated_at).toISOString()
    };
  }

  async registerDevice(deviceData) {
    const { deviceId, name, location, secretKey } = deviceData;
    
    await this.db.run(`
      INSERT INTO devices (device_id, name, location, secret_key, status, last_seen)
      VALUES (?, ?, ?, ?, 'offline', datetime('now'))
    `, [deviceId, name || `Device ${deviceId}`, location || 'Unknown', secretKey]);

    return await this.getDevice(deviceId);
  }

  async updateDeviceStatus(deviceId, status) {
    await this.db.run(`
      UPDATE devices 
      SET status = ?, last_seen = datetime('now'), updated_at = datetime('now')
      WHERE device_id = ?
    `, [status, deviceId]);

    return await this.getDevice(deviceId);
  }

  async removeDevice(deviceId) {
    const result = await this.db.run(`
      DELETE FROM devices WHERE device_id = ?
    `, [deviceId]);

    return result.changes > 0;
  }

  async getDeviceSecretKey(deviceId) {
    const device = await this.db.get(`
      SELECT secret_key FROM devices WHERE device_id = ?
    `, [deviceId]);

    return device ? device.secret_key : null;
  }
}

module.exports = DeviceManager;
