# Environment Setup

## Required Tools

### All Platforms

- **Node.js** 18+ ([nodejs.org](https://nodejs.org))
- **npm** 9+ (comes with Node.js)
- **Git** ([git-scm.com](https://git-scm.com))
- **React Native CLI**: `npm install -g react-native`

### Android Development

1. **Java Development Kit (JDK) 17**

   ```bash
   # Check version
   java -version
   ```

2. **Android Studio**

   - Download from [developer.android.com](https://developer.android.com/studio)
   - Install Android SDK (API 34 recommended)
   - Create an Android Virtual Device (AVD)

3. **Environment Variables** (Windows)

   ```powershell
   # Add to user environment variables
   ANDROID_HOME = C:\Users\<user>\AppData\Local\Android\Sdk
   JAVA_HOME = C:\Program Files\Java\jdk-17

   # Add to PATH
   %ANDROID_HOME%\platform-tools
   %ANDROID_HOME%\emulator
   ```

### iOS Development (macOS only)

1. **Xcode** 15+ from App Store
2. **CocoaPods**
   ```bash
   sudo gem install cocoapods
   ```

## Environment Variables (.env)

Create a `.env` file from the example:

```bash
cp .env.example .env
```

### Required Variables

```ini
# App Configuration
APP_ENV=development

# API Configuration (if using backend)
API_URL=https://api.example.com
API_KEY=your_api_key_here

# Feature Flags
ENABLE_ANALYTICS=false
ENABLE_CRASH_REPORTING=false
```

### Security Notes

- Never commit `.env` to version control
- `.env` is already in `.gitignore`
- Use `.env.example` for documenting required variables
- For production, use secure secret management

## Verify Setup

### Check React Native Doctor

```bash
npx react-native doctor
```

This will identify any missing dependencies.

### Check Android Setup

```bash
# Check ADB
adb devices

# Start emulator
emulator -list-avds
emulator -avd <avd_name>
```

### Check iOS Setup (macOS)

```bash
# Check Xcode
xcodebuild -version

# Check simulators
xcrun simctl list devices
```

## IDE Setup

### VS Code (Recommended)

Install extensions:

- ESLint
- Prettier
- React Native Tools
- TypeScript and JavaScript Language Features

Settings (`.vscode/settings.json`):

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib"
}
```

### Android Studio

For native Android debugging:

1. Open `android/` folder in Android Studio
2. Let Gradle sync complete
3. Use for Java/Kotlin debugging only

### Xcode

For native iOS debugging:

1. Open `ios/MyApp.xcworkspace` in Xcode
2. Use for Swift/Objective-C debugging only

## Troubleshooting

### Node/npm Issues

```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Android Issues

```bash
# Clean Gradle cache
cd android && ./gradlew clean && cd ..

# Reset ADB
adb kill-server && adb start-server
```

### iOS Issues

```bash
# Clean pods
cd ios
rm -rf Pods Podfile.lock
pod install --repo-update
cd ..

# Clean Xcode build
xcodebuild clean
```

### Metro Issues

```bash
# Clear Metro cache
npx react-native start --reset-cache
```
