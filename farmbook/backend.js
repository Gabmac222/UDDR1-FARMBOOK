(() => {
  'use strict';
  let shared;
  let startup;
  const cloudConfigured = () => Boolean(window.FarmbookFirebaseConfig?.projectId && window.FarmbookFirebaseConfig?.apiKey);
  function connection() {
    try {
      const saved = localStorage.getItem('farmbook.connection');
      if (['device', 'emulator', 'cloud'].includes(saved)) return saved;
    } catch { /* Restricted storage can still use the default mode. */ }
    return cloudConfigured() ? 'cloud' : 'device';
  }
  async function start(callbacks) {
    const mode = connection();
    const report = (state, error = '') => callbacks.onState?.({mode: state, uid: shared?.uid() || '', error});
    if (mode === 'device') { report('local'); return; }
    report('connecting');
    try {
      if (mode === 'cloud' && !cloudConfigured()) throw new Error('Missing cloud configuration');
      if (!startup) {
        startup = new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'firebase-shared.js';
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }
      await startup;
      const config = mode === 'emulator' ? {
        projectId: 'demo-farmbook', appId: 'farmbook-emulator', apiKey: 'demo-farmbook-emulator-key'
      } : window.FarmbookFirebaseConfig;
      shared = await window.createFarmbookSession(config, mode === 'emulator', callbacks, () => report('error', 'Could not read shared data. Check the connection and database permissions.'));
      report('online');
    } catch {
      report('error', mode === 'emulator'
        ? 'Local testing server unavailable. Check Firebase emulators and both USB port connections.'
        : 'Could not connect to Firebase. Check your connection and shared database setup.');
    }
  }
  function requireSession() {
    if (!shared) throw new Error('Connect to the shared market first.');
    return shared;
  }
  window.FarmbookBackend = {
    start, cloudConfigured, uid: () => shared?.uid() || '',
    createListing: item => requireSession().createListing(item),
    setAvailability: (item, available) => requireSession().setAvailability(item, available),
    openThread: (item, buyerName) => requireSession().openThread(item, buyerName),
    watchMessages: (id, onMessages, onError) => requireSession().watchMessages(id, onMessages, onError),
    sendMessage: (id, text) => requireSession().sendMessage(id, text)
  };
})();
