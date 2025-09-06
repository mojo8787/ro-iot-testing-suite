# 🌐 RO IoT Control Board Testing Dashboard

A professional web-based dashboard for testing and monitoring RO IoT Control Board systems.

## 🚀 Features

### 📊 **Real-time Dashboard**
- System status monitoring
- Live telemetry data display
- Alarm management
- Water production statistics
- Uptime tracking

### 🧪 **API Testing Suite**
- Ping connectivity tests
- Telemetry data transmission
- Commands testing
- OTA firmware checks
- HMAC-SHA256 authentication
- Real-time test results

### 🔧 **Device Management**
- Add/remove devices
- Device status monitoring
- Firmware version tracking
- Individual device testing

### 📝 **System Logs**
- Real-time logging
- Log level filtering
- Error tracking
- System events

### ⚙️ **Settings & Configuration**
- Server URL configuration
- Request timeout settings
- Auto-refresh intervals
- Theme selection (Light/Dark)
- Persistent settings storage

## 🛠️ **Installation & Usage**

### **Quick Start**
1. Open `index.html` in your web browser
2. Navigate to the **Testing** tab
3. Configure your server URL and device credentials
4. Click **"Run All Tests"** to start testing

### **File Structure**
```
frontend/
├── index.html          # Main dashboard page
├── styles.css          # Professional styling
├── script.js           # Dashboard functionality
└── README.md           # This file
```

## 🎯 **Testing Configuration**

### **Required Settings**
- **Server URL**: Your IoT server endpoint (e.g., `https://iot-staging.example.com`)
- **Device ID**: Unique device identifier (e.g., `dev-001`)
- **Secret Key**: HMAC-SHA256 secret for authentication

### **Test Types**
1. **Ping Test**: Basic connectivity check
2. **Telemetry Test**: Data transmission with HMAC signature
3. **Commands Test**: Command retrieval testing
4. **OTA Test**: Firmware update endpoint check

## 🔐 **Security Features**

- **HMAC-SHA256 Authentication**: Secure message signing
- **Timestamp Validation**: Prevents replay attacks
- **Device ID Verification**: Unique device identification
- **TLS Support**: Secure communication

## 📱 **Responsive Design**

- **Mobile-friendly**: Works on all device sizes
- **Professional UI**: Modern, clean interface
- **Real-time Updates**: Live data refresh
- **Intuitive Navigation**: Easy-to-use tabs

## 👨‍💼 **Professional Information**

- **Developer**: Dr. ALMotasem Bellah Younis, PhD
- **Company**: Natural Power Jordan
- **Email**: motasem.youniss@gmail.com
- **Specialization**: Water Treatment Solutions
- **License**: MIT License

## 🔧 **Technical Details**

### **Technologies Used**
- **HTML5**: Semantic markup
- **CSS3**: Modern styling with gradients and animations
- **JavaScript ES6+**: Modern JavaScript features
- **Web Crypto API**: HMAC-SHA256 implementation
- **Font Awesome**: Professional icons
- **Local Storage**: Settings persistence

### **Browser Compatibility**
- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## 📊 **Dashboard Sections**

### **1. Dashboard Tab**
- System status overview
- Real-time telemetry data
- Active alarms display
- Water production statistics

### **2. Testing Tab**
- API testing interface
- Test configuration
- Real-time results
- Performance metrics

### **3. Devices Tab**
- Device management
- Status monitoring
- Firmware tracking
- Individual testing

### **4. Logs Tab**
- System event logging
- Error tracking
- Log filtering
- Real-time updates

### **5. Settings Tab**
- Configuration management
- Theme selection
- Auto-refresh settings
- About information

## 🚀 **Usage Examples**

### **Running Tests**
```javascript
// Run all tests
runAllTests();

// Run individual tests
runPingTest();
runTelemetryTest();
runCommandsTest();
```

### **Device Management**
```javascript
// Add new device
addDevice();

// Test specific device
testDevice('dev-001');

// Refresh device status
refreshDevices();
```

## 📈 **Performance Features**

- **Auto-refresh**: Configurable update intervals
- **Real-time Data**: Live telemetry updates
- **Efficient Rendering**: Optimized DOM updates
- **Memory Management**: Automatic log cleanup
- **Responsive Design**: Smooth animations

## 🔍 **Troubleshooting**

### **Common Issues**
1. **Tests Failing**: Check server URL and credentials
2. **No Data**: Verify device connectivity
3. **Slow Performance**: Adjust refresh intervals
4. **Display Issues**: Try different theme

### **Debug Mode**
- Check browser console for errors
- Review system logs
- Verify network connectivity
- Test with different servers

## 📞 **Support**

For technical support or questions:
- **Email**: motasem.youniss@gmail.com
- **Company**: Natural Power Jordan
- **Project**: RO IoT Control Board Testing Suite

---

**Ready for professional IoT testing and monitoring!** 🎯
