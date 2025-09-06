class OTAManager {
  constructor(database) {
    this.db = database;
  }

  async checkForUpdates(deviceId) {
    // Get device current firmware version
    const device = await this.db.get(`
      SELECT firmware_version FROM devices WHERE device_id = ?
    `, [deviceId]);

    if (!device) {
      throw new Error('Device not found');
    }

    const currentVersion = device.firmware_version;
    
    // Check for available updates
    const update = await this.db.get(`
      SELECT 
        id,
        device_id,
        firmware_version,
        download_url,
        file_size,
        checksum,
        status,
        created_at
      FROM ota_updates 
      WHERE device_id = ? AND status = 'available'
      ORDER BY created_at DESC
      LIMIT 1
    `, [deviceId]);

    if (!update) {
      return {
        has_update: false,
        current_version: currentVersion,
        latest_version: currentVersion,
        message: 'No updates available'
      };
    }

    return {
      has_update: true,
      current_version: currentVersion,
      latest_version: update.firmware_version,
      download_url: update.download_url,
      file_size: update.file_size,
      checksum: update.checksum,
      created_at: new Date(update.created_at).toISOString(),
      message: `Update available: ${currentVersion} → ${update.firmware_version}`
    };
  }

  async initiateDownload(deviceId) {
    const update = await this.db.get(`
      SELECT 
        id,
        device_id,
        firmware_version,
        download_url,
        file_size,
        checksum,
        status
      FROM ota_updates 
      WHERE device_id = ? AND status = 'available'
      ORDER BY created_at DESC
      LIMIT 1
    `, [deviceId]);

    if (!update) {
      throw new Error('No update available for download');
    }

    // Mark as downloaded
    await this.db.run(`
      UPDATE ota_updates 
      SET status = 'downloaded', downloaded_at = datetime('now')
      WHERE id = ?
    `, [update.id]);

    return {
      download_url: update.download_url,
      file_size: update.file_size,
      checksum: update.checksum,
      firmware_version: update.firmware_version,
      downloaded_at: new Date().toISOString(),
      message: 'Download initiated successfully'
    };
  }

  async createUpdate(deviceId, firmwareVersion, downloadUrl, fileSize, checksum) {
    await this.db.run(`
      INSERT INTO ota_updates (device_id, firmware_version, download_url, file_size, checksum, status)
      VALUES (?, ?, ?, ?, ?, 'available')
    `, [deviceId, firmwareVersion, downloadUrl, fileSize, checksum]);

    return {
      device_id: deviceId,
      firmware_version: firmwareVersion,
      download_url: downloadUrl,
      file_size: fileSize,
      checksum: checksum,
      status: 'available',
      created_at: new Date().toISOString()
    };
  }

  async getUpdateHistory(deviceId, options = {}) {
    const { limit = 20, offset = 0 } = options;
    
    const updates = await this.db.all(`
      SELECT 
        id,
        device_id,
        firmware_version,
        download_url,
        file_size,
        checksum,
        status,
        created_at,
        downloaded_at
      FROM ota_updates 
      WHERE device_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [deviceId, limit, offset]);

    return updates.map(update => ({
      ...update,
      created_at: new Date(update.created_at).toISOString(),
      downloaded_at: update.downloaded_at ? new Date(update.downloaded_at).toISOString() : null
    }));
  }
}

module.exports = OTAManager;
