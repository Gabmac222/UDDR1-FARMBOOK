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
    let status = 'connecting', reason = '';
    const report = (state = status, error = reason) => {
      status = state;
      reason = error;
      callbacks.onState?.({mode:status, uid:shared?.uid() || '', account:shared?.account() || null, error:reason});
    };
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
      shared = await window.createFarmbookSession(config, mode === 'emulator', {...callbacks, onAccount: () => { if (shared) report(); }}, () => report('error', 'Could not read shared data. Check the connection and database permissions.'));
      report('online', '');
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
    register: (email,password,profile) => requireSession().register(email,password,profile),
    signIn: (email,password) => requireSession().signIn(email,password),
    logout: () => requireSession().logout(),
    sendVerification: () => requireSession().sendVerification(),
    refreshVerification: () => requireSession().refreshVerification(),
    resetPassword: email => requireSession().resetPassword(email),
    saveProfile: profile => requireSession().saveProfile(profile),
    createListing: (item, photoDataUrl) => requireSession().createListing(item, photoDataUrl),
    readListingPhoto: id => requireSession().readListingPhoto(id),
    setAvailability: (item, available) => requireSession().setAvailability(item, available),
    openThread: (item, buyerName) => requireSession().openThread(item, buyerName),
    watchMessages: (id, onMessages, onError) => requireSession().watchMessages(id, onMessages, onError),
    sendMessage: (id, text) => requireSession().sendMessage(id, text)
  };
})();
