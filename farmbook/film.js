'use strict';
(() => {
  const formats = ['portrait','landscape'];
  const mediaBase = location.hostname === 'appassets.androidplatform.net'
    ? 'https://uddr1-farmbook.web.app/media/'
    : new URL('../media/', document.baseURI).href;

  function open(openDialog, playOnOpen, returnTo) {
    const initialFormat = matchMedia('(orientation: portrait)').matches ? 'portrait' : 'landscape';
    const dialog = openDialog('From harvest to pickup',
      '<div class="film-formats" role="group" aria-label="Video format">' +
      formats.map(format => '<button type="button" data-film-format="'+format+'">'+format[0].toUpperCase()+format.slice(1)+'</button>').join('') +
      '</div><video class="film-player" controls playsinline preload="none" crossorigin="anonymous" aria-label="Farmbook feature tour">' +
      '<track kind="captions" srclang="en" label="English"></video>' +
      '<p role="status" class="film-status" hidden></p><details class="film-summary"><summary>Read the tour</summary>' +
      '<p>Farmers can post a harvest and compare dated farmgate prices. Buyers can request a crop, quantity and budget. Retail Place shows offers in small quantities and where to pick them up.</p>' +
      '<p>Sellers can offer inputs or rent out machinery. Investors and growers can discuss funding terms. Open Tulong sa deal to check the numbers and edit a question before sending it in Tawaran.</p>' +
      '<p>Advisory links to government sources. Register to keep your listings and messages across the web app and Android.</p></details>',
      'film-dialog', () => {
        video.pause();
        video.removeAttribute('src');
        video.load();
        returnTo?.();
      });
    const video = dialog.querySelector('video');
    video.querySelector('track').src = mediaBase+'farmbook-features.vtt';
    const status = dialog.querySelector('.film-status');
    const buttons = [...dialog.querySelectorAll('[data-film-format]')];
    let selected;

    function select(format, play) {
      if (selected === format) return;
      const position = video.currentTime || 0;
      selected = format;
      dialog.dataset.orientation = format;
      for (const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.filmFormat === format));
      status.hidden = true;
      video.pause();
      video.poster = 'assets/features-'+format+'.webp';
      video.onloadedmetadata = () => {
        if (position && Number.isFinite(video.duration)) video.currentTime = Math.min(position,video.duration);
      };
      video.src = mediaBase+'farmbook-features-'+format+'.mp4';
      if (play) video.play().catch(() => { /* Native controls remain available when autoplay is disabled. */ });
    }
    video.onerror = () => {
      if (!dialog.open) return;
      status.hidden = false;
      status.textContent = 'Video unavailable. Check your connection and reopen the tour, or read it below.';
    };
    for (const button of buttons) button.onclick = () => select(button.dataset.filmFormat,!video.paused && !video.ended);
    select(initialFormat,playOnOpen);
  }
  window.FarmbookFilm = {open};
})();
