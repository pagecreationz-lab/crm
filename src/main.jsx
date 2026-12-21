import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

function PwaControls() {
  const [installEvent, setInstallEvent] = useState(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    const offerInstall = event => {
      event.preventDefault();
      setInstallEvent(event);
    };
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('beforeinstallprompt', offerInstall);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);

    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register('/sw.js').then(registration => {
        if (registration.waiting) setUpdateReady(true);
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) setUpdateReady(true);
          });
        });
      }).catch(error => console.warn('Service worker registration failed', error));
      navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload());
    } else if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => registrations.forEach(registration => registration.unregister()));
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', offerInstall);
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  }

  async function update() {
    const registration = await navigator.serviceWorker?.getRegistration();
    registration?.waiting?.postMessage({ type: 'SKIP_WAITING' });
  }

  return <>
    {!online && <div className="pwa-offline" role="status">You are offline. Saved screens remain available; live CRM data will reconnect automatically.</div>}
    <div className="pwa-actions" aria-label="Application controls">
      {installEvent && <button type="button" onClick={install}>Install app</button>}
      {updateReady && <button type="button" onClick={update}>Update available</button>}
    </div>
  </>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /><PwaControls /></React.StrictMode>);
