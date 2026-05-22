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
};

export default config;
