import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.veritra.app",
  appName: "Veritra",
  webDir: "apps/frontend/dist",
  bundledWebRuntime: false,
  server: {
    androidScheme: "https",
    cleartext: true
  },
  android: {
    allowMixedContent: true
  }
};

export default config;
