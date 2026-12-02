(() => {
  'use strict';

  let api;
  let dialog;
  const sessionData = new Map();
  const money = value => '₱' + Number(value).toLocaleString('en-PH', {maximumFractionDigits: 2});
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const symbols = {
    farmer: '<path d="M3 12h18M7 12l2-6 3 1 3-1 2 6M8 15a4 4 0 0 0 8 0"/>',
    buyer: '<path d="M4 9h16l-2 11H6L4 9Zm3 0 5-6 5 6M9 13v3m6-3v3"/>',
    seller: '<path d="M3 10l2-6h14l2 6M4 10v10h16V10M3 10c0 4 4 4 4 0 0 4 5 4 5 0 0 4 5 4 5 0 0 4 4 4 4 0M8 20v-5h5v5"/>',
    investor: '<path d="M3 19V5m0 14h18M6 15l5-5 3 2 6-7m-5 0h5v5"/>',
    crop: '<path d="M12 21V9m0 8c-5 0-8-3-8-8 5 0 8 3 8 8Zm0-4c0-5 3-8 8-8 0 5-3 8-8 8Zm0-4c-3-3-3-5 0-8 3 3 3 5 0 8Z"/>',
    tractor: '<circle cx="7" cy="16" r="4"/><circle cx="18" cy="18" r="2.5"/><path d="M4 11V5h8l2 8h5v2m-8 3h4M3 5h10"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M10 17V7h3a3 3 0 0 1 0 6h-3m-2-3h9"/>',
    box: '<path d="m3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10M7 5l9 4"/>',
    chat: '<path d="M20 11a8 8 0 0 1-8 8H9l-5 2 1-5a8 8 0 1 1 15-5Z"/><path d="M8 10h8m-8 4h5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    shield: '<path d="M12 2 20 5v6c0 5-4 8-8 11-4-3-8-6-8-11V5l8-3Z"/><path d="m8 11 3 3 5-6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
    livestock: '<path d="M4 10c1-4 4-6 8-6l3 1 4-2v5l2 2v5h-3l-1 4h-3l-1-2H9l-1 2H5l-1-6c-2 0-3-1-2-3m14-1h.01M9 7h3"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
    send: '<path d="m3 11 18-8-7 18-3-8-8-2Zm8 2L21 3"/>',
    edit: '<path d="m4 16 11-11 4 4L8 20l-5 1 1-5Zm10-10 4 4"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    bulletin: '<path d="M4 4h16v16H4zM7 8h4v4H7zM14 8h3m-3 4h3M7 16h10"/>'
  };
  const icon = (name, size = 23) => `<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${symbols[name] || symbols.crop}</svg>`;
  const roleInfo = {
    Farmer: ['farmer', 'Magbenta ng ani o maghanap ng puhunan.'],
    Buyer: ['buyer', 'Bumili ng ani diretso sa magsasaka.'],
    Investor: ['investor', 'Maghanap ng farm na puwedeng pondohan.'],
    Seller: ['seller', 'Magbenta ng inputs o magpaupa ng makina.']
  };

  function read(key, fallback) {
    try {
      const value = localStorage.getItem('farmbook.flows.' + key);
      return value === null ? fallback : JSON.parse(value);
    } catch {
      return sessionData.get(key) ?? fallback;
    }
  }
  function write(key, value) {
    sessionData.set(key, value);
    try { localStorage.setItem('farmbook.flows.' + key, JSON.stringify(value)); } catch { /* In-memory support for restricted storage. */ }
  }
  function openDialog(title, content, className = '', onClose) {
    if (dialog?.open) dialog.close();
    const focusTarget = document.activeElement;
    const element = document.createElement('dialog');
    dialog = element;
    element.className = 'fb-dialog ' + className;
    element.setAttribute('aria-labelledby', 'fb-dialog-title');
    element.innerHTML = `<div class="fb-dialog-top"><h2 id="fb-dialog-title">${escape(title)}</h2><button class="fb-icon-btn fb-close" type="button" aria-label="Close dialog">${icon('close')}</button></div>${content}`;
    const callback = onClose;
    element.addEventListener('close', () => {
      element.remove();
      if (element === dialog) {
        dialog = null;
        document.body.classList.remove('fb-modal-open');
        if (focusTarget?.isConnected) focusTarget.focus({preventScroll: true});
      }
      callback?.();
    });
    element.querySelector('.fb-close').addEventListener('click', () => element.close());
    element.addEventListener('click', event => {
      if (event.target !== element) return;
      const rect = element.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) element.close();
    });
    document.body.append(element);
    document.body.classList.add('fb-modal-open');
    element.showModal();
    return element;
  }
  function openRoles() {
    const buttons = Object.entries(roleInfo).map(([name, [symbol, description]]) => `<button class="fb-choice" type="button" data-role="${name}" aria-pressed="${api.role() === name}"><span class="fb-tile">${icon(symbol, 27)}</span><span><strong>${name}</strong><small>${description}</small></span><span class="fb-choice-marker">${api.role() === name ? icon('check', 19) : ''}</span></button>`).join('');
    const el = openDialog('Choose your role', `<p class="fb-dialog-lead">Ano ang gusto mong gawin sa Farmbook?</p><div class="fb-role-options">${buttons}</div><button class="fb-settings-link" type="button" data-mine>My listings</button> <button class="fb-settings-link" type="button" data-settings>Profile &amp; market connection · ${escape(api.stateLabel())}</button>`);
    el.querySelector('[data-settings]').onclick = openSettings;
    el.querySelector('[data-mine]').onclick = () => { el.close(); api.myListings(); };
    el.querySelectorAll('[data-role]').forEach(button => button.onclick = () => {
      el.close();
      api.setRole(button.dataset.role);
    });
  }
  function openSettings() {
    const p = api.profile();
    const options = [['device','This device only'],['emulator','Local Firebase test market']];
    if (api.backend?.cloudConfigured()) options.unshift(['cloud','Shared Farmbook market']);
    const el = openDialog('Profile & market connection', `<form class="fb-form fb-settings">
      <label>Market display name<input name="name" required maxlength="48" value="${escape(p.name)}"></label>
      <label>Municipality or city<input name="place" required maxlength="48" value="${escape(p.place)}"></label>
      <label>Market<select name="connection">${options.map(([value,label])=>`<option value="${value}" ${value===api.connection?'selected':''}>${label}</option>`).join('')}</select></label>
      <p data-status class="fb-muted"></p>
      <div class="fb-actions"><button type="button" data-retry class="fb-secondary">Reconnect</button><button class="fb-primary" type="submit">Save settings</button></div></form>`);
    const form = el.querySelector('form');
    function describe() {
      const notes = {device:'Posts and practice chats stay on this device.', cloud:'New listings are visible to other Farmbook members. Chats are private to their participants. Your sign-in is tied to this installation.', emulator:'For development, start the local Firebase emulators. On Android, connect by USB with adb reverse.'};
      el.querySelector('[data-status]').textContent=notes[form.elements.connection.value];
    }
    describe();
    form.elements.connection.onchange=describe;
    el.querySelector('[data-retry]').hidden=api.connection==='device';
    el.querySelector('[data-retry]').onclick=()=>location.reload();
    form.onsubmit=event=>{
      event.preventDefault();
      const name=form.elements.name.value.trim(), place=form.elements.place.value.trim();
      if (!name || !place) return;
      api.updateProfile(name,place); el.close();
      if(form.elements.connection.value!==api.connection) api.changeConnection(form.elements.connection.value);
      else api.toast('Profile saved');
    };
  }
  const presets = {
    cropSale: {label:'Sell my harvest', hint:'Magbenta ng ani', symbol:'crop', kind:'Selling', category:'Crops', title:'Bigas', price:50, unit:'kg', qty:'100 kg'},
    cropBuy: {label:'Buy farm products', hint:'Maghanap ng ani', symbol:'buyer', kind:'Buying', category:'Crops', title:'Malagkit', price:60, unit:'kg', qty:'50 kg'},
    rent: {label:'Find a tractor', hint:'Maghanap ng marerentahan', symbol:'tractor', kind:'Looking for', category:'Equipment', title:'Tractor rental', price:8000, unit:'day', qty:'1 day'},
    borrow: {label:'Request a farm loan', hint:'Maghanap ng puhunan', symbol:'coin', kind:'Looking for', category:'Capital', title:'Ube farm loan', price:50000, unit:'loan', qty:'1 loan'},
    lend: {label:'Offer farm funding', hint:'Magpautang para sa bukid', symbol:'investor', kind:'Funding', category:'Capital', title:'Piggery or poultry loan', price:50000, unit:'loan', qty:'1 loan', detail:'6% total interest over 5 months.'},
    inputs: {label:'Sell farm supplies', hint:'Magbenta ng farm inputs', symbol:'box', kind:'Selling', category:'Inputs', title:'Organic fertilizer', price:900, unit:'sack', qty:'10 sacks'},
    rentOut: {label:'Rent out equipment', hint:'Magpaupa ng makina', symbol:'tractor', kind:'For rent', category:'Equipment', title:'Tractor rental', price:8000, unit:'day', qty:'1 tractor'},
    hogs: {label:'Sell livestock', hint:'Magbenta ng alagang hayop', symbol:'livestock', kind:'Selling', category:'Livestock', title:'Baboy', price:180, unit:'kg', qty:'3 heads'}
  };
  const intents = {Farmer:['cropSale','rent','borrow','hogs'], Buyer:['cropBuy','rent'], Investor:['lend','cropBuy'], Seller:['inputs','rentOut','cropSale','hogs']};
  const profiles = window.FarmbookData.people;
  function makeDraft(key) {
    const p = presets[key];
    return {key, title:p.title, price:String(p.price), unit:p.unit, qty:p.qty, detail:p.detail || '', place:api.profile().place, step:2};
  }
  function renderPost(container, moveFocus = false) {
    const storageKey = 'draft.' + api.role();
    const draft = read(storageKey, null);
    const step = draft?.step || 1;
    const p = draft ? presets[draft.key] : null;
    const categoryOptions = intents[api.role()] || intents.Farmer;
    const choices = categoryOptions.map(key => {
      const option = presets[key];
      return `<button type="button" class="fb-choice" data-intent="${key}"><span class="fb-tile">${icon(option.symbol, 27)}</span><span><strong>${option.label}</strong><small>${option.hint}</small></span><span class="fb-choice-end">${icon('chevron',18)}</span></button>`;
    }).join('');
    const units = ['kg','day','loan','sack','piece','head','jar','bundle','lot'];
    const form = draft && `<form class="fb-form" id="fb-post-form"><label>Item or request<input required maxlength="65" name="title" value="${escape(draft.title)}" autocomplete="off"></label>
      <div class="fb-pair"><label>${p.category === 'Capital' ? 'Amount (₱)' : 'Price (₱)'}<input name="price" type="number" min="0.01" max="9999999999" step="0.01" inputmode="decimal" required value="${escape(draft.price)}"></label>
      <label>Per unit<select name="unit">${units.map(unit => `<option ${unit === draft.unit ? 'selected' : ''}>${unit}</option>`).join('')}</select></label></div>
      <div class="fb-pair"><label>Quantity<input required maxlength="32" name="qty" value="${escape(draft.qty)}"></label>
      <label>Municipality or city<input required maxlength="48" name="place" value="${escape(draft.place)}"></label></div>
      <label>Additional details <span>(optional)</span><textarea name="detail" rows="2" maxlength="300" placeholder="Pickup, dates, or loan terms">${escape(draft.detail)}</textarea></label>
      <div class="fb-actions"><button class="fb-secondary" type="button" data-back>Back</button><button class="fb-primary" type="submit">Review post</button></div></form>`;
    const review = draft && `<article class="fb-review"><span class="fb-tag">${p.kind}</span><h3>${escape(draft.title)}</h3><strong class="fb-big-price">${money(draft.price)}<small> / ${escape(draft.unit)}</small></strong><div class="fb-review-line"><span>Quantity</span><strong>${escape(draft.qty)}</strong></div><div class="fb-review-line"><span>Location</span><strong>${escape(draft.place)}</strong></div>${draft.detail ? `<p>${escape(draft.detail)}</p>` : ''}</article>
      <div class="fb-actions"><button type="button" class="fb-secondary" data-back>${icon('edit',17)} Edit</button><button type="button" class="fb-primary" data-publish>Post to market</button></div>`;
    container.innerHTML = `<section class="fb-screen"><header class="fb-page-head"><h1>Post to the market</h1><p>Benta o hanap? Let the community know.</p></header><div class="fb-panel fb-composer"><ol class="fb-steps" aria-label="Post progress">${['Choose','Details','Review'].map((s,i) => `<li class="${i+1 <= step ? 'fb-step-on' : ''}" ${i+1 === step ? 'aria-current="step"' : ''}><span>${i+1 < step ? icon('check',15) : i+1}</span>${s}</li>`).join('')}</ol><h2 tabindex="-1">${['What would you like to post?','Add your listing details','Ready to post?'][step-1]}</h2>${step === 3 ? `<p class="fb-publish-as">Posting as <b>${escape(api.profile().name)}</b> · ${escape(api.stateLabel())}</p>` : ''}${step === 1 ? `<div class="fb-choices">${choices}</div>` : step === 2 ? form : review}</div></section>`;
    const redraw = next => { write(storageKey, next); renderPost(container, true); };
    container.querySelectorAll('[data-intent]').forEach(button => button.onclick = () => redraw(makeDraft(button.dataset.intent)));
    const back = container.querySelector('[data-back]');
    if (back) back.onclick = () => redraw(step === 2 ? {...draft, step:1} : {...draft, step:2});
    const formEl = container.querySelector('#fb-post-form');
    if (formEl) {
      formEl.addEventListener('input', event => {
        event.target.setCustomValidity('');
        Object.assign(draft, Object.fromEntries(new FormData(formEl)));
        write(storageKey, draft);
      });
      formEl.onsubmit = event => {
        event.preventDefault();
        for (const field of formEl.querySelectorAll('input[required]')) {
          if (!field.value.trim()) { field.setCustomValidity('Please fill in this field.'); field.reportValidity(); return; }
        }
        const values = Object.fromEntries([...new FormData(formEl)].map(([k,v]) => [k,v.trim()]));
        redraw({...draft, ...values, step:3});
      };
    }
    const publish = container.querySelector('[data-publish]');
    if (publish) publish.onclick = async () => {
      publish.disabled = true;
      const picture = api.listings().find(item => item.title.toLowerCase() === draft.title.toLowerCase())?.image || '';
      draft.id ||= 'post-' + (crypto.randomUUID?.() || Date.now());
      write(storageKey, draft);
      const item = {id:draft.id, role:api.role(), kind:p.kind, category:p.category, title:draft.title, price:Number(draft.price), unit:draft.unit, quantity:draft.qty, person:api.profile().name, place:draft.place, image:picture, detail:draft.detail};
      publish.textContent='Posting…';
      try {
        await api.addListing(item);
      } catch {
        publish.disabled=false; publish.textContent='Try posting again';
        api.toast('Your draft is saved. Check your market connection and retry.');
        return;
      }
      write(storageKey, null);
      api.go('market');
      api.toast('Na-post na! Your listing is in the market.');
    };
    if (moveFocus) container.querySelector('h2').focus({preventScroll:true});
  }

  const shortTime = date => new Date(date).toLocaleTimeString('en-PH', {hour:'numeric',minute:'2-digit'});
  const initials = name => String(name).trim().split(/\s+/).slice(0,2).map(part => part[0]).join('').toUpperCase();
  const chatKey = () => 'chats.' + api.role();
  function counterparty(item) {
    if (item.person !== profiles[api.role()].name) return {name:item.person, place:item.place};
    const otherRole = item.category === 'Capital' ? (api.role() === 'Investor' ? 'Farmer' : 'Investor') :
      item.kind === 'Looking for' ? 'Seller' : (api.role() === 'Buyer' ? 'Farmer' : 'Buyer');
    return {name:profiles[otherRole].name, place:profiles[otherRole].place};
  }
  function makeThread(item) {
    const person = counterparty(item);
    let greeting = 'Kumusta po! Ano ang gusto ninyong malaman tungkol sa listing?';
    if (item.person === profiles[api.role()].name) greeting = 'Kumusta! Nakita ko po ang listing ninyo. Puwede nating pag-usapan?';
    else if (item.kind === 'Buying') greeting = 'Kumusta! May supply po ba kayo? Sabihin ninyo ang available na quantity.';
    else if (item.category === 'Capital') greeting = 'Kumusta po! Puwede nating pag-usapan ang halaga at terms ng puhunan.';
    return {id:item.id, name:person.name, place:person.place, listing:item, messages:[{side:'them', text:greeting, time:Date.now()}]};
  }
  function threads() {
    const saved = read(chatKey(), null);
    if (Array.isArray(saved)) return saved;
    const all = api.listings().filter(item=>!item.ownerUid);
    const preferred = {Farmer:'Buying',Buyer:'Selling',Investor:'Looking for',Seller:'Looking for'}[api.role()];
    const candidate = all.find(i => i.person !== profiles[api.role()].name && i.kind === preferred &&
      (api.role() !== 'Investor' || i.category === 'Capital') && (api.role() !== 'Seller' || i.category === 'Equipment')) ||
      all.find(i => i.person !== profiles[api.role()].name);
    const initial = candidate ? [makeThread(candidate)] : [];
    write(chatKey(), initial);
    return initial;
  }
  function saveThread(thread) {
    const all = threads().filter(t => t.id !== thread.id);
    write(chatKey(), [thread,...all]);
  }
  function renderChat(container) {
    if (api.isShared()) {
      const rows = api.sharedThreads().slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
      const state=api.session();
      const intro=state.mode==='online'?'Your private conversations about shared listings.':api.stateLabel();
      container.innerHTML=`<section class="fb-screen" data-fb-inbox><header class="fb-page-head"><h1>Tawaran</h1><p>${escape(intro)}</p></header><div class="fb-panel fb-inbox"><div class="fb-inbox-head"><h2>Conversations</h2><span class="fb-count">${rows.length}</span></div>${rows.map((row,i)=>{
        const name = row.ownerUid===state.uid ? row.buyerName : row.ownerName;
        return `<button class="fb-thread" type="button" data-live-thread="${i}"><span class="fb-avatar">${escape(initials(name))}</span><span class="fb-thread-info"><strong>${escape(name)}</strong><b>${escape(row.title)}</b></span>${icon('chevron',18)}</button>`;
      }).join('') || '<p>No shared conversations yet. Open a member’s listing to start a chat.</p>'}<button class="fb-secondary" data-market>Browse market</button></div></section>`;
      container.querySelector('[data-market]').onclick=()=>api.go('market');
      container.querySelectorAll('[data-live-thread]').forEach(btn=>btn.onclick=()=>{
        const thread=rows[Number(btn.dataset.liveThread)];
        const listing=api.listings().find(item=>item.id===thread.listingId);
        openConversation(listing || {title:thread.title,person:thread.ownerName,category:'Crops'},thread);
      });
      return;
    }
    const chats = threads();
    container.innerHTML = `<section class="fb-screen" data-fb-inbox><header class="fb-page-head"><h1>Tawaran</h1><p>Your market conversations as ${escape(profiles[api.role()].name)}.</p></header><div class="fb-panel fb-inbox"><div class="fb-inbox-head"><h2>Conversations</h2><span class="fb-count">${chats.length}</span></div>${chats.length ? chats.map((t,index) => {
      const recent = t.messages[t.messages.length-1];
      return `<button class="fb-thread" type="button" data-thread="${index}"><span class="fb-avatar">${escape(initials(t.name))}</span><span class="fb-thread-info"><strong>${escape(t.name)}</strong><b>${escape(t.listing.title)}</b><small>${recent.side === 'me' ? 'You · ' : ''}${escape(recent.text)}</small></span><span class="fb-thread-time">${escape(shortTime(recent.time))}</span></button>`;
    }).join('') : '<p>No conversations yet. Choose a listing to start chatting.</p>'}<button type="button" class="fb-secondary" data-market>Browse market</button></div></section>`;
    container.querySelector('[data-market]').onclick = () => api.go('market');
    container.querySelectorAll('[data-thread]').forEach(button => button.onclick = () => openChat(chats[Number(button.dataset.thread)].listing));
  }
  function replyTo(message, item) {
    if (message === 'Deal') return 'Salamat po! Kumpirmahin natin ang mga detalye dito.';
    if (message === 'Pwede bawasan?') return 'Magkano po ang gusto ninyong ialok?';
    if (message === 'Schedule Pickup') return 'Anong araw at oras po ang gusto ninyo para sa pickup?';
    if (message === 'Discuss terms') return 'Ilang buwan po ang kailangan ninyo para sa hulog?';
    if (message.startsWith('Offer ₱')) return 'Salamat sa offer. Pag-usapan natin ang halaga at quantity.';
    return item.category === 'Capital' ? 'Salamat po sa mensahe. Aling loan terms ang gusto ninyong pag-usapan?' : 'Salamat po sa mensahe. Puwede nating pag-usapan ang presyo at dami.';
  }
  async function openChat(item) {
    if (!item.ownerUid) { openConversation(item,null); return; }
    if (item.ownerUid===api.session().uid) { api.go('chat'); return; }
    if (api.session().mode!=='online') { api.toast('Reconnect to open this conversation.'); return; }
    try {
      const thread=await api.backend.openThread(item,api.profile().name);
      openConversation(item,thread);
    } catch { api.toast('Could not open the conversation. Check your connection and try again.'); }
  }
  function openConversation(item,shared) {
    const mine=api.session().uid;
    const thread=shared ? {name:shared.ownerUid===mine?shared.buyerName:shared.ownerName,place:'Private conversation',messages:[]} :
      threads().find(t=>t.id===item.id) || makeThread(item);
    if(!shared) saveThread(thread);
    let unsubscribe;

    const offer = 'Offer ' + money(item.price) + (item.unit ? '/' + item.unit : '');
    const chips = ['Deal','Pwede bawasan?',item.category === 'Capital' ? 'Discuss terms' : 'Schedule Pickup'];
    if(Number.isFinite(item.price)) chips.push(offer);
    const el = openDialog(thread.name, `<p class="fb-chat-place">${icon('pin',16)}${escape(thread.place)}<span>${shared?'Shared market':'Demo chat'}</span></p>
      <div class="fb-chat-listing"><span class="fb-tile">${icon(presetsForCategory(item.category))}</span><div><small>${escape(item.kind)}</small><strong>${escape(item.title)}</strong></div><b>${Number.isFinite(item.price)?money(item.price):''}<small>${item.unit ? '/'+escape(item.unit):''}</small></b></div>
      <details class="fb-listing-detail"><summary>Listing details ${item.quantity?'· '+escape(item.quantity):''}</summary><p>${escape(item.detail || item.title)}</p></details>
      <div class="fb-messages" aria-label="Chat messages" role="log" aria-live="polite" tabindex="0"></div>
      <div class="fb-chat-bottom"><div class="fb-replies" aria-label="Quick replies">${chips.map((chip,i) => `<button type="button" data-reply="${i}">${escape(chip)}</button>`).join('')}</div>
      <form class="fb-send"><input aria-label="Your message" maxlength="700" placeholder="Type a message…" autocomplete="off" required><button class="fb-icon-btn" type="submit" aria-label="Send message">${icon('send',20)}</button></form></div>`, 'fb-chat-dialog', () => {
      unsubscribe?.();
      const panel = document.querySelector('[data-fb-inbox]');
      if (panel) renderChat(panel.parentElement);
    });
    const log = el.querySelector('.fb-messages');
    function addBubble(msg) {
      const wrap = document.createElement('div');
      wrap.className = 'fb-message fb-' + (msg.side === 'me' ? 'me' : 'them');
      const label = msg.side === 'me' ? 'You' : thread.name;
      wrap.innerHTML = `<span class="fb-sr">${escape(label)}</span><p>${escape(msg.text)}</p><time datetime="${new Date(msg.time).toISOString()}">${escape(shortTime(msg.time))}</time>`;
      log.append(wrap);
    }
    for (const msg of thread.messages) addBubble(msg);
    log.scrollTop = log.scrollHeight;
    const field = el.querySelector('.fb-send input');
    if (shared) {
      unsubscribe=api.backend.watchMessages(shared.id,messages=>{
        log.replaceChildren();
        if (!messages.length) log.textContent='Kumusta! Start the conversation.';
        for (const msg of messages) addBubble({side:msg.senderUid===mine?'me':'them',text:msg.text,time:msg.time || Date.now()});
        log.scrollTop=log.scrollHeight;
      },()=>{log.textContent='Connection interrupted. Reopen this conversation to reconnect.';});
    }
    let sending=false;
    async function send(text) {
      if (sending || !text.trim()) return;
      if (shared) {
        sending=true;
        const controls=el.querySelectorAll('.fb-send button,[data-reply]');
        controls.forEach(btn=>btn.disabled=true);
        try {
          await api.backend.sendMessage(shared.id,text.trim());
          if (field.value===text) field.value='';
        } catch { api.toast('Message could not be sent. Try again.'); }
        finally { sending=false; controls.forEach(btn=>btn.disabled=false); }
        return;
      }
      const message = {side:'me', text:text.trim(), time:Date.now()};
      const reply = {side:'them',text:replyTo(message.text,item),time:Date.now()};
      thread.messages.push(message,reply);
      saveThread(thread);
      addBubble(message);
      addBubble(reply);
      log.scrollTop = log.scrollHeight;
      field.value = '';
    }
    el.querySelectorAll('[data-reply]').forEach(button => button.onclick = () => send(chips[Number(button.dataset.reply)]));
    el.querySelector('.fb-send').onsubmit = event => { event.preventDefault(); send(field.value); field.focus(); };
  }
  function presetsForCategory(category) {
    return {Crops:'crop',Equipment:'tractor',Inputs:'box',Capital:'coin',Livestock:'livestock'}[category] || 'crop';
  }

  const advisories = [
    {id:'weather',type:'Weather',symbol:'sun',agency:'PAGASA',date:'Advisory no. 6 · 3 November 2026',title:'Check the El Niño outlook',summary:'Plan irrigation around your regional rainfall outlook.',body:'PAGASA publishes monthly El Niño advisories and regional farm weather outlooks. Check the latest issue for your province before planning irrigation or planting.',linkText:'View PAGASA advisories',url:'https://pagasa.dost.gov.ph/climate/el-nino-la-nina/advisories'},
    {id:'asf',type:'Livestock health',symbol:'livestock',agency:'Bureau of Animal Industry',date:'Bulletin no. 20 · 6 November 2026',title:'African swine fever bulletin',summary:'See which municipalities reported cases in the November bulletin.',body:'The bulletin lists active cases as of its issue date. Check with your municipal veterinarian for current local advice before arranging livestock transport.',linkText:'Open BAI bulletin',url:'https://www.bai.gov.ph/Reports/DownloadFile?Id=830'},
    {id:'kadiwa',type:'DA programs',symbol:'buyer',agency:'Department of Agriculture',date:'Program launch · 14 September 2019',title:'Meet buyers through KADIWA',summary:'Learn how farmers and cooperatives can supply community markets.',body:'KADIWA links producers with consumers through local markets. Ask your municipal agriculture office about nearby selling sites, registration, and the next market day.',linkText:'Read about KADIWA',url:'https://www.da.gov.ph/kadiwa-ni-ani-at-kita-project-launched/'}
  ];
  function renderAdvisory(container) {
    container.innerHTML = `<section class="fb-screen"><header class="fb-page-head"><h1>Farm advisories</h1><p>Weather, animal health, and programs from government sources.</p></header><div class="fb-source-caption">${icon('bulletin',19)} Selected government publications · Check the issue date before acting.</div>
      <div class="fb-advisories">${advisories.map(a => `<article class="fb-panel fb-advisory"><div class="fb-advisory-top"><span class="fb-tile fb-tile-${a.id}">${icon(a.symbol,25)}</span><span class="fb-type">${a.type}</span></div><h2>${a.title}</h2><p>${a.summary}</p><div class="fb-agency">${icon('shield',17)} ${a.agency}</div><small class="fb-source-date">${a.date}</small><button type="button" class="fb-secondary" data-advisory="${a.id}">Read advisory</button></article>`).join('')}</div></section>`;
    container.querySelectorAll('[data-advisory]').forEach(button => button.onclick = () => openAdvisory(button.dataset.advisory));
  }
  function openAdvisory(id) {
    const a = advisories.find(item => item.id === id) || advisories[0];
    openDialog(a.title, `<div class="fb-advisory-detail"><div class="fb-agency">${icon('shield',17)} Official source · ${a.agency}</div><small class="fb-source-date">${a.date}</small><p>${a.body}</p><a class="fb-primary" target="_blank" rel="noopener noreferrer" href="${a.url}">${a.linkText}<span class="fb-sr"> (opens in a new tab)</span></a></div>`);
  }

  window.Flows = {init:options => { api = options; }, openRoles, openSettings, renderPost, renderChat, openChat, renderAdvisory, openAdvisory};
})();
