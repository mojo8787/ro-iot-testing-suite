# 🚀 Quick Installation Guide

## Step 1: Install Postman
1. Download Postman from: https://www.postman.com/downloads/
2. Install and create a free account

## Step 2: Import Testing Suite
1. Open Postman
2. Click "Import" button
3. Select `postman/collections/ro_iot_http_test.postman_collection_production.json`
4. Click "Import"

## Step 3: Import Environment
1. Click "Import" button again
2. Select `postman/environments/ro_iot_staging_env_enhanced.postman_environment.json`
3. Click "Import"

## Step 4: Configure Environment
1. Click on the environment dropdown (top right)
2. Select "RO IoT Staging Environment Enhanced"
3. Click the eye icon to edit variables
4. Update these values:
   - `base_url`: Your staging server URL
   - `device_id`: Your test device ID
   - `secret_hex`: Your device secret key

## Step 5: Run Tests
1. Select the "RO IoT HTTP Test Collection"
2. Click "Run" button
3. Select all requests
4. Click "Run RO IoT HTTP Test Collection"

## ✅ Success Indicators
- All tests should show green checkmarks
- Response times under 5000ms
- Status codes should be 200 (or expected values)

## 📞 Need Help?
Contact: Dr. ALMotasem Bellah Younis, PhD  
Email: motasem.youniss@gmail.com
