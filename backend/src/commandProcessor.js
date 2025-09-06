const { v4: uuidv4 } = require('uuid');

class CommandProcessor {
  constructor(database) {
    this.db = database;
  }

  async getPendingCommands(deviceId) {
    const commands = await this.db.all(`
      SELECT 
        id,
        command_id,
        device_id,
        command_type,
        command_data,
        status,
        created_at
      FROM commands 
      WHERE device_id = ? AND status = 'pending'
      ORDER BY created_at ASC
    `, [deviceId]);

    return commands.map(command => ({
      ...command,
      command_data: JSON.parse(command.command_data || '{}'),
      created_at: new Date(command.created_at).toISOString()
    }));
  }

  async acknowledgeCommand(deviceId, commandId, status, message) {
    await this.db.run(`
      UPDATE commands 
      SET status = ?, acknowledged_at = datetime('now'), response = ?
      WHERE command_id = ? AND device_id = ?
    `, [status, message || '', commandId, deviceId]);

    return true;
  }

  async createCommand(deviceId, commandType, commandData) {
    const commandId = uuidv4();
    
    await this.db.run(`
      INSERT INTO commands (command_id, device_id, command_type, command_data, status)
      VALUES (?, ?, ?, ?, 'pending')
    `, [commandId, deviceId, commandType, JSON.stringify(commandData || {})]);

    return {
      command_id: commandId,
      device_id: deviceId,
      command_type: commandType,
      command_data: commandData,
      status: 'pending',
      created_at: new Date().toISOString()
    };
  }

  async getCommandHistory(deviceId, options = {}) {
    const { limit = 50, offset = 0 } = options;
    
    const commands = await this.db.all(`
      SELECT 
        id,
        command_id,
        device_id,
        command_type,
        command_data,
        status,
        created_at,
        acknowledged_at,
        response
      FROM commands 
      WHERE device_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [deviceId, limit, offset]);

    return commands.map(command => ({
      ...command,
      command_data: JSON.parse(command.command_data || '{}'),
      created_at: new Date(command.created_at).toISOString(),
      acknowledged_at: command.acknowledged_at ? new Date(command.acknowledged_at).toISOString() : null
    }));
  }
}

module.exports = CommandProcessor;
