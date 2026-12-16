import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import './index.css';

declare global {
  interface Window {
    __deferredPwaPrompt?: Event | null;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__deferredPwaPrompt = e;
  });

  if (Capacitor.isNativePlatform()) {
    // Android app: assets ship inside the APK, so no service worker is needed.
    // Hide the status bar for a full-screen game experience.
    StatusBar.hide().catch(() => {});
  } else {
    try {
      registerSW({ immediate: true });
    } catch {
      // Ignore registration errors in restricted preview contexts
    }
  }
}

createRoot(document.getElementById('root')!).render(<App />);
