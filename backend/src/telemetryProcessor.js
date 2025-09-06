class TelemetryProcessor {
  constructor(database) {
    this.db = database;
  }

  async processTelemetry(telemetryData) {
    const {
      msg_id,
      ts,
      deviceId,
      uptime_s,
      net,
      power,
      status,
      tds,
      flow,
      counters,
      quota,
      alarms,
      fw
    } = telemetryData;

    // Update device status to online
    await this.db.run(`
      UPDATE devices 
      SET status = 'online', last_seen = datetime('now'), updated_at = datetime('now')
      WHERE device_id = ?
    `, [deviceId]);

    // Insert telemetry data
    await this.db.run(`
      INSERT INTO telemetry (
        device_id, msg_id, timestamp, uptime_s, network_rssi, network_rat,
        power_voltage, status, tds_input, tds_output, flow_pulses, flow_liters,
        total_liters, daily_liters, quota_remaining, quota_locked, alarms, firmware_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      deviceId,
      msg_id,
      new Date(parseInt(ts)).toISOString(),
      uptime_s || 0,
      net?.rssi || 0,
      net?.rat || 'Unknown',
      power?.v || 0,
      status || 'unknown',
      tds?.in || 0,
      tds?.out || 0,
      flow?.pulses || 0,
      flow?.liters || 0,
      counters?.total_l || 0,
      counters?.daily_l || 0,
      quota?.remaining_l || 0,
      quota?.locked || false,
      JSON.stringify(alarms || []),
      fw?.ver || '1.0.0'
    ]);

    // Process alarms
    if (alarms && alarms.length > 0) {
      await this.processAlarms(deviceId, alarms);
    }

    return {
      msg_id,
      device_id: deviceId,
      timestamp: new Date(parseInt(ts)).toISOString(),
      processed: true
    };
  }

  async processAlarms(deviceId, alarms) {
    for (const alarm of alarms) {
      await this.db.run(`
        INSERT INTO alarms (device_id, alarm_type, severity, message, status)
        VALUES (?, ?, ?, ?, 'active')
      `, [deviceId, alarm.type || 'unknown', alarm.severity || 'warning', alarm.message || 'Unknown alarm']);
    }
  }

  async getTelemetry(deviceId, options = {}) {
    const { limit = 100, offset = 0 } = options;
    
    const telemetry = await this.db.all(`
      SELECT 
        id,
        device_id,
        msg_id,
        timestamp,
        uptime_s,
        network_rssi,
        network_rat,
        power_voltage,
        status,
        tds_input,
        tds_output,
        flow_pulses,
        flow_liters,
        total_liters,
        daily_liters,
        quota_remaining,
        quota_locked,
        alarms,
        firmware_version,
        created_at
      FROM telemetry 
      WHERE device_id = ?
      ORDER BY timestamp DESC
      LIMIT ? OFFSET ?
    `, [deviceId, limit, offset]);

    return telemetry.map(t => ({
      ...t,
      timestamp: new Date(t.timestamp).toISOString(),
      created_at: new Date(t.created_at).toISOString(),
      alarms: JSON.parse(t.alarms || '[]')
    }));
  }

  async getLatestTelemetry(deviceId) {
    const telemetry = await this.db.get(`
      SELECT 
        id,
        device_id,
        msg_id,
        timestamp,
        uptime_s,
        network_rssi,
        network_rat,
        power_voltage,
        status,
        tds_input,
        tds_output,
        flow_pulses,
        flow_liters,
        total_liters,
        daily_liters,
        quota_remaining,
        quota_locked,
        alarms,
        firmware_version,
        created_at
      FROM telemetry 
      WHERE device_id = ?
      ORDER BY timestamp DESC
      LIMIT 1
    `, [deviceId]);

    if (!telemetry) {
      return null;
    }

    return {
      ...telemetry,
      timestamp: new Date(telemetry.timestamp).toISOString(),
      created_at: new Date(telemetry.created_at).toISOString(),
      alarms: JSON.parse(telemetry.alarms || '[]')
    };
  }
}

module.exports = TelemetryProcessor;
