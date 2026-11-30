// Capacitor configuration for packaging arxivLab Mobile as a native Android APK
const config = {
  appId: 'com.arxivlab.mobile',
  appName: 'arxivLab',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    allowMixedContent: false,
    backgroundColor: '#0F172A',
    buildOptions: {
      releaseType: 'APK',
    },
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
