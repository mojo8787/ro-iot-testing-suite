# RO IoT Control Board - Enhanced Test Execution Guide

## 📋 Pre-Test Checklist

### Environment Setup
- [ ] Import enhanced Postman collection: `ro_iot_http_test.postman_collection_enhanced.json`
- [ ] Import enhanced environment: `ro_iot_staging_env_enhanced.postman_environment.json`
- [ ] Update `base_url` with actual staging server URL
- [ ] Update `device_id` and `secret_hex` with real device credentials
- [ ] Verify all environment variables are properly set

### Device Preparation
- [ ] Device firmware supports HMAC-SHA256 authentication
- [ ] Device has unique `device_id` and `secret` configured
- [ ] APN settings configured for cellular connectivity
- [ ] Device is powered on and connected to network
- [ ] SIM card has sufficient data allowance

## 🚀 Test Execution Steps

### Phase 1: Connectivity Validation (15 minutes)
1. **Ping Test**
   - Run "Ping" request 3 times
   - Verify response time < 3000ms
   - Check server timestamp accuracy

2. **Authentication Test**
   - Verify HMAC signature generation
   - Test with invalid signature (should return 401)
   - Test with expired timestamp (should return 401)

### Phase 2: Telemetry Testing (20 minutes)
1. **Basic Telemetry**
   - Send telemetry with `status: "idle"`
   - Verify response contains `{"ok": true}`
   - Check response time < 5000ms

2. **Production Mode Telemetry**
   - Send telemetry with `status: "produce"`
   - Verify flow counters increment
   - Check TDS values are within expected ranges

3. **Alarm State Telemetry**
   - Send telemetry with alarms array
   - Verify alarm data is properly formatted
   - Test multiple alarm conditions

### Phase 3: Command Testing (20 minutes)
1. **Command Retrieval**
   - Poll commands endpoint every 60 seconds
   - Verify empty commands array when no commands
   - Test with different `since` timestamps

2. **Command Execution**
   - Send test commands from server
   - Verify device receives commands
   - Test command acknowledgment

3. **Command Types**
   - Test `flush` command with duration
   - Test `set_quota` command
   - Test `lock`/`unlock` commands

### Phase 4: Offline Behavior (15 minutes)
1. **Network Disconnection**
   - Disconnect device from network
   - Continue device operation for 5 minutes
   - Verify local data buffering

2. **Reconnection**
   - Reconnect device to network
   - Verify buffered data upload
   - Check message deduplication

### Phase 5: OTA Testing (10 minutes)
1. **OTA Check**
   - Query latest firmware version
   - Verify response contains download URL
   - Check SHA-256 hash validation

2. **Firmware Update**
   - Test firmware download
   - Verify hash validation
   - Test rollback capability

## 📊 Success Criteria

### Performance Metrics
- **Response Time**: < 5000ms for all endpoints
- **Packet Loss**: < 1% during continuous operation
- **Command RTT**: ≤ 60 seconds end-to-end
- **OTA Success**: 100% successful updates

### Functional Requirements
- [ ] All API endpoints respond correctly
- [ ] HMAC authentication works properly
- [ ] Telemetry data is accurate and timely
- [ ] Commands are received and acknowledged
- [ ] Offline buffering and upload works
- [ ] OTA updates complete successfully
- [ ] Quota lock/unlock functions properly

## 🔧 Troubleshooting Guide

### Common Issues

**1. Authentication Failures**
- Check `secret_hex` is correct (64 hex characters)
- Verify timestamp is within 5-minute window
- Ensure signature includes timestamp + body

**2. Network Connectivity**
- Verify APN settings
- Check cellular signal strength
- Test with different network conditions

**3. Command Timeouts**
- Increase polling frequency
- Check server command queue
- Verify device is actively polling

**4. OTA Failures**
- Check firmware file integrity
- Verify SHA-256 hash matches
- Test with smaller firmware files first

## 📝 Test Results Template

```
Test Session: [Date/Time]
Device ID: [device_id]
Firmware Version: [version]
Network: [LTE/3G/WiFi]

Results:
- Ping: ✅/❌ (avg response time: Xms)
- Telemetry: ✅/❌ (packet loss: X%)
- Commands: ✅/❌ (avg RTT: Xs)
- Offline: ✅/❌ (buffer size: X messages)
- OTA: ✅/❌ (update time: Xs)
- Quota Lock: ✅/❌

Issues Found:
- [List any issues encountered]

Recommendations:
- [List any recommendations for improvement]
```

## 🎯 Next Steps

After successful testing:
1. Document all test results
2. Share results with Chinese manufacturer
3. Schedule production deployment
4. Plan monitoring and maintenance procedures
5. Prepare for scale testing (10+ devices)

---

**Note**: This enhanced test suite includes comprehensive error handling, detailed logging, and automated validation to ensure reliable IoT device integration testing.
