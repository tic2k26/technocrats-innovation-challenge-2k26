# SHEild AI - Women Safety App

## 🎯 Project Overview
SHEild AI is a React Native women safety app with real-time geolocation tracking capabilities built for Android using React Native 0.72.6.

## ✅ Features Implemented
- **Real-time Location Tracking**: Get current GPS coordinates with high accuracy
- **Background Location Support**: Continuous tracking even when app is in background
- **Permission Handling**: Runtime permission requests for foreground and background location
- **Clean UI Display**: Shows latitude, longitude, accuracy, altitude, and speed
- **Error Handling**: Comprehensive error handling for all edge cases

## 🛠️ Technical Stack
- **React Native**: 0.72.6 (Stable)
- **Java**: 17
- **Node.js**: 20.20.2
- **Dependencies**:
  - `react-native-geolocation-service@5.3.1`
  - `react-native-permissions@3.8.4`

## 📱 App Features

### Location Display
- Latitude (6 decimal places)
- Longitude (6 decimal places)  
- Accuracy in meters
- Altitude in meters
- Speed in m/s

### Permission Management
- Automatic permission checking on app start
- Runtime permission requests
- Background location permission (Android)
- Clear permission status display

### Tracking Controls
- **Get Current Location**: One-time location fetch
- **Start/Stop Tracking**: Continuous real-time tracking
- **Background Support**: Tracking continues when app is backgrounded

## 🧪 Testing Instructions

### Prerequisites
1. **Physical Android Device** (emulators may have limited GPS)
2. **Location Services Enabled** on device
3. **Internet Connection** for initial setup

### Step-by-Step Testing

#### 1. First Launch
- Open the app
- You should see "SHEild AI" title and "Women Safety App" subtitle
- Status should show "Permission: unknown"

#### 2. Permission Request
- Tap "Request Location Permission"
- Grant "Allow all the time" for full functionality
- Grant "Allow while using app" for basic functionality
- Confirm permission status changes to "granted"

#### 3. Location Testing
- Tap "Get Current Location"
- Confirm location popup shows coordinates
- Verify location data appears in the app
- Check that all fields (lat, lng, accuracy, altitude, speed) are populated

#### 4. Real-time Tracking
- Tap "Start Tracking"
- Verify status changes to "Tracking: Active"
- Move around to see location updates
- Tap "Stop Tracking" to end tracking

#### 5. Background Testing
- Start tracking
- Put app in background
- Return to app after a few minutes
- Verify location has updated during background time

## 🚨 Error Handling Tests

### Permission Denied
- Deny location permission
- Verify appropriate error message
- Test app behavior without permissions

### GPS Disabled
- Turn off device GPS/location services
- Try to get location
- Verify "Location services disabled" error message

### Network Issues
- Test without internet (should still work with GPS)
- Verify app handles network connectivity gracefully

## 📁 Project Structure
```
SHEildAI/
├── App.tsx                    # Main app component with geolocation
├── android/
│   ├── app/
│   │   └── src/main/
│   │       └── AndroidManifest.xml  # Location permissions configured
│   └── local.properties       # Android SDK path
├── package.json              # Dependencies
└── README.md                 # This file
```

## 🔧 Configuration Details

### Android Permissions Added
```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
```

### Key Implementation Features
- **High Accuracy Mode**: GPS + WiFi + Cellular for best accuracy
- **Update Frequency**: Every 5 seconds (continuous), 10-meter distance filter
- **Timeout Protection**: 15-second timeout for location requests
- **Memory Management**: Proper cleanup of location watchers
- **User Feedback**: Clear alerts for all actions and errors

## 🎨 UI Design
- **Modern Card-Based Layout**: Clean, professional interface
- **Color-Coded Actions**: 
  - Orange: Permission requests
  - Blue: Location actions
  - Green: Start tracking
  - Red: Stop tracking
- **Real-time Updates**: Live location data display
- **Status Indicators**: Clear permission and tracking status

## 🚀 Build & Run Commands

### Development
```bash
cd SHEildAI
npm install
npm run android  # For Android
```

### Production Build
```bash
cd SHEildAI
npx react-native build-android --mode=release
```

## 📋 Troubleshooting

### Common Issues & Solutions

#### "SDK location not found"
- Ensure `android/local.properties` points to correct Android SDK path
- Verify ANDROID_HOME environment variable is set

#### "Location permission denied"
- Check device settings > Apps > SHEild AI > Permissions
- Grant "Allow all the time" for background tracking

#### "Location services disabled"
- Enable GPS/location services in device settings
- Ensure high accuracy mode is selected

#### Build errors
- Verify Java 17 is being used
- Clean build: `cd android && ./gradlew clean`
- Reinstall dependencies: `npm install`

## 🔒 Security & Privacy
- No location data is transmitted or stored externally
- All location processing happens on-device
- User has full control over when tracking is active
- Clear permission requests and status indicators

## 🎯 Ready for Extension
This geolocation foundation is ready for extending into:
- SOS emergency systems
- Location sharing with trusted contacts
- Safe route navigation
- Location-based alerts
- Emergency service integration

## 📞 Support
For issues or questions about the geolocation implementation, refer to the error handling in the app or check the console logs for detailed error information.
