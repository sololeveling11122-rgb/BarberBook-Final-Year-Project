## Installation and Setup

### Backend
1. Open the backend folder.
2. Run npm install.
3. Copy .env.example to .env.
4. Add your own MongoDB URI and JWT secret.
5. Run ollama pull gemma3:1b.
6. Ensure Ollama is running.
7. Run node server.js.

### React Native
1. Open the react-native folder.
2. Run npm install.
3. Start the Android emulator.
4. Run npx expo start.
5. Press a to launch the application.

### Flutter
1. Open the flutter folder.
2. Run flutter pub get.
3. Start the Android emulator.
4. Run flutter run.

### Backend Connection
Both applications use the same backend on port 5000.
The Android emulator connects through 10.0.2.2:5000.

### Release Builds
Local Android SDK configuration and signing keys
must be configured separately.

### Limitations
The applications are academic prototypes.
Local HTTP communication is used for testing.
A fresh installation from this repository has
not yet been verified.