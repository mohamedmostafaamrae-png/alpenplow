import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.maauditing.alpenplow',
  appName: 'Alpenplow',
  webDir: 'dist',
  backgroundColor: '#0f1724',
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#0f1724',
      showSpinner: false,
    },
  },
};

export default config;
