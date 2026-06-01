import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.minadiction.game',
  appName: 'MINADICTION',
  webDir: 'build',
  android: {
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
    // For testing the live backend without rebuilding the bundle, you can set:
    // url: 'https://mineral-tycoon.preview.emergentagent.com',
    // cleartext: false,
  },
  plugins: {
    // @codetrix-studio/capacitor-google-auth — used for native Google Sign-In
    // on Android. serverClientId MUST be the OAuth 2.0 *Web* client ID from
    // the Firebase project (Google Cloud Console → APIs & Services → Credentials).
    GoogleAuth: {
      scopes: ['profile', 'email'],
      serverClientId: '925395341943-se90tl5urbdc4j47h8b0uavb7atueopm.apps.googleusercontent.com',
      forceCodeForRefreshToken: false,
    },
  },
};

export default config;
