# Quick Start Guide

Get the MyApp running on your machine in minutes.

## Prerequisites

- Node.js 18+
- npm or yarn
- Android Studio (for Android)
- Xcode 14+ (for iOS, macOS only)
- React Native CLI: `npm install -g react-native`

### iOS-Specific Prerequisites (macOS only)

1. **Xcode Command Line Tools**:

   ```bash
   xcode-select --install
   ```

2. **CocoaPods** (dependency manager for iOS):

   ```bash
   sudo gem install cocoapods
   # or using Homebrew:
   brew install cocoapods
   ```

3. **iOS Simulator**: Open Xcode > Preferences > Components > Download iOS Simulator

## Installation

```bash
# Clone and install
git clone <repo-url>
cd MyApp
npm install

# iOS only: install pods
cd ios && pod install && cd ..
```

## Running the App

### Option 1: Automated (Windows)

```powershell
# This script handles everything: emulator, Metro, build
.\scripts\launch-android-complete.ps1
```

### Option 2: Manual

```bash
# Terminal 1: Start Metro bundler
npm start

# Terminal 2: Run on device/emulator
npm run android   # For Android
npm run ios       # For iOS
```

## Environment Setup

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` with your configuration (API keys, etc.).

## Verify Installation

```bash
# Run tests
npm test

# Check types
npm run type-check

# Check linting
npm run lint
```

## Common Issues

### Android: "Device is OFFLINE"

```bash
adb kill-server
adb start-server
```

### Android: Build fails

```bash
cd android && ./gradlew clean && cd ..
npm run android
```

### Metro: Port 8081 in use

```bash
npx react-native start --reset-cache --port 8082
```

### iOS: Pod issues

```bash
cd ios
rm -rf Pods Podfile.lock
pod install --repo-update
cd ..
```

### iOS: CocoaPods not installed

```bash
# Install CocoaPods
sudo gem install cocoapods
# or with Homebrew
brew install cocoapods

# Setup the pod repository
pod setup
```

### iOS: Xcode build fails with signing errors

1. Open `ios/MyApp.xcworkspace` in Xcode
2. Select the MyApp target
3. Go to "Signing & Capabilities" tab
4. Select your development team or disable signing for debug builds

## Next Steps

- Read [CODING_STANDARDS.md](../development/CODING_STANDARDS.md) for code style
- Read [TESTING.md](../development/TESTING.md) for testing practices
- Check [PRODUCT_VISION.md](../architecture/PRODUCT_VISION.md) for feature context
