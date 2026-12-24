/* SAPPHIRE AI & lead tools. Everything is switched on/off from the admin panel (public-config). */
(function () {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let X = null; // {C, cfg, API, img, wa}
const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, lget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, lset(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const ERR = {
  rate_limited: 'You\'ve reached the limit for now. Please message us on WhatsApp and we\'ll help right away.',
  ai_busy: 'Our assistant is very busy right now. Please try again in a minute or message us on WhatsApp.',
  ai_not_configured: 'This tool is temporarily unavailable. Please message us on WhatsApp.',
  feature_off: 'This tool is currently unavailable.',
  limit_reached: 'You have used all your free looks. Our artists can design the real thing for you — book a consultation!',
};
async function post(path, body, timeout = 60000) {
  if (!X.API) return { ok: false, status: 0, data: { error: 'no_api' } };
  try {
    const r = await fetch(X.API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) });
    let d = {}; try { d = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, data: d };
  } catch (e) { return { ok: false, status: 0, data: { error: 'network' } }; }
}
const errText = (d) => ERR[d && d.error] || 'Something went wrong. Please try again, or message us on WhatsApp.';
const waLink = (t) => X.wa(t);


/* ---------- free-tools membership gate ---------- */
const mem = { get() { try { return JSON.parse(store.lget('sapphire_member') || 'null'); } catch (e) { return null; } }, set(m) { store.lset('sapphire_member', JSON.stringify(m)); }, clear() { try { localStorage.removeItem('sapphire_member'); } catch (e) {} } };
const gateOn = () => !!(X.cfg.gate && X.cfg.gate.enabled);
function joinForm({ label = 'Unlock free access', onJoined }) {
  const f = document.createElement('form'); f.className = 'mini';
  f.innerHTML = `<input name="name" placeholder="Your name" required maxlength="80" autocomplete="name"><input name="phone" type="tel" placeholder="Mobile number (India)" required pattern="(\\+?91)?[\\s-]?[6-9][0-9\\s-]{9,12}" autocomplete="tel"><input name="email" type="email" placeholder="Email (optional)" autocomplete="email"><input name="hp" tabindex="-1" autocomplete="off" style="display:none"><label class="chk"><input type="checkbox" name="consent" required> I agree that SAPPHIRE may contact me on this number about my enquiry and offers. I can opt out anytime.</label><button class="btn btn-gold" type="submit">${esc(label)}</button><p class="fmsg" role="status"></p>`;
  f.onsubmit = async (e) => {
    e.preventDefault(); const fd = new FormData(f), m = $('.fmsg', f), b = $('button', f); b.disabled = true; m.className = 'fmsg'; m.textContent = 'One moment…';
    const r = await post('/api/join', { name: fd.get('name'), phone: fd.get('phone'), email: fd.get('email'), hp: fd.get('hp'), consent: !!fd.get('consent') }, 15000);
    if (r.ok && r.data.ticket) { mem.set({ ticket: r.data.ticket, name: r.data.name, studioLeft: r.data.studioLeft }); store.lset('sapphire_lead', '1'); X.track('member:join'); if (onJoined) onJoined(mem.get()); }
    else { b.disabled = false; m.className = 'fmsg err'; m.textContent = r.status === 400 ? 'Please enter a valid 10-digit Indian mobile number and tick the consent box.' : errText(r.data); }
  };
  return f;
}
const tk = () => { const m = mem.get(); return m ? m.ticket : undefined; };

/* ---------- reusable lead mini-form ---------- */
function leadForm({ source, service, message, data, event_date, label = 'Request callback', note = '', onDone }) {
  const f = document.createElement('form'); f.className = 'mini';
  f.innerHTML = `<input name="name" placeholder="Your name" required maxlength="80" autocomplete="name"><input name="phone" type="tel" placeholder="WhatsApp / phone number" required pattern="[0-9+\\s\\-]{10,15}" autocomplete="tel"><input name="hp" tabindex="-1" autocomplete="off" style="display:none"><button class="btn btn-gold" type="submit">${esc(label)}</button><small>${esc(note || 'By submitting you agree that SAPPHIRE may contact you about your enquiry.')}</small><p class="fmsg" role="status"></p>`;
  f.onsubmit = async (e) => {
    e.preventDefault(); const fd = new FormData(f), m = $('.fmsg', f), b = $('button', f); b.disabled = true; m.className = 'fmsg'; m.textContent = 'Sending…';
    const msg = typeof message === 'function' ? message() : message;
    const r = await post('/api/lead', { name: fd.get('name'), phone: fd.get('phone'), hp: fd.get('hp'), source, service: typeof service === 'function' ? service() : service, message: msg, event_date: typeof event_date === 'function' ? event_date() : event_date, data: typeof data === 'function' ? data() : data }, 15000);
    if (r.ok) { X.track('lead:' + source); m.className = 'fmsg ok'; m.textContent = 'Thank you! SAPPHIRE will contact you shortly to confirm.'; store.lset('sapphire_lead', '1'); b.hidden = true; if (onDone) onDone(); }
    else { b.disabled = false; m.className = 'fmsg err'; m.innerHTML = r.status === 409 ? 'Sorry, that date was just taken. Please pick another date.' : r.status === 400 ? 'Please check your name and phone number.' : 'Could not send. <a target="_blank" rel="noopener" href="' + esc(waLink('Hello SAPPHIRE, please call me back. ' + (fd.get('name') || '') + ' ' + (fd.get('phone') || ''))) + '">Message us on WhatsApp instead</a>.'; }
  };
  return f;
}

/* ---------- chat ---------- */
function initChat() {
  const cfg = X.cfg.chat, S = X.C.settings;
  const sid = store.get('sapphire_sid') || (store.set('sapphire_sid', Math.random().toString(36).slice(2, 12) + Date.now().toString(36)), store.get('sapphire_sid'));
  let msgs = []; try { msgs = JSON.parse(store.get('sapphire_msgs') || '[]'); } catch (e) {}
  let leadSaved = store.get('sapphire_chat_lead') === '1', busy = false, userTurns = msgs.filter((m) => m.role === 'user').length;
  const el = document.createElement('div'); el.className = 'chat';
  el.innerHTML = `<button class="chat-fab" aria-label="Chat with ${esc(cfg.name)}"><span class="dot"></span><b>Ask ${esc(cfg.name)}</b><small>AI concierge</small></button><div class="chat-tip" hidden>Questions about looks or booking? <b>Ask ${esc(cfg.name)}</b> ✨<button aria-label="Dismiss">✕</button></div>
  <section class="chat-box" hidden aria-label="Chat"><header><div class="av">S</div><div><b>${esc(cfg.name)} · SAPPHIRE</b><small><span class="on"></span> AI concierge · replies instantly</small></div><button class="cx" aria-label="Close">✕</button></header><div class="chat-msgs" aria-live="polite"></div><div class="chat-q"></div><div class="chat-lead" hidden></div><form class="chat-in"><input maxlength="800" placeholder="Type your question…" aria-label="Your message"><button aria-label="Send">➤</button></form><footer>AI assistant — may make mistakes. Chats are saved to improve our service. <a target="_blank" rel="noopener" href="${esc(waLink('Hello SAPPHIRE'))}">WhatsApp us</a></footer></section>`;
  document.body.appendChild(el);
  const box = $('.chat-box', el), list = $('.chat-msgs', el), inp = $('.chat-in input', el), qr = $('.chat-q', el), leadBox = $('.chat-lead', el), tip = $('.chat-tip', el);
  const fmt = (t) => esc(t).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const add = (role, text) => { const d = document.createElement('div'); d.className = 'm ' + role; d.innerHTML = fmt(text); list.appendChild(d); list.scrollTop = list.scrollHeight; return d; };
  const save = () => store.set('sapphire_msgs', JSON.stringify(msgs.slice(-30)));
  const open = () => { X.track('chat:open'); box.hidden = false; tip.hidden = true; el.classList.add('open'); document.body.classList.add('chat-open'); if (!list.children.length) { add('assistant', cfg.greeting); msgs.forEach((m) => add(m.role, m.content)); showQ(); } inp.focus(); };
  const close = () => { box.hidden = true; el.classList.remove('open'); document.body.classList.remove('chat-open'); };
  const showQ = () => { qr.innerHTML = ''; if (userTurns > 0) return; (cfg.quickReplies || []).forEach((q) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = q; b.onclick = () => send(q); qr.appendChild(b); }); };
  const maybeLead = () => {
    if (leadSaved || leadBox.dataset.shown || userTurns < Math.max(2, (cfg.ctaAfter || 3))) return; leadBox.dataset.shown = '1';
    leadBox.hidden = false; leadBox.innerHTML = '<p><b>Prefer a call back?</b> Leave your number and our team will confirm your appointment.</p>';
    leadBox.appendChild(leadForm({ source: 'chat-form', label: 'Request call back', message: () => msgs.filter((m) => m.role === 'user').map((m) => m.content).join(' | ').slice(0, 800), data: () => ({ sid }), onDone: () => { leadSaved = true; store.set('sapphire_chat_lead', '1'); } }));
  };
  function askJoin(pending) {
    qr.innerHTML = ''; leadBox.hidden = false; leadBox.innerHTML = '<p><b>Keep chatting — it\'s free.</b> Tell us who you are so Sia can continue and our team can follow up if you want a booking. Your number is only used by SAPPHIRE.</p>';
    leadBox.appendChild(joinForm({ label: 'Continue chatting', onJoined: () => { leadBox.hidden = true; leadBox.innerHTML = ''; send(pending); } }));
  }
  async function send(text) {
    text = (text || '').trim(); if (!text || busy) return;
    if (gateOn() && !tk() && userTurns >= X.cfg.gate.chatFreeMsgs) { askJoin(text); return; }
    X.track('chat:msg'); busy = true; qr.innerHTML = ''; inp.value = '';
    add('user', text); msgs.push({ role: 'user', content: text }); userTurns++; save();
    const typing = add('assistant typing', '…'); typing.innerHTML = '<i></i><i></i><i></i>';
    const r = await post('/api/chat', { sid, ticket: tk(), lang: (window.SapphireLang && window.SapphireLang.get()) || 'en', messages: msgs.slice(-14) }, 45000);
    typing.remove(); busy = false;
    if (r.ok) {
      msgs.push({ role: 'assistant', content: r.data.reply }); save(); add('assistant', r.data.reply);
      if (r.data.lead_saved) { leadSaved = true; store.set('sapphire_chat_lead', '1'); store.lset('sapphire_lead', '1'); leadBox.hidden = false; leadBox.innerHTML = '<p class="fmsg ok">✓ Request sent to the SAPPHIRE team. They will confirm shortly.</p>'; }
      else maybeLead();
    } else if (r.data && r.data.error === 'join_required') { msgs.pop(); userTurns--; save(); mem.clear(); askJoin(text); } else { msgs.pop(); userTurns--; save(); add('assistant', errText(r.data)); const a = document.createElement('a'); a.className = 'btn btn-wa sm'; a.target = '_blank'; a.rel = 'noopener'; a.href = waLink('Hello SAPPHIRE, I have a question.'); a.textContent = 'Chat on WhatsApp'; list.appendChild(a); }
  }
  $('.chat-fab', el).onclick = () => (box.hidden ? open() : close());
  $('.cx', el).onclick = close; $('button', tip).onclick = () => { tip.hidden = true; store.set('sapphire_tip', '1'); };
  $('.chat-in', el).onsubmit = (e) => { e.preventDefault(); send(inp.value); };
  if (!store.get('sapphire_tip')) setTimeout(() => { if (box.hidden) tip.hidden = false; }, 9000);
  window.SapphireChat = { open, send };
  $$('[data-open-chat]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); open(); }));
}

/* ---------- Style Studio ---------- */
const VIBES = ['Classic & Regal', 'Soft & Natural', 'Glam & Bold', 'Modern & Minimal', 'Creative & Editorial'];
const MODES = {
  bridal: { label: 'Bridal', occ: ['Wedding / Pheras', 'Reception', 'Engagement', 'Haldi', 'Sangeet'], vibes: VIBES, hairLabel: 'Hair length', hair: ['Short', 'Medium', 'Long', 'Very long'], gal: 'Bridal Makeup' },
  party: { label: 'Party & Festive', occ: ['Sangeet / Cocktail', 'Diwali / Festive', 'Birthday / Anniversary', 'Pooja / Family function', 'Photoshoot'], vibes: VIBES, hairLabel: 'Hair length', hair: ['Short', 'Medium', 'Long', 'Very long'], gal: 'Party & Occasion Makeup' },
  mehendi: { label: 'Mehendi', occ: ['Bridal mehendi', 'Sangeet / Haldi', 'Karwa Chauth', 'Festive / Eid / Teej', 'Casual'], vibes: ['Minimal & Modern', 'Arabic', 'Rajasthani Heritage', 'Bridal Storytelling'], hairLabel: 'Placement', hair: ['Palms only', 'Full hands', 'Hands & forearms', 'Hands & feet'], gal: 'Mehendi' },
  hair: { label: 'Hair', occ: ['Wedding', 'Reception', 'Sangeet', 'Festive', 'Party'], vibes: ['Sleek & Polished', 'Soft Waves', 'Floral & Traditional', 'Braids & Updos', 'Creative'], hairLabel: 'Hair length', hair: ['Short', 'Medium', 'Long', 'Very long'], gal: 'Hair Art' },
  kids: { label: 'Kids', occ: ['Birthday', 'Festive / Diwali', 'Wedding (flower girl / page boy)', 'Annual day', 'Photoshoot'], vibes: ['Princess', 'Traditional', 'Playful & Fun', 'Simple & Sweet'], hairLabel: 'Hair length', hair: ['Short', 'Medium', 'Long'], gal: "Kids' Styling" },
  groom: { label: 'Groom', occ: ['Wedding', 'Reception', 'Engagement', 'Haldi / Sangeet', 'Photoshoot'], vibes: ['Royal & Traditional', 'Sharp & Modern', 'Natural & Clean', 'Statement'], hairLabel: 'Beard / hair', hair: ['Clean shave', 'Light stubble', 'Full beard', 'Not sure'], gal: 'Groom Styling' },
};
const JEWEL = ['Kundan', 'Polki', 'Gold temple', 'Diamond / AD', 'Pearls', 'Oxidised silver', 'Minimal / none'];
const TONES = [['Warm / golden', '#d9a36a'], ['Cool / rosy', '#e3b3a5'], ['Neutral / olive', '#c39a76'], ['Deep / rich', '#8a5a3c'], ['Not sure', 'linear-gradient(135deg,#e8c9a8,#8a5a3c)']];

function fileToJpeg(file, max = 900) {
  return createImageBitmap(file).then((b) => { const s = Math.min(1, max / Math.max(b.width, b.height)); const c = document.createElement('canvas'); c.width = Math.round(b.width * s); c.height = Math.round(b.height * s); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); const url = c.toDataURL('image/jpeg', 0.8); return { preview: url, data: url.split(',')[1], media_type: 'image/jpeg' }; });
}
function initStudio() {
  const sec = $('#studio'); sec.hidden = false; $('#navStudio') && ($('#navStudio').hidden = false);
  $('#studioTitle').textContent = X.cfg.studio.title; $('#studioIntro').textContent = X.cfg.studio.intro;
  const st = { mode: 'bridal', occ: '', vibe: '', hair: '', tone: '', jewel: new Set(), photo: null };
  const form = $('#studioForm'), out = $('#studioOut');
  const gateBox = document.createElement('div'); form.parentNode.insertBefore(gateBox, form);
  const left = () => { const m = mem.get(); return m && m.studioLeft != null ? m.studioLeft : 0; };
  function gateUI() {
    if (!gateOn()) { gateBox.innerHTML = ''; form.hidden = false; return; }
    const m = mem.get(); const N = X.cfg.gate.studioFree;
    if (m) { form.hidden = false; gateBox.innerHTML = `<p class="gnote"><span>Hi</span> <span>${esc(m.name)}</span> 👋 <span>Free look plans left:</span> <b>${left()}</b></p>`; if (left() <= 0) { form.hidden = true; gateBox.innerHTML += limitHtml(); } return; }
    form.hidden = true;
    gateBox.innerHTML = `<div class="gate"><h3>Get your free personal look plan</h3><ul><li>🎨 A colour palette matched to your outfit and undertone</li><li>💄 Makeup, hair, nails and mehendi ideas for your occasion</li><li>📸 A shareable look card you can send to family</li></ul><p class="gsteps"><b>How it works:</b><br><span>1) Tell us your name and mobile number.</span><br><span>2) Create up to ${N} free look plans.</span><br><span>3) If you like one, our artists can make it real — no pressure, no spam.</span></p></div>`;
    gateBox.querySelector('.gate').appendChild(joinForm({ label: 'Unlock my free looks', onJoined: gateUI }));
  }
  const limitHtml = () => `<div class="gate"><p>You have used your free looks 🎉 Want the real thing? Our artists will refine your favourite look at a free consultation.</p><a class="btn btn-gold" href="#contact">Book a consultation</a> <a class="btn btn-ghost-d" target="_blank" rel="noopener" href="${esc(waLink('Hello SAPPHIRE! I tried the AI Style Studio and would like to book a consultation.'))}">WhatsApp us</a></div>`;
  gateUI();
  const chips = (arr, key, multi) => arr.map((v) => `<button type="button" class="chip" data-k="${key}" data-v="${esc(v)}">${esc(v)}</button>`).join('');
  function draw() {
    const M = MODES[st.mode];
    $('#modeTabs').innerHTML = Object.entries(MODES).map(([k, m]) => `<button type="button" class="${k === st.mode ? 'on' : ''}" data-mode="${k}">${esc(m.label)}</button>`).join('');
    $('#stOcc').innerHTML = chips(M.occ, 'occ'); $('#stVibe').innerHTML = chips(M.vibes, 'vibe'); $('#stHair').innerHTML = chips(M.hair, 'hair'); $('#stHairL').textContent = M.hairLabel;
    $('#stJewel').innerHTML = chips(JEWEL, 'jewel'); $('#stTone').innerHTML = TONES.map(([n, c]) => `<button type="button" class="tone" data-k="tone" data-v="${esc(n)}" title="${esc(n)}"><i style="background:${c}"></i><span>${esc(n)}</span></button>`).join('');
    $('#stOutfitRow').hidden = st.mode === 'groom' ? false : false;
    $$('[data-k]', form).forEach((b) => { const k = b.dataset.k, v = b.dataset.v; const on = k === 'jewel' ? st.jewel.has(v) : st[k] === v; b.classList.toggle('on', on); });
  }
  form.addEventListener('click', (e) => {
    const t = e.target.closest('[data-mode],[data-k]'); if (!t) return;
    if (t.dataset.mode) { st.mode = t.dataset.mode; st.occ = st.vibe = st.hair = ''; draw(); return; }
    const k = t.dataset.k, v = t.dataset.v;
    if (k === 'jewel') { st.jewel.has(v) ? st.jewel.delete(v) : st.jewel.add(v); } else st[k] = st[k] === v ? '' : v; draw();
  });
  const fileIn = $('#stPhoto'), prev = $('#stPrev');
  if (!X.cfg.vision) $('#stPhotoRow').hidden = true;
  fileIn.onchange = async () => { const f = fileIn.files[0]; if (!f) return; try { st.photo = await fileToJpeg(f); prev.innerHTML = `<img src="${st.photo.preview}" alt="Your outfit"><button type="button" id="stPhotoX">Remove</button>`; $('#stPhotoX').onclick = () => { st.photo = null; fileIn.value = ''; prev.innerHTML = ''; }; } catch (e) { prev.textContent = 'Could not read this image.'; } };
  form.onsubmit = async (e) => {
    e.preventDefault(); const btn = $('#stGo'); const fd = new FormData(form);
    if (st.photo && !$('#stConsent').checked) { out.innerHTML = '<p class="fmsg err">Please tick the photo consent box, or remove the photo.</p>'; return; }
    X.track('studio:generate'); btn.disabled = true; const msgs = ['Reading your occasion…', 'Choosing your palette…', 'Matching jewellery & outfit…', 'Styling your hair…', 'Adding the finishing touches…']; let i = 0;
    out.innerHTML = '<div class="studio-load"><div class="spin"></div><p id="stMsg">' + msgs[0] + '</p></div>'; out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const iv = setInterval(() => { i = (i + 1) % msgs.length; const m = $('#stMsg'); if (m) m.textContent = msgs[i]; }, 2200);
    const body = { ticket: tk(), lang: (window.SapphireLang && window.SapphireLang.get()) || 'en', mode: st.mode, inputs: { occasion: st.occ, outfit: fd.get('outfit'), jewellery: [...st.jewel].join(', '), undertone: st.tone, vibe: st.vibe, hair: st.hair, notes: fd.get('notes') } };
    if (st.photo) body.image = { media_type: st.photo.media_type, data: st.photo.data };
    const r = await post('/api/style', body, 70000); clearInterval(iv); btn.disabled = false;
    if (!r.ok && r.data && r.data.error === 'join_required') { mem.clear(); out.innerHTML = ''; gateUI(); return; }
    if (!r.ok && r.data && r.data.error === 'limit_reached') { const m = mem.get(); if (m) { m.studioLeft = 0; mem.set(m); } out.innerHTML = ''; gateUI(); return; }
    if (!r.ok) { out.innerHTML = '<p class="fmsg err">' + esc(errText(r.data)) + '</p><a class="btn btn-wa sm" target="_blank" rel="noopener" href="' + esc(waLink('Hello SAPPHIRE, I want help planning my look.')) + '">Chat on WhatsApp</a>'; return; }
    { const m = mem.get(); if (m && r.data.studio_left != null) { m.studioLeft = r.data.studio_left; mem.set(m); } }
    render(r.data); gateUI();
  };
  function render(p) {
    const svc = X.C.services.find((s) => s.slug === p.recommended_service_slug) || X.C.services[0];
    const gal = X.C.gallery.filter((g) => g.category === (MODES[p.mode] || {}).gal).slice(0, 3);
    const li = (a) => (a || []).map((x) => `<li>${esc(x)}</li>`).join('');
    out.innerHTML = `<article class="look"><header><small>YOUR PERSONAL LOOK</small><h3>${esc(p.look_name)}</h3><p class="tag">${esc(p.tagline)}</p></header><p>${esc(p.summary)}</p>
    ${p.outfit_read ? `<p class="read">✦ We read your outfit: ${esc(p.outfit_read)}</p>` : ''}
    <div class="pal">${p.palette.map((c) => `<div><i style="background:${esc(c.hex)}"></i><b>${esc(c.name)}</b><small>${esc(c.where)}</small></div>`).join('')}</div>
    <div class="cols"><div><h4>Makeup</h4><ul>${li(p.makeup)}</ul></div><div><h4>Hair</h4><ul>${li(p.hair)}</ul></div></div>
    <div class="cols"><div><h4>Nails</h4><p>${esc(p.nails)}</p></div><div><h4>Mehendi</h4><p>${esc(p.mehendi)}</p></div></div>
    <p><b>Jewellery tip:</b> ${esc(p.jewellery_tip)}</p>
    <div class="cols"><div><h4>Do</h4><ul>${li(p.dos)}</ul></div><div><h4>Avoid</h4><ul>${li(p.donts)}</ul></div></div>
    ${gal.length ? `<h4>Inspiration from our work</h4><div class="insp">${gal.map((g) => `<img loading="lazy" src="${esc(X.img(g.image))}" alt="${esc(g.title)}">`).join('')}</div>` : ''}
    <p class="cap">${esc(p.caption)}</p>
    <div class="cta"><button class="btn btn-gold" id="lkBook">Book this look with SAPPHIRE</button><button class="btn btn-ghost-d" id="lkDl">Download look card</button><a class="btn btn-ghost-d" target="_blank" rel="noopener" href="${esc(waLink('Hello SAPPHIRE! My AI look plan: ' + p.look_name + ' — ' + p.tagline + '. I would like to book ' + svc.title + '.'))}">Share on WhatsApp</a><button class="btn btn-ghost-d" id="lkAgain">Design another</button></div>
    <div id="lkForm" hidden></div><p class="disc">AI-generated suggestion for inspiration. Our artists will personalise the final look at your consultation. Not medical advice.</p></article>`;
    $('#lkAgain').onclick = () => { out.innerHTML = ''; form.scrollIntoView({ behavior: 'smooth' }); };
    $('#lkDl').onclick = () => lookCard(p);
    $('#lkBook').onclick = () => { const b = $('#lkForm'); b.hidden = false; $('#lkBook').hidden = true; b.innerHTML = '<h4>Almost there — where should we call?</h4>'; b.appendChild(leadForm({ source: 'studio', service: svc.title, message: () => `AI look: ${p.look_name} — ${p.summary}`, data: () => ({ plan: p, inputs: body_inputs() }), label: 'Request appointment' })); };
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const body_inputs = () => ({ mode: st.mode, occasion: st.occ, vibe: st.vibe, undertone: st.tone, jewellery: [...st.jewel].join(', '), outfit: $('#stOutfit').value });
  draw();
}
async function lookCard(p) {
  try { await document.fonts.load('600 64px "Cormorant Garamond"'); await document.fonts.load('400 30px "Plus Jakarta Sans"'); } catch (e) {}
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#142b5e'); gr.addColorStop(1, '#081530'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#c9a86a'; g.lineWidth = 3; g.strokeRect(36, 36, W - 72, H - 72); g.lineWidth = 1; g.strokeRect(50, 50, W - 100, H - 100);
  g.textAlign = 'center'; g.fillStyle = '#c9a86a'; g.font = '600 26px "Plus Jakarta Sans", sans-serif'; g.fillText('YOUR SAPPHIRE LOOK', W / 2, 140);
  g.fillStyle = '#fff'; g.font = '600 84px "Cormorant Garamond", serif';
  const wrap = (txt, x, y, mw, lh, maxLines = 6) => { const words = String(txt).split(' '); let line = '', n = 0; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > mw && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines) return y; } else line = t; } g.fillText(line, x, y); return y + lh; };
  let y = wrap(p.look_name, W / 2, 250, 860, 92, 2);
  g.fillStyle = '#c9a86a'; g.font = 'italic 40px "Cormorant Garamond", serif'; y = wrap(p.tagline, W / 2, y + 10, 860, 50, 2);
  const n = p.palette.length, gap = Math.min(150, 860 / n), x0 = W / 2 - gap * (n - 1) / 2; y += 40;
  p.palette.forEach((col, i) => { const cx = x0 + gap * i; g.beginPath(); g.arc(cx, y + 50, 44, 0, 7); g.fillStyle = col.hex; g.fill(); g.lineWidth = 3; g.strokeStyle = '#c9a86a'; g.stroke(); g.fillStyle = '#e8ecf8'; g.font = '500 22px "Plus Jakarta Sans", sans-serif'; g.fillText(col.name.slice(0, 16), cx, y + 130); g.fillStyle = '#aab6d3'; g.font = '400 19px "Plus Jakarta Sans", sans-serif'; g.fillText(col.where.slice(0, 14), cx, y + 158); });
  y += 230; g.textAlign = 'left'; g.fillStyle = '#c9a86a'; g.font = '700 24px "Plus Jakarta Sans", sans-serif'; g.fillText('MAKEUP', 110, y); g.fillText('HAIR', 580, y);
  g.fillStyle = '#e8ecf8'; g.font = '400 27px "Plus Jakarta Sans", sans-serif';
  const col = (arr, x) => { let yy = y + 48; for (const t of arr.slice(0, 3)) { const words = ('• ' + t).split(' '); let line = ''; for (const w of words) { const tt = line ? line + ' ' + w : w; if (g.measureText(tt).width > 400 && line) { g.fillText(line, x, yy); yy += 36; line = '  ' + w; } else line = tt; } g.fillText(line, x, yy); yy += 46; } };
  col(p.makeup, 110); col(p.hair, 580);
  g.textAlign = 'center'; g.fillStyle = '#c9a86a'; g.font = '400 54px "Great Vibes", cursive'; g.fillText('Look Beautiful · Feel Confident · Be You', W / 2, H - 170);
  g.fillStyle = '#fff'; g.font = '600 34px "Cormorant Garamond", serif'; g.fillText('SAPPHIRE  ·  MUMBAI', W / 2, H - 112); g.fillStyle = '#aab6d3'; g.font = '400 22px "Plus Jakarta Sans", sans-serif'; g.fillText('sapphireforme.com  ·  AI-designed look plan', W / 2, H - 76);
  c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'sapphire-look-' + p.look_name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
}

/* ---------- Wedding beauty planner ---------- */
const PLAN = [
  [-90, 'Lock your bridal artist & start skincare', 'Share your wedding dates with SAPPHIRE so your artists are reserved. Begin a simple routine: cleanse, moisturise, sunscreen. Drink plenty of water.'],
  [-60, 'Bridal consultation & look-book', 'Finalise outfit and jewellery for each ceremony and plan every look together. Start regular hair oiling and book a trim.'],
  [-45, 'Makeup & hair trial', 'Bring outfit swatches, jewellery photos and reference looks. Decide base, eyes, lips and hairstyle. Take trial photos in daylight.'],
  [-30, 'Finalise the schedule for all events', 'Confirm the number of family members and bridesmaids to be styled and the artist arrival time for every ceremony.'],
  [-14, 'Nail art & mehendi design finalised', 'Pick nail shapes/colours to match your outfits and approve your mehendi design. Avoid trying new skincare products from now on.'],
  [-7, 'Last facial / clean-up & hair care', 'Schedule your final facial about a week before so skin settles. Keep hydrating and sleeping well.'],
  [-3, 'Waxing & grooming', 'Do hair removal 2–3 days before, not on the day, to avoid irritation.'],
  [-2, 'Mehendi day', 'Apply bridal mehendi 1–2 days before the ceremony so the colour deepens. Keep hands warm and avoid water after it dries.'],
  [-1, 'Rest & final checks', 'Sleep early, keep outfits, jewellery and accessories ready, and reconfirm artist arrival time with SAPPHIRE.'],
  [0, 'Your big day ✨', 'Eat well, stay hydrated, and enjoy every moment — your SAPPHIRE team takes care of the rest.'],
];
function initPlanner() {
  const sec = $('#planner'); sec.hidden = false; $('#navPlanner') && ($('#navPlanner').hidden = false);
  const form = $('#planForm'), out = $('#planOut'); const d = new Date(); d.setDate(d.getDate() + 1); $('#plDate').min = d.toISOString().slice(0, 10);
  form.onsubmit = (e) => {
    e.preventDefault(); X.track('planner:build'); const date = new Date($('#plDate').value + 'T09:00:00'); if (isNaN(date)) return;
    const today = new Date(); today.setHours(0, 0, 0, 0); const evs = $$('input[name=ev]:checked', form).map((x) => x.value); const groom = $('#plGroom').checked;
    const days = Math.round((date - today) / 86400000);
    const items = PLAN.map(([off, t, txt]) => { const dt = new Date(date); dt.setDate(dt.getDate() + off); return { dt, off, t, txt, past: dt < today }; });
    if (groom) items.splice(items.length - 1, 0, { dt: new Date(date.getTime() - 86400000 * 5), off: -5, t: 'Groom: haircut, beard shaping & skin prep', txt: 'Get the haircut and beard shaping done about 5 days before; plan the safa/sherwani look with SAPPHIRE.', past: false });
    items.sort((a, b) => a.dt - b.dt);
    const fmt = (x) => x.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    out.innerHTML = `<div class="plan"><h3>Your beauty countdown · ${days} day${days === 1 ? '' : 's'} to go</h3>${evs.length ? `<p class="muted">Events: ${esc(evs.join(', '))}</p>` : ''}<ol>${items.map((it) => `<li class="${it.past ? 'past' : ''}"><span>${it.past ? 'Do ASAP' : fmt(it.dt)}</span><div><b>${esc(it.t)}</b><p>${esc(it.txt)}</p></div></li>`).join('')}</ol>
    <div class="cta"><button class="btn btn-gold" id="plIcs">Add reminders to calendar</button><a class="btn btn-ghost-d" target="_blank" rel="noopener" href="${esc(waLink('Hello SAPPHIRE! My wedding is on ' + date.toDateString() + (evs.length ? ' (' + evs.join(', ') + ')' : '') + '. Please share availability.'))}">Check my date on WhatsApp</a></div>
    <div id="plLead"></div><p class="disc">General guidance only, not medical advice. Consult a dermatologist for skin concerns.</p></div>`;
    $('#plIcs').onclick = () => ics(items, date);
    const lf = leadForm({ source: 'planner', service: 'Bridal & Wedding Styling Packages', event_date: () => date.toISOString().slice(0, 10), message: () => 'Wedding planner: ' + date.toDateString() + (evs.length ? ' | ' + evs.join(', ') : '') + (groom ? ' | groom styling' : ''), label: 'Ask SAPPHIRE to hold my date', note: 'We will call to check availability for your date. No spam.' });
    $('#plLead').innerHTML = '<h4>Want SAPPHIRE to reserve your date?</h4>'; $('#plLead').appendChild(lf); out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
}
function ics(items, wedding) {
  const z = (n) => String(n).padStart(2, '0'), ds = (d) => d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate());
  const t = (s) => String(s).replace(/[\\;,]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let s = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//SAPPHIRE//Wedding Planner//EN\r\n';
  items.filter((i) => i.dt >= today).forEach((i, n) => { const nx = new Date(i.dt); nx.setDate(nx.getDate() + 1); s += `BEGIN:VEVENT\r\nUID:sapphire-${ds(wedding)}-${n}@sapphireforme.com\r\nDTSTAMP:${ds(new Date())}T000000Z\r\nDTSTART;VALUE=DATE:${ds(i.dt)}\r\nDTEND;VALUE=DATE:${ds(nx)}\r\nSUMMARY:${t('SAPPHIRE: ' + i.t)}\r\nDESCRIPTION:${t(i.txt)}\r\nBEGIN:VALARM\r\nTRIGGER:-PT12H\r\nACTION:DISPLAY\r\nDESCRIPTION:${t(i.t)}\r\nEND:VALARM\r\nEND:VEVENT\r\n`; });
  s += 'END:VCALENDAR'; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })); a.download = 'sapphire-wedding-countdown.ics'; a.click();
}

/* ---------- popup + sticky bar ---------- */
function initPopup() {
  const P = X.cfg.popup; if (store.lget('sapphire_lead') === '1') return; const seen = +store.lget('sapphire_popup') || 0; if (Date.now() - seen < 7 * 86400000) return;
  let shown = false;
  const show = () => {
    if (shown || document.body.classList.contains('chat-open') || store.lget('sapphire_lead') === '1') return; shown = true; X.track('popup:show'); store.lset('sapphire_popup', Date.now());
    const m = document.createElement('div'); m.className = 'pop'; m.innerHTML = `<div class="pop-box"><button class="mx" aria-label="Close">✕</button><small>SAPPHIRE · MUMBAI</small><h3>${esc(P.title)}</h3><p>${esc(P.text)}</p></div>`; document.body.appendChild(m);
    const box = $('.pop-box', m); box.appendChild(leadForm({ source: 'popup', message: 'Popup callback request', label: P.buttonLabel, onDone: () => setTimeout(() => m.remove(), 2500) }));
    const x = () => m.remove(); $('.mx', m).onclick = x; m.onclick = (e) => { if (e.target === m) x(); };
  };
  setTimeout(show, Math.max(3, P.delaySec) * 1000);
  if (matchMedia('(hover:hover)').matches) document.addEventListener('mouseout', (e) => { if (e.clientY <= 0 && !e.relatedTarget) show(); });
}
function initSticky() {
  const S = X.C.settings; const b = document.createElement('nav'); b.className = 'sticky'; b.setAttribute('aria-label', 'Quick actions');
  b.innerHTML = `<a href="tel:${esc(S.phone.replace(/\s/g, ''))}">📞<span>Call</span></a><a target="_blank" rel="noopener" href="${esc(waLink('Hello SAPPHIRE, I would like to book an appointment.'))}">💬<span>WhatsApp</span></a>${X.cfg.features.chat ? '<a href="#" data-open-chat>✨<span>Ask Sia</span></a>' : ''}<a href="#contact" class="bk">🗓<span>Book</span></a>`;
  document.body.appendChild(b); document.body.classList.add('has-sticky'); $$('[data-open-chat]', b).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); window.SapphireChat && window.SapphireChat.open(); }));
}


/* ---------- analytics (privacy friendly: no cookies, no personal data) ---------- */
function initTrack() {
  if (!X.API || (X.cfg.features.analytics === false)) { X.track = () => {}; return; }
  if (navigator.doNotTrack === '1') { X.track = () => {}; return; }
  const q = new URLSearchParams(location.search); const base = { src: q.get('utm_source') || q.get('src') || '', med: q.get('utm_medium') || '', camp: q.get('utm_campaign') || '', ref: document.referrer || '' };
  const sent = new Set();
  const send = (ev, once) => { if (once && sent.has(ev)) return; sent.add(ev); try { const body = JSON.stringify({ ev, path: location.pathname, ...(ev === 'pv' ? base : {}) }); if (!(navigator.sendBeacon && navigator.sendBeacon(X.API + '/api/hit', new Blob([body], { type: 'text/plain' })))) fetch(X.API + '/api/hit', { method: 'POST', body, keepalive: true }); } catch (e) {} };
  X.track = (ev) => send(ev, false); send('pv', true);
  // sections viewed
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { send('sec:' + e.target.id, true); io.unobserve(e.target); } }), { threshold: 0.35 }); $$('main section[id]').forEach((s) => io.observe(s)); }
  // scroll depth
  addEventListener('scroll', () => { const d = (scrollY + innerHeight) / document.documentElement.scrollHeight; if (d > 0.5) send('scroll:50', true); if (d > 0.9) send('scroll:90', true); }, { passive: true });
  // clicks
  document.addEventListener('click', (e) => { const a = e.target.closest('a,button'); if (!a) return; const h = a.getAttribute('href') || ''; if (/wa\.me/.test(h)) send('click:whatsapp'); else if (/^tel:/.test(h)) send('click:call'); else if (h === '#contact') send('click:book'); else if (/instagram/.test(h)) send('click:instagram'); }, true);
}

/* ---------- offer + free kit ---------- */
function initOffer() {
  const O = X.cfg.offer, sec = $('#offer'); sec.hidden = false; $('#offTitle').textContent = O.title; $('#offText').textContent = O.text;
  const box = $('#offBox'); box.appendChild(leadForm({ source: 'offer', service: 'Free consultation offer', message: 'Claimed offer: ' + O.title + ' (code ' + O.code + ')', label: O.buttonLabel, onDone: () => { X.track('offer:claim'); box.insertAdjacentHTML('beforeend', '<p style="margin-top:12px">Your code: <b style="color:#c9a86a;letter-spacing:.1em">' + esc(O.code) + '</b><br><small>Mention it when our team calls you.</small></p>'); } }));
}
const KIT = [
  ['6 months to go', ['Finalise wedding dates and book your makeup & hair artist', 'Start a simple skincare routine: cleanse, moisturise, SPF', 'Save inspiration pictures for each ceremony (not just one look)', 'Shortlist outfits and jewellery so the artist can plan colours']],
  ['3 months to go', ['Do your bridal consultation and note your skin type & allergies honestly', 'Book hair, mehendi, nails and family styling in one go', 'Begin regular hair oiling; trim ends', 'Avoid trying new treatments or heavy peels now']],
  ['6 weeks to go', ['Makeup & hairstyle trial with your actual outfit swatch and jewellery', 'Take trial photos in daylight and with flash', 'Decide base finish (dewy / satin / matte) and lip shades per event']],
  ['1 week to go', ['Final facial or clean-up about 5-7 days before (not the day before)', 'Pack your emergency kit', 'Confirm schedule, address and arrival time with your artist', 'Sleep well and hydrate']],
  ['Wedding morning', ['Eat a proper breakfast; keep water nearby', 'Wear a button-down or loose top so you do not disturb hair and makeup', 'Keep outfit, dupatta, jewellery and accessories ready in one place', 'Keep your phone charged for photos and for contacting your artist']],
];
const KITQ = ['Have you done weddings similar to mine (Marathi / Gujarati / Punjabi / Muslim / South Indian)?', 'Will you do my trial with my real outfit and jewellery?', 'Which products and brands do you use, and are they suitable for my skin type?', 'Who exactly will do my makeup — you or an assistant?', 'How do you handle long ceremonies and multiple look changes?', 'What is the exact arrival time, and what happens if there is a delay?', 'Is home service included? Any travel charges?', 'How is my date reserved, and what is the cancellation policy?', 'Can you style my mother, sisters and bridesmaids on the same day?', 'Do you carry a touch-up kit for the day?', 'Can I see unedited photos of your work in natural light?', 'What would you recommend for my skin and outfit?'];
const KITBAG = ['Compact powder & blotting papers', 'Lip colour for touch-ups', 'Safety pins, hairpins, bobby pins', 'Mini sewing kit', 'Tissues and wet wipes', 'Water bottle with straw', 'Phone charger / power bank', 'Pain relief/antacid you normally use', 'Comfortable slippers'];
function initKit() {
  const sec = $('#kit'); sec.hidden = false; const out = $('#kitOut'), box = $('#kitBox');
  box.appendChild(leadForm({ source: 'budget', service: 'Free Bridal Beauty Kit', message: 'Downloaded Bridal Beauty Kit', label: 'Unlock my free kit', note: 'We may message you wedding tips and availability. No spam.', onDone: () => {
    X.track('kit:unlock'); box.hidden = true;
    out.innerHTML = '<div class="plan" id="kitDoc"><h3>SAPPHIRE Bridal Beauty Kit</h3>' + KIT.map(([t, a]) => '<h4 style="font-family:var(--sans);color:#c9a86a;text-transform:uppercase;font-size:.8rem;letter-spacing:.12em">' + esc(t) + '</h4><ul>' + a.map((x) => '<li style="display:list-item;border:0;padding:2px 0">☐ ' + esc(x) + '</li>').join('') + '</ul>').join('') + '<h4 style="font-family:var(--sans);color:#c9a86a;text-transform:uppercase;font-size:.8rem;letter-spacing:.12em">12 questions to ask your makeup artist</h4><ol style="list-style:decimal;padding-left:20px">' + KITQ.map((x) => '<li style="display:list-item;border:0;padding:2px 0">' + esc(x) + '</li>').join('') + '</ol><h4 style="font-family:var(--sans);color:#c9a86a;text-transform:uppercase;font-size:.8rem;letter-spacing:.12em">Day-of emergency kit</h4><ul>' + KITBAG.map((x) => '<li style="display:list-item;border:0;padding:2px 0">☐ ' + esc(x) + '</li>').join('') + '</ul><p class="disc">General guidance only. SAPPHIRE · Mumbai · sapphireforme.com</p><div class="cta"><button class="btn btn-gold" id="kitPrint">Print / Save as PDF</button><a class="btn btn-ghost-d" target="_blank" rel="noopener" href="' + esc(waLink('Hello SAPPHIRE! I downloaded the Bridal Beauty Kit and want to book a consultation.')) + '">Book a consultation</a></div></div>';
    $('#kitPrint').onclick = () => { X.track('kit:print'); const w = window.open('', '_blank'); if (!w) return; w.document.write('<html><head><title>SAPPHIRE Bridal Beauty Kit</title><style>body{font:14px/1.6 Georgia,serif;max-width:720px;margin:30px auto;padding:0 20px}h3{font-size:26px}h4{margin:18px 0 4px;color:#8a6d2f;text-transform:uppercase;font-size:12px;letter-spacing:.1em}ul,ol{margin:0;padding-left:18px}li{margin:3px 0}</style></head><body>' + $('#kitDoc').innerHTML.replace(/<button[\s\S]*?<\/button>|<a [\s\S]*?<\/a>/g, '') + '</body></html>'); w.document.close(); w.focus(); w.print(); };
  } }));
}

/* ---------- booking calendar ---------- */
async function initBooking() {
  let av; try { const r = await fetch(X.API + '/api/availability'); if (!r.ok) return; av = await r.json(); } catch (e) { return; }
  const sec = $('#booking'); sec.hidden = false; const un = new Set(av.unavailable);
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const t0 = new Date(); t0.setHours(0, 0, 0, 0); const minD = new Date(t0); minD.setDate(minD.getDate() + av.minAdvanceDays); const maxD = new Date(t0); maxD.setDate(maxD.getDate() + av.horizonDays);
  let cur = new Date(minD.getFullYear(), minD.getMonth(), 1), sel = '';
  const cal = $('#bkCal'), formBox = $('#bkForm');
  function draw() {
    const y = cur.getFullYear(), m = cur.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    let g = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<b>${d}</b>`).join('') + '<span></span>'.repeat(first);
    for (let d = 1; d <= days; d++) { const dt = new Date(y, m, d), k = iso(dt), bad = dt < minD || dt > maxD || un.has(k); g += `<button type="button" data-d="${k}" class="${bad ? 'off' : ''}${k === sel ? ' on' : ''}" ${bad ? 'disabled' : ''}>${d}</button>`; }
    cal.innerHTML = `<div class="calh"><button type="button" data-n="-1" aria-label="Previous month">‹</button><b>${cur.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</b><button type="button" data-n="1" aria-label="Next month">›</button></div><div class="calg">${g}</div><p class="cald"><i class="free"></i> Available <i class="busy"></i> Unavailable</p>`;
  }
  cal.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n) { cur = new Date(cur.getFullYear(), cur.getMonth() + (+b.dataset.n), 1); draw(); return; } if (b.dataset.d) { sel = b.dataset.d; draw(); X.track('booking:date'); form(); } };
  function form() {
    const nice = new Date(sel + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    formBox.innerHTML = `<h3>${esc(nice)}</h3><label>Service<select id="bkSvc">${X.C.services.map((s) => `<option>${esc(s.title)}</option>`).join('')}<option>Bridal / Family Package</option></select></label><label>Preferred time<select id="bkTime"><option>Early morning (before 8 AM)</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></label><label>Area in Mumbai<input id="bkArea" placeholder="e.g. Andheri West" maxlength="80"></label>`;
    formBox.appendChild(leadForm({ source: 'booking', service: () => $('#bkSvc').value, event_date: () => sel, message: () => `Booking request for ${sel} (${$('#bkTime').value}) — area: ${$('#bkArea').value}`, data: () => ({ area: $('#bkArea').value, time: $('#bkTime').value }), label: 'Request this date', note: X.cfg.booking.note, onDone: () => { X.track('booking:request'); const u = new Set(); } }));
    formBox.addEventListener('submit', () => {}, { once: true });
  }
  draw();
}

/* ---------- instant date check ---------- */
async function initDateCheck() {
  let av; try { const r = await fetch(X.API + '/api/availability'); if (!r.ok) return; av = await r.json(); } catch (e) { return; }
  const sec = $('#datecheck'); if (!sec) return; sec.hidden = false; const un = new Set(av.unavailable);
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const t0 = new Date(); t0.setHours(0, 0, 0, 0); const minD = new Date(t0); minD.setDate(minD.getDate() + av.minAdvanceDays); const maxD = new Date(t0); maxD.setDate(maxD.getDate() + av.horizonDays);
  const inp = $('#dcDate'), out = $('#dcOut'); inp.min = iso(minD); inp.max = iso(maxD);
  const nice = (k) => new Date(k + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const free = (from, n) => { const r = []; const d = new Date(from); for (let i = 0; i < 120 && r.length < n; i++) { d.setDate(d.getDate() + 1); if (d >= minD && d <= maxD && !un.has(iso(d))) r.push(iso(d)); } return r; };
  function check() {
    const v = inp.value; if (!v) { out.innerHTML = ''; return; } const d = new Date(v + 'T00:00:00'); X.track('datecheck');
    if (d < minD) { out.innerHTML = '<div class="dc-res no"><h3>That date is too soon</h3><p>We need at least ' + av.minAdvanceDays + ' days notice. Please message us on WhatsApp for last-minute help.</p><a class="btn btn-wa sm" target="_blank" rel="noopener" href="' + esc(waLink('Hello SAPPHIRE, I need a last-minute booking for ' + v)) + '">WhatsApp us</a></div>'; return; }
    if (d > maxD) { out.innerHTML = '<div class="dc-res no"><h3>Bookings open later</h3><p>That date is beyond our booking window. Message us and we will note your interest.</p></div>'; return; }
    const days = Math.round((d - t0) / 86400000), months = Math.round(days / 30);
    const taken = [...un].filter((k) => k >= iso(minD) && k <= iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)) && k >= iso(new Date(d.getFullYear(), d.getMonth(), 1))).length, dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const meter = taken ? '<div class="dc-meter"><i style="width:' + Math.min(100, Math.round(taken / dim * 100)) + '%"></i></div><p style="font-size:.8rem">' + taken + ' date' + (taken > 1 ? 's' : '') + ' already full in this month.</p>' : '';
    const tip = days > 120 ? 'You are planning ahead, which is the best time to lock your trial.' : days > 45 ? 'Good timing. Book your trial soon so we can fine-tune your look.' : 'Your date is close. Reserve now so your slot is not taken.';
    if (un.has(v)) {
      const alt = free(d, 3);
      out.innerHTML = '<div class="dc-res no"><h3>That date is fully booked</h3><p><b>' + esc(nice(v)) + '</b></p><p>No artist slots are left on this date. Nearby dates that are open:</p><div class="dc-alt">' + alt.map((k) => '<button type="button" data-k="' + k + '">' + esc(new Date(k + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', weekday: 'short' })) + '</button>').join('') + '</div><a class="btn btn-wa sm" target="_blank" rel="noopener" href="' + esc(waLink('Hello SAPPHIRE, my date ' + v + ' shows as full. Can you check for a waitlist or another artist?')) + '">Ask about a waitlist</a></div>'; X.track('datecheck:full');
    } else {
      out.innerHTML = '<div class="dc-res ok"><h3>Good news! Your date is open ✓</h3><p><b>' + esc(nice(v)) + '</b></p><p>' + esc(tip) + '</p>' + meter + '<div id="dcForm"></div></div>'; X.track('datecheck:free');
      $('#dcForm', out).appendChild(leadForm({ source: 'booking', service: 'Bridal / Family Package', event_date: v, message: 'Date check: ' + v + ' shown as available', label: 'Hold this date — request callback', note: 'We will call to confirm. No payment online.' }));
    }
  }
  inp.onchange = check; $('#dcGo').onclick = check;
  out.onclick = (e) => { const b = e.target.closest('button[data-k]'); if (b) { inp.value = b.dataset.k; check(); } };
}

/* ---------- bridal readiness quiz ---------- */
const RQ = [
  ['Is your wedding date and venue confirmed?', 'Lock your date and venue first. Every other booking depends on it.'],
  ['Have you finalised your main outfit (lehenga / saree)?', 'Finalise your outfit so your artist can match base, lip and jewellery to it.'],
  ['Is your makeup artist booked, with a trial planned?', 'Book your artist and a trial 3 to 5 months ahead. Good dates fill early.'],
  ['Have you followed a simple skincare routine for 3+ months?', 'Start cleanse, moisturise and SPF now. Skin that is cared for early needs less covering.'],
  ['Is your hair plan (cut, colour, treatment) decided?', 'Do any cut, colour or treatment at least 6 weeks before. Not in the last week.'],
  ['Do you know your base finish (dewy, satin or matte) and undertone?', 'Decide your base finish and undertone at the trial. Our Style Studio can give you ideas.'],
  ['Have you planned jewellery, dupatta and draping with your artist?', 'Share photos of your jewellery and dupatta with your artist so hair and draping are planned together.'],
  ['Is your wedding-morning timeline and emergency kit ready?', 'Write a simple morning timeline and pack a touch-up kit. Our free Bridal Beauty Kit has the list.'],
];
function initReadiness() {
  const sec = $('#ready'); if (!sec) return; sec.hidden = false; const box = $('#rqBox'); let i = 0; const ans = [];
  function q() {
    if (i >= RQ.length) return done();
    box.innerHTML = '<div class="rq-p"><i style="width:' + Math.round(i / RQ.length * 100) + '%"></i></div><p style="margin:0 0 6px;font-size:.8rem;color:#778">Question ' + (i + 1) + ' of ' + RQ.length + '</p><h3>' + esc(RQ[i][0]) + '</h3><div class="rq-a"><button type="button" data-v="1">Yes</button><button type="button" data-v="0">Not yet</button></div>';
  }
  box.onclick = (e) => { const b = e.target.closest('button[data-v]'); if (!b) return; ans[i] = +b.dataset.v; if (i === 0) X.track('readiness:start'); i++; q(); };
  function done() {
    const yes = ans.filter(Boolean).length, score = Math.round(yes / RQ.length * 100);
    const tier = score >= 75 ? 'Glow-ready ✨ You are well prepared.' : score >= 40 ? 'On track. A few things to lock in.' : 'Time to start. We will help you step by step.';
    const todo = RQ.filter((_, k) => !ans[k]).map((r) => r[1]);
    box.innerHTML = '<div class="center" style="text-align:center"><div class="rq-score">' + score + '<small>/100</small></div><p style="font-weight:600;color:#081530">' + esc(tier) + '</p></div>' + (todo.length ? '<h3 style="margin-top:18px">Your to-do list</h3><ul>' + todo.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '<p>Everything is in place. Book your trial and enjoy the countdown!</p>') + '<div id="rqForm"></div><a class="btn btn-wa sm" target="_blank" rel="noopener" href="' + esc('https://wa.me/?text=' + encodeURIComponent('My Bridal Readiness Score is ' + score + '/100 on SAPPHIRE. Check yours: ' + location.origin + '/#ready')) + '">Share my score on WhatsApp</a> <button type="button" class="btn btn-line sm" id="rqAgain">Retake</button>';
    $('#rqAgain').onclick = () => { i = 0; ans.length = 0; q(); }; X.track('readiness:done');
    $('#rqForm').appendChild(leadForm({ source: 'budget', service: 'Bridal Readiness Score', message: () => 'Readiness score ' + score + '/100. Pending: ' + (todo.length ? todo.length + ' items' : 'none'), data: () => ({ score, pending: RQ.filter((_, k) => !ans[k]).map((r) => r[0]) }), label: 'Get help with my to-do list', note: 'Our team will message you tips and availability. No spam.' }));
  }
  q();
}

/* ---------- wedding-morning timeline ---------- */
function initTimeline() {
  const sec = $('#timeline'); if (!sec) return; sec.hidden = false; const f = $('#tlForm'), out = $('#tlOut');
  const hm = (m) => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM'; return ((h + 11) % 12 + 1) + ':' + String(mm).padStart(2, '0') + ' ' + ap; };
  f.onsubmit = (e) => {
    e.preventDefault(); const [H, M] = $('#tlTime').value.split(':').map(Number); if (isNaN(H)) return;
    const svcs = $$('input[type=checkbox]:checked', f).map((c) => c.value.split('|')); if (!svcs.length) { out.innerHTML = '<div class="dc-res no"><p>Please choose at least one service.</p></div>'; return; }
    const extra = Math.max(0, Math.min(10, +$('#tlExtra').value || 0)), travel = +$('#tlTravel').value;
    const ready = H * 60 + M, photoBuf = 30, setup = 15, work = svcs.reduce((a, s) => a + +s[2], 0) + extra * 30;
    let t = ready - photoBuf - work; const steps = [];
    const start = t; steps.push([start - setup - travel - 90, 'Wake up, light breakfast and water. Hair washed the night before, not the morning.']);
    if (travel) steps.push([start - setup - travel, 'Your artist leaves for your venue (allow extra for Mumbai traffic).']);
    steps.push([start - setup, 'Artist arrives and sets up near a window with good daylight.']);
    svcs.forEach((s) => { steps.push([t, s[1] + ' (about ' + s[2] + ' min)']); t += +s[2]; });
    if (extra) { steps.push([t, extra + ' family member' + (extra > 1 ? 's' : '') + ' (about 30 min each)']); t += extra * 30; }
    steps.push([t, 'Final touch-ups, outfit check and photos buffer.']); steps.push([ready, 'You are ready ✨']);
    const text = 'My wedding-morning timeline (SAPPHIRE):\n' + steps.map((s) => hm(s[0]) + ' - ' + s[1]).join('\n');
    out.innerHTML = '<div class="dc-res ok"><h3>Your timeline</h3><ul class="tl-list">' + steps.map((s) => '<li><b>' + hm(s[0]) + '</b><span>' + esc(s[1]) + '</span></li>').join('') + '</ul><p style="font-size:.8rem">Typical durations. Your SAPPHIRE artist confirms the exact plan after your trial.</p><a class="btn btn-wa sm" target="_blank" rel="noopener" href="' + esc('https://wa.me/?text=' + encodeURIComponent(window.SapphireLang ? window.SapphireLang.lines(text) : text)) + '">Share on WhatsApp</a><div id="tlLead" style="margin-top:12px"></div></div>';
    X.track('timeline:build');
    $('#tlLead', out).appendChild(leadForm({ source: 'budget', service: 'Wedding-day timeline', message: text, data: () => ({ ready: hm(ready), travel, services: svcs.map((s) => s[0]), extra }), label: 'Ask SAPPHIRE to plan my morning', note: 'We will call to confirm your date and timing.' }));
  };
}

/* ---------- Mumbai season guide ---------- */
function initSeason() {
  const sec = $('#season'); if (!sec) return; sec.hidden = false; const f = $('#ssForm'), out = $('#ssOut'), sel = $('#ssMonth');
  const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const now = new Date().getMonth(); sel.innerHTML = MN.map((m, i) => '<option value="' + i + '"' + (i === (now + 3) % 12 ? ' selected' : '') + '>' + m + '</option>').join('');
  const S = {
    winter: { name: 'Cool and dry season', months: 'Nov to Feb', feel: 'The most comfortable months for long makeup wear. Skin tends to be drier, so prep matters more than sweat-proofing.', skin: ['Start a simple moisturising routine 2 to 3 weeks before. Dry flakes show under foundation.', 'Use a hydrating primer and a satin or dewy base rather than heavy matte.', 'Lips crack easily, so exfoliate gently and use balm in the days before.'], hair: ['Dry air makes hair frizzy. Ask for a light serum finish and avoid over-spraying.', 'Open hair and soft curls hold well in this weather.'], day: ['Evening and night events can be chilly outdoors. Keep a shawl or stole ready so your outfit is not covered by a jacket at the last minute.', 'Morning mandap time can feel cold. Warm up the room before your artist begins.'] },
    summer: { name: 'Hot and humid season', months: 'Mar to May', feel: 'Heat and sweat are the main enemy. Think long-wear, light layers and shade.', skin: ['Use a mattifying or oil-control primer and set the T-zone well.', 'Pick a waterproof or long-wear base and cream blush that sits into the skin.', 'Skip heavy skin prep the night before. Keep it light so it does not turn greasy.'], hair: ['Sweat and heat make loose hair stick. A neat bun or braided style stays comfortable longer.', 'Pin dupatta and veil firmly. Sweaty hands pull them out of place.'], day: ['Schedule makeup as late as the muhurat allows, so you are not sitting in heat after you are done.', 'Carry blotting paper, a mini fan and water, and ask someone to hold them for you.'] },
    monsoon: { name: 'Monsoon season', months: 'Jun to Sep', feel: 'Rain, humidity and traffic. Waterproof products and extra travel time are the whole plan.', skin: ['Choose waterproof mascara, eyeliner and brow product. Smudge-proof eyes matter most.', 'A good primer and setting spray help makeup survive damp air.', 'Keep the base light. Heavy layers slide in humidity.'], hair: ['Humidity makes hair frizz. Ask for anti-frizz prep and a secure style such as a bun or braid.', 'Pin everything twice. Wind and damp make loose styles fall.'], day: ['Add at least 30 to 45 extra minutes to your artist travel time. Rain can stall Mumbai traffic.', 'Keep an umbrella and a spare dupatta or saree pallu ready, and plan a covered drop-off point at the venue.', 'Pack a small kit: tissues, blotting sheets, lip colour and a mini hairspray for touch-ups.'] },
    humid: { name: 'Post-monsoon humid heat', months: 'October', feel: 'The rain eases but the air stays heavy and warm. Treat it like a milder summer.', skin: ['Use an oil-control primer and a long-wear base.', 'Waterproof eye products are still a smart choice if showers return.'], hair: ['Humidity can still cause frizz. Secure styles last better than loose ones.'], day: ['Add some extra travel time in case of leftover showers.', 'Carry blotting paper and keep outdoor photo sessions short and shaded.'] }
  };
  const sea = (m) => (m >= 5 && m <= 8) ? 'monsoon' : (m >= 2 && m <= 4) ? 'summer' : m === 9 ? 'humid' : 'winter';
  f.onsubmit = (e) => {
    e.preventDefault(); const m = +sel.value, v = $('#ssVenue').value, s = S[sea(m)];
    const vt = v === 'out' ? ['Outdoor venue: ask for a shaded waiting spot for photos, and avoid long direct-sun sessions right after makeup.', 'Keep your touch-up kit with a trusted person who stays close to you.'] : v === 'mix' ? ['Going between outdoors and AC changes how skin behaves, so touch up after you enter the hall.', 'Keep a small kit with a family member for the switch.'] : ['AC halls are cool, but the journey to the venue is the hot part. Keep the car cool and avoid touching your face on the way.'];
    const li = (a) => '<ul class="ss-list">' + a.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
    const text = 'My ' + MN[m] + ' wedding plan (' + s.name + '):\n' + [].concat(s.skin, s.hair, s.day, vt).map((x) => '- ' + x).join('\n') + '\n\nvia SAPPHIRE';
    out.innerHTML = '<div class="dc-res ok"><h3>' + esc(MN[m]) + ': ' + esc(s.name) + '</h3><p>' + esc(s.feel) + '</p><h4>Makeup and skin</h4>' + li(s.skin) + '<h4>Hair and draping</h4>' + li(s.hair) + '<h4>Day plan</h4>' + li(s.day.concat(vt)) + '<p style="font-size:.8rem">General guidance for Mumbai weather. Your SAPPHIRE artist adjusts products to your skin type at the trial.</p><a class="btn btn-wa sm" target="_blank" rel="noopener" href="' + esc('https://wa.me/?text=' + encodeURIComponent(window.SapphireLang ? window.SapphireLang.lines(text) : text)) + '">Share on WhatsApp</a><div id="ssLead" style="margin-top:12px"></div></div>';
    X.track('season:view');
    $('#ssLead', out).appendChild(leadForm({ source: 'budget', service: 'Season-proof makeup plan', message: text, data: () => ({ month: MN[m], venue: v }), label: 'Book a trial for my month', note: 'We will call to confirm your date and trial.' }));
  };
}

/* ---------- install-as-app pill ---------- */
function initInstall() {
  if (store.lget('sapphire_pwa_x')) return; let ev = null;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); ev = e; const p = document.createElement('div'); p.className = 'pwa-pill'; p.innerHTML = '<span>Add SAPPHIRE to your home screen</span><button type="button" class="in">Install</button><button type="button" class="x" aria-label="Dismiss">✕</button>'; document.body.appendChild(p);
    $('.in', p).onclick = async () => { p.remove(); try { await ev.prompt(); X.track('pwa:install'); } catch (err) {} };
    $('.x', p).onclick = () => { p.remove(); store.lset('sapphire_pwa_x', '1'); };
  });
}

window.SapphireAI = {
  track(ev) { try { if (X && X.track) X.track(ev); } catch (e) {} },
  init(ctx) {
    X = ctx; const f = (X.cfg && X.cfg.features) || null; if (!f) return;
    initTrack();
    if (f.stickyBar) initSticky();
    if (f.chat) initChat();
    if (f.studio) initStudio();
    if (f.planner) initPlanner();
    if (f.popup) initPopup();
    if (f.booking) { initBooking(); initDateCheck(); }
    initInstall();
    if (f.offer && X.cfg.offer) initOffer();
    if (f.budget) { initKit(); initReadiness(); initTimeline(); initSeason(); }
    if (f.leadForm === false) { const fm = $('#form'); if (fm) fm.innerHTML = '<h3 style="color:#081530">Book via WhatsApp or call</h3><p>Please use the WhatsApp or call buttons to request your appointment.</p>'; }
  },
};
})();
