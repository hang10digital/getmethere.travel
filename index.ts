// App entry. The stale-deploy reload goes in first, before Expo Router loads any page code
// (see src/lib/chunk-reload.ts), then the app itself.
import './src/lib/chunk-reload-install';
import 'expo-router/entry';
