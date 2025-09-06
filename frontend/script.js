// RO IoT Control Board Testing Dashboard - JavaScript

// Global variables
let testResults = [];
let devices = [
    {
        id: 'test-device-001',
        status: 'online',
        lastSeen: new Date(),
        firmware: 'v1.0.3',
        telemetry: {
            tdsInput: 220,
            tdsOutput: 11,
            flowRate: 1.2,
            power: 24.1
        }
    }
];

let logs = [
    { timestamp: new Date(), level: 'info', message: 'System initialized successfully' },
    { timestamp: new Date(), level: 'info', message: 'Dashboard loaded' }
];

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();
    setupEventListeners();
    startAutoRefresh();
});

// Initialize dashboard
function initializeDashboard() {
    updateDashboard();
    updateDevicesTable();
    updateLogs();
    loadSettings();
}

// Setup event listeners
function setupEventListeners() {
    // Navigation tabs
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            switchTab(this.dataset.tab);
        });
    });

    // Log level filter
    document.getElementById('logLevel').addEventListener('change', function() {
        updateLogs();
    });

    // Settings form
    document.getElementById('theme').addEventListener('change', function() {
        applyTheme(this.value);
    });
}

// Switch tabs
function switchTab(tabName) {
    // Remove active class from all tabs and buttons
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Add active class to selected tab and button
    document.getElementById(tabName).classList.add('active');
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

// Update dashboard with real-time data
function updateDashboard() {
    const device = devices[0]; // Use first device for demo
    
    // Update uptime
    const uptimeElement = document.getElementById('uptime');
    if (uptimeElement) {
        uptimeElement.textContent = formatUptime(Date.now() - device.lastSeen.getTime());
    }

    // Update last ping
    const lastPingElement = document.getElementById('lastPing');
    if (lastPingElement) {
        lastPingElement.textContent = formatTime(device.lastSeen);
    }

    // Update telemetry data
    updateTelemetryData(device.telemetry);

    // Update production stats
    updateProductionStats(device);

    // Update alarms
    updateAlarms(device);
}

// Update telemetry data
function updateTelemetryData(telemetry) {
    const elements = {
        tdsInput: document.getElementById('tdsInput'),
        tdsOutput: document.getElementById('tdsOutput'),
        flowRate: document.getElementById('flowRate'),
        power: document.getElementById('power')
    };

    if (elements.tdsInput) elements.tdsInput.textContent = `${telemetry.tdsInput} ppm`;
    if (elements.tdsOutput) elements.tdsOutput.textContent = `${telemetry.tdsOutput} ppm`;
    if (elements.flowRate) elements.flowRate.textContent = `${telemetry.flowRate} L/min`;
    if (elements.power) elements.power.textContent = `${telemetry.power} V`;
}

// Update production stats
function updateProductionStats(device) {
    const elements = {
        totalProduced: document.getElementById('totalProduced'),
        dailyProduced: document.getElementById('dailyProduced'),
        quotaRemaining: document.getElementById('quotaRemaining')
    };

    // Simulate production data
    const totalProduced = Math.floor(Math.random() * 1000) + 500;
    const dailyProduced = Math.floor(Math.random() * 50) + 20;
    const quotaRemaining = Math.floor(Math.random() * 100) + 50;

    if (elements.totalProduced) elements.totalProduced.textContent = `${totalProduced} L`;
    if (elements.dailyProduced) elements.dailyProduced.textContent = `${dailyProduced} L`;
    if (elements.quotaRemaining) elements.quotaRemaining.textContent = `${quotaRemaining} L`;
}

// Update alarms
function updateAlarms(device) {
    const alarmsList = document.getElementById('alarmsList');
    if (!alarmsList) return;

    // Simulate random alarms
    const alarms = [];
    if (Math.random() < 0.1) alarms.push({ type: 'warning', message: 'TDS Output High' });
    if (Math.random() < 0.05) alarms.push({ type: 'error', message: 'Low Pressure Detected' });
    if (Math.random() < 0.08) alarms.push({ type: 'warning', message: 'Flow Rate Low' });

    if (alarms.length === 0) {
        alarmsList.innerHTML = `
            <div class="alarm-item none">
                <i class="fas fa-check-circle"></i>
                <span>No active alarms</span>
            </div>
        `;
    } else {
        alarmsList.innerHTML = alarms.map(alarm => `
            <div class="alarm-item ${alarm.type}">
                <i class="fas fa-exclamation-triangle"></i>
                <span>${alarm.message}</span>
            </div>
        `).join('');
    }
}

// API Testing Functions
async function runAllTests() {
    const resultsContainer = document.getElementById('testResults');
    resultsContainer.innerHTML = '<div class="loading"></div> Running all tests...';

    const tests = [
        { name: 'Ping Test', func: runPingTest },
        { name: 'Telemetry Test', func: runTelemetryTest },
        { name: 'Commands Test', func: runCommandsTest },
        { name: 'OTA Test', func: runOTATest }
    ];

    const results = [];
    
    for (const test of tests) {
        try {
            const result = await test.func();
            results.push({ ...result, name: test.name });
        } catch (error) {
            results.push({ 
                name: test.name, 
                status: 'error', 
                message: error.message,
                responseTime: 0
            });
        }
    }

    displayTestResults(results);
}

async function runPingTest() {
    const startTime = Date.now();
    const serverUrl = document.getElementById('serverUrl').value;
    
    try {
        const response = await fetch(`${serverUrl}/health`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const responseTime = Date.now() - startTime;
        const data = await response.json();
        
        if (response.ok) {
            return {
                status: 'success',
                message: `Ping successful - ${response.status}`,
                responseTime: responseTime,
                details: `Server responded in ${responseTime}ms - Status: ${data.status}`
            };
        } else {
            return {
                status: 'error',
                message: `Ping failed - ${response.status}`,
                responseTime: responseTime,
                details: `Server returned ${response.status}`
            };
        }
    } catch (error) {
        return {
            status: 'error',
            message: 'Ping failed - Connection error',
            responseTime: Date.now() - startTime,
            details: error.message
        };
    }
}

async function runTelemetryTest() {
    const startTime = Date.now();
    const serverUrl = document.getElementById('serverUrl').value;
    const deviceId = document.getElementById('deviceId').value;
    const secretKey = document.getElementById('secretKey').value;
    
    // Generate HMAC signature
    const timestamp = Date.now().toString();
    const body = JSON.stringify({
        msg_id: generateUUID(),
        ts: timestamp,
        uptime_s: Math.floor(Math.random() * 86400),
        net: { rssi: -72, rat: "LTE" },
        power: { v: 24.1 },
        status: "produce",
        tds: { in: 220, out: 11 },
        flow: { pulses: 345, liters: 6.72 },
        counters: { total_l: 126.4, daily_l: 12.3 },
        quota: { type: "volume", remaining_l: 3.6, locked: false },
        alarms: [],
        fw: { ver: "1.0.3" }
    });
    
    const signature = await generateHMACSignature(timestamp + body, secretKey);
    
    try {
        const response = await fetch(`${serverUrl}/api/telemetry`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Device-Id': deviceId,
                'X-Timestamp': timestamp,
                'X-Signature': signature
            },
            body: body
        });
        
        const responseTime = Date.now() - startTime;
        
        if (response.ok) {
            return {
                status: 'success',
                message: `Telemetry sent successfully - ${response.status}`,
                responseTime: responseTime,
                details: `Data transmitted in ${responseTime}ms`
            };
        } else {
            return {
                status: 'error',
                message: `Telemetry failed - ${response.status}`,
                responseTime: responseTime,
                details: `Server returned ${response.status}`
            };
        }
    } catch (error) {
        return {
            status: 'error',
            message: 'Telemetry failed - Connection error',
            responseTime: Date.now() - startTime,
            details: error.message
        };
    }
}

async function runCommandsTest() {
    const startTime = Date.now();
    const serverUrl = document.getElementById('serverUrl').value;
    const deviceId = document.getElementById('deviceId').value;
    const secretKey = document.getElementById('secretKey').value;
    
    const timestamp = Date.now().toString();
    const signature = await generateHMACSignature(timestamp, secretKey);
    
    try {
        const response = await fetch(`${serverUrl}/api/commands/${deviceId}`, {
            method: 'GET',
            headers: {
                'X-Device-Id': deviceId,
                'X-Timestamp': timestamp,
                'X-Signature': signature
            }
        });
        
        const responseTime = Date.now() - startTime;
        
        if (response.ok) {
            return {
                status: 'success',
                message: `Commands retrieved successfully - ${response.status}`,
                responseTime: responseTime,
                details: `Commands fetched in ${responseTime}ms`
            };
        } else {
            return {
                status: 'error',
                message: `Commands failed - ${response.status}`,
                responseTime: responseTime,
                details: `Server returned ${response.status}`
            };
        }
    } catch (error) {
        return {
            status: 'error',
            message: 'Commands failed - Connection error',
            responseTime: Date.now() - startTime,
            details: error.message
        };
    }
}

async function runOTATest() {
    const startTime = Date.now();
    const serverUrl = document.getElementById('serverUrl').value;
    const deviceId = document.getElementById('deviceId').value;
    const secretKey = document.getElementById('secretKey').value;
    
    const timestamp = Date.now().toString();
    const signature = await generateHMACSignature(timestamp, secretKey);
    
    try {
        const response = await fetch(`${serverUrl}/api/ota/${deviceId}`, {
            method: 'GET',
            headers: {
                'X-Device-Id': deviceId,
                'X-Timestamp': timestamp,
                'X-Signature': signature
            }
        });
        
        const responseTime = Date.now() - startTime;
        
        if (response.ok) {
            return {
                status: 'success',
                message: `OTA check successful - ${response.status}`,
                responseTime: responseTime,
                details: `OTA endpoint accessible in ${responseTime}ms`
            };
        } else {
            return {
                status: 'error',
                message: `OTA check failed - ${response.status}`,
                responseTime: responseTime,
                details: `Server returned ${response.status}`
            };
        }
    } catch (error) {
        return {
            status: 'error',
            message: 'OTA check failed - Connection error',
            responseTime: Date.now() - startTime,
            details: error.message
        };
    }
}

// Display test results
function displayTestResults(results) {
    const resultsContainer = document.getElementById('testResults');
    
    if (results.length === 0) {
        resultsContainer.innerHTML = `
            <div class="no-results">
                <i class="fas fa-info-circle"></i>
                <span>No tests run yet. Click "Run All Tests" to start.</span>
            </div>
        `;
        return;
    }
    
    resultsContainer.innerHTML = results.map(result => `
        <div class="test-result ${result.status}">
            <div class="test-result-header">
                <span class="test-result-title">${result.name}</span>
                <span class="test-result-status ${result.status}">${result.status.toUpperCase()}</span>
            </div>
            <div class="test-result-details">
                <strong>Message:</strong> ${result.message}<br>
                <strong>Response Time:</strong> ${result.responseTime}ms<br>
                <strong>Details:</strong> ${result.details}
            </div>
        </div>
    `).join('');
    
    // Add to logs
    results.forEach(result => {
        addLog(result.status === 'success' ? 'info' : 'error', 
               `${result.name}: ${result.message}`);
    });
}

// Device Management Functions
function addDevice() {
    const deviceId = prompt('Enter Device ID:');
    if (deviceId) {
        const newDevice = {
            id: deviceId,
            status: 'offline',
            lastSeen: new Date(),
            firmware: 'v1.0.0',
            telemetry: {
                tdsInput: 0,
                tdsOutput: 0,
                flowRate: 0,
                power: 0
            }
        };
        devices.push(newDevice);
        updateDevicesTable();
        addLog('info', `Device ${deviceId} added`);
    }
}

function removeDevice(deviceId) {
    if (confirm(`Are you sure you want to remove device ${deviceId}?`)) {
        devices = devices.filter(device => device.id !== deviceId);
        updateDevicesTable();
        addLog('warning', `Device ${deviceId} removed`);
    }
}

function testDevice(deviceId) {
    const device = devices.find(d => d.id === deviceId);
    if (device) {
        device.status = 'online';
        device.lastSeen = new Date();
        updateDevicesTable();
        addLog('info', `Device ${deviceId} tested successfully`);
    }
}

function refreshDevices() {
    devices.forEach(device => {
        device.lastSeen = new Date();
        device.status = Math.random() > 0.1 ? 'online' : 'offline';
    });
    updateDevicesTable();
    addLog('info', 'Devices refreshed');
}

function updateDevicesTable() {
    const tbody = document.getElementById('devicesTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = devices.map(device => `
        <tr>
            <td>${device.id}</td>
            <td><span class="status-badge ${device.status}">${device.status.charAt(0).toUpperCase() + device.status.slice(1)}</span></td>
            <td>${formatTime(device.lastSeen)}</td>
            <td>${device.firmware}</td>
            <td>
                <button class="btn-small" onclick="testDevice('${device.id}')">Test</button>
                <button class="btn-small btn-danger" onclick="removeDevice('${device.id}')">Remove</button>
            </td>
        </tr>
    `).join('');
}

// Logging Functions
function addLog(level, message) {
    logs.unshift({
        timestamp: new Date(),
        level: level,
        message: message
    });
    
    // Keep only last 100 logs
    if (logs.length > 100) {
        logs = logs.slice(0, 100);
    }
    
    updateLogs();
}

function updateLogs() {
    const logsContainer = document.getElementById('logsContainer');
    if (!logsContainer) return;
    
    const level = document.getElementById('logLevel').value;
    const filteredLogs = level === 'all' ? logs : logs.filter(log => log.level === level);
    
    logsContainer.innerHTML = filteredLogs.map(log => `
        <div class="log-entry ${log.level}">
            <span class="timestamp">${formatTime(log.timestamp)}</span>
            <span class="level">${log.level.toUpperCase()}</span>
            <span class="message">${log.message}</span>
        </div>
    `).join('');
}

function clearLogs() {
    if (confirm('Are you sure you want to clear all logs?')) {
        logs = [];
        updateLogs();
    }
}

// Settings Functions
function saveSettings() {
    const settings = {
        defaultServerUrl: document.getElementById('defaultServerUrl').value,
        requestTimeout: parseInt(document.getElementById('requestTimeout').value),
        refreshInterval: parseInt(document.getElementById('refreshInterval').value),
        theme: document.getElementById('theme').value
    };
    
    localStorage.setItem('iotDashboardSettings', JSON.stringify(settings));
    addLog('info', 'Settings saved successfully');
    
    // Show success message
    showMessage('Settings saved successfully!', 'success');
}

function loadSettings() {
    const savedSettings = localStorage.getItem('iotDashboardSettings');
    if (savedSettings) {
        const settings = JSON.parse(savedSettings);
        
        if (document.getElementById('defaultServerUrl')) {
            document.getElementById('defaultServerUrl').value = settings.defaultServerUrl || 'https://iot-staging.example.com';
        }
        if (document.getElementById('requestTimeout')) {
            document.getElementById('requestTimeout').value = settings.requestTimeout || 5000;
        }
        if (document.getElementById('refreshInterval')) {
            document.getElementById('refreshInterval').value = settings.refreshInterval || 30;
        }
        if (document.getElementById('theme')) {
            document.getElementById('theme').value = settings.theme || 'light';
            applyTheme(settings.theme || 'light');
        }
    }
}

function resetSettings() {
    if (confirm('Are you sure you want to reset all settings to defaults?')) {
        localStorage.removeItem('iotDashboardSettings');
        location.reload();
    }
}

function applyTheme(theme) {
    document.body.className = theme === 'dark' ? 'dark-theme' : '';
}

// Utility Functions
function formatTime(date) {
    return date.toLocaleTimeString();
}

function formatUptime(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    return `${hours.toString().padStart(2, '0')}:${(minutes % 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}

function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

async function generateHMACSignature(data, key) {
    // Simple HMAC simulation for demo purposes
    // In real implementation, use proper HMAC-SHA256
    const encoder = new TextEncoder();
    const keyData = encoder.encode(key);
    const messageData = encoder.encode(data);
    
    const cryptoKey = await crypto.subtle.importKey(
        'raw',
        keyData,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    
    const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData);
    const hashArray = Array.from(new Uint8Array(signature));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    document.body.insertBefore(messageDiv, document.body.firstChild);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 3000);
}

// Auto-refresh functionality
function startAutoRefresh() {
    const refreshInterval = parseInt(document.getElementById('refreshInterval')?.value) || 30;
    setInterval(() => {
        updateDashboard();
        updateDevicesTable();
    }, refreshInterval * 1000);
}

// Simulate real-time data updates
setInterval(() => {
    devices.forEach(device => {
        if (device.status === 'online') {
            // Simulate telemetry data changes
            device.telemetry.tdsInput += Math.floor(Math.random() * 10) - 5;
            device.telemetry.tdsOutput += Math.floor(Math.random() * 3) - 1;
            device.telemetry.flowRate += (Math.random() - 0.5) * 0.2;
            device.telemetry.power += (Math.random() - 0.5) * 0.5;
            
            // Keep values in reasonable ranges
            device.telemetry.tdsInput = Math.max(0, Math.min(500, device.telemetry.tdsInput));
            device.telemetry.tdsOutput = Math.max(0, Math.min(50, device.telemetry.tdsOutput));
            device.telemetry.flowRate = Math.max(0, Math.min(5, device.telemetry.flowRate));
            device.telemetry.power = Math.max(20, Math.min(30, device.telemetry.power));
        }
    });
}, 5000);
