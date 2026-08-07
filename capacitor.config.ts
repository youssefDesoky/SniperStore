import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sniperplaystation.app',
  appName: 'Sniper PlayStation',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_joystick',
      iconColor: '#ffffff'
    }
  }
};

export default config;
