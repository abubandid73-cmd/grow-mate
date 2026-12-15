import type { CapacitorConfig } from '@capacitor/cli';

// `CAP_DEV=1 npx cap sync` for a phone talking to a local http backend; release builds keep
// the WebView https-only.
const isDev = process.env.CAP_DEV === '1';

const config: CapacitorConfig = {
  appId: 'uz.growmate.app',
  appName: 'Grow Mate',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: isDev,
  },
  // Until the page is drawn: the colour of the first screen, not white.
  backgroundColor: '#08090a',
  android: {
    // Lets the https://localhost WebView reach the local dev backend over http (dev only).
    allowMixedContent: isDev,
  },
  plugins: {
    FirebaseAuthentication: {
      skipNativeAuth: false,
      providers: ['google.com'],
    },
  },
};

export default config;
