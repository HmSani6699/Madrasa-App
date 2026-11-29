import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

export const initMobileApp = () => {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  // 1. Configure Status Bar
  try {
    StatusBar.setStyle({ style: Style.Dark });
    StatusBar.setBackgroundColor({ color: '#022c22' });
  } catch (err) {
    console.warn('StatusBar config error:', err);
  }

  // 2. Hide Splash Screen after initial load
  try {
    SplashScreen.hide();
  } catch (err) {
    console.warn('SplashScreen hide error:', err);
  }

  // 3. Android Hardware Back Button Handler
  try {
    App.addListener('backButton', ({ canGoBack }) => {
      const pathname = window.location.pathname;

      // Root screens where back button should minimize or exit app
      const rootRoutes = [
        '/',
        '/login',
        '/portal',
        '/super-admin',
        '/admin',
        '/teacher',
        '/teachers',
        '/talimat',
        '/accounting',
        '/student',
        '/student/dashboard',
        '/students',
        '/guardian',
        '/staff',
      ];

      if (rootRoutes.includes(pathname)) {
        App.exitApp();
      } else if (canGoBack) {
        window.history.back();
      } else {
        App.exitApp();
      }
    });
  } catch (err) {
    console.warn('BackButton listener error:', err);
  }
};
