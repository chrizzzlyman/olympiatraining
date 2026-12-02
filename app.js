/* Mathe-Olympiade · Webseite zur Kartei (läuft komplett im Browser, Daten in Supabase) */
(function () {
  'use strict';
  var CFG_MISSING = !window.KK_CONFIG;
  var CFG = window.KK_CONFIG || {};
  var ICON = window.KK_ICONS || { medal: {}, medalFlat: {}, badges: {}, cats: {} };
  var KA = window.KK_AVATAR;
  var CATS = {
    zahl:   { name: 'Zahlen & Rechnen',       col: '#1D4ED8', tint: '#E6EEFD' },
    logik:  { name: 'Logik & Knobeln',        col: '#6D28D9', tint: '#EFE8FD' },
    form:   { name: 'Formen & Figuren',       col: '#15803D', tint: '#E3F4E9' },
    zaehl:  { name: 'Zählen & Möglichkeiten', col: '#B45309', tint: '#FCEEDB' },
    alltag: { name: 'Alltag & Muster',        col: '#BE185D', tint: '#FCE6EF' }
  };
  var MEDAL_NAME = { gold: 'Gold', silver: 'Silber', bronze: 'Bronze' };
  var CONFETTI = '<svg class="confetti" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<g opacity=".95"><circle cx="30" cy="30" r="5" fill="#FFC83D"/><rect x="70" y="18" width="10" height="5" rx="2" fill="#FF5C7A" transform="rotate(30 75 20)"/>' +
    '<circle cx="120" cy="160" r="4" fill="#19B394"/><rect x="330" y="30" width="11" height="5" rx="2" fill="#FFC83D" transform="rotate(-25 335 32)"/>' +
    '<circle cx="372" cy="90" r="5" fill="#FF5C7A"/><rect x="20" y="120" width="10" height="5" rx="2" fill="#19B394" transform="rotate(50 25 122)"/>' +
    '<circle cx="300" cy="170" r="4" fill="#B79CFF"/><rect x="200" y="10" width="9" height="5" rx="2" fill="#19B394" transform="rotate(-40 204 12)"/>' +
    '<circle cx="250" cy="185" r="3" fill="#FFC83D"/><rect x="360" y="150" width="10" height="5" rx="2" fill="#B79CFF" transform="rotate(20 365 152)"/>' +
    '<circle cx="60" cy="85" r="3" fill="#FFFFFF"/><circle cx="345" cy="62" r="3" fill="#FFFFFF"/><circle cx="160" cy="26" r="3" fill="#FFFFFF"/></g></svg>';
  var app = document.getElementById('app');
  var timers = [];
  var cardsCache = null;
  var memMe = null;

  // ---------- Helfer ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function stars(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
  function medal(kind, cls) { return '<span class="' + (cls || 'm') + '" aria-hidden="true">' + (ICON.medal[kind] || '') + '</span>'; }
  function flat(kind, cls) { return '<span class="' + (cls || 'm') + '" aria-hidden="true">' + (ICON.medalFlat[kind] || '') + '</span>'; }
  function nextMedal(attempts) { return attempts <= 0 ? 'gold' : attempts === 1 ? 'silver' : 'bronze'; }
  function clearTimers() { timers.forEach(clearInterval); timers = []; }
  function go(hash) { if (location.hash === hash) { render(); } else { location.hash = hash; } }
  // kleine runde Figur; size: '', 's', 'l', 'xl'; ring: 'gold' | 'silver' | 'bronze'; medalOnChest: Medaille am Hals
  function av(a, name, size, ring, medalOnChest) {
    return '<span class="av ' + (size || '') + (ring ? ' ' + ring : '') + '">' + KA.svg(a, { name: name, deco: true, medal: medalOnChest || null }) + '</span>';
  }
  function confetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
    var cols = ['#FFC83D', '#FF5C7A', '#19B394', '#7B5CF0', '#2F5BEA', '#FF9F43'];
    for (var i = 0; i < 46; i++) {
      var s = document.createElement('span');
      s.className = 'cf';
      s.style.left = (Math.random() * 100) + 'vw';
      s.style.background = cols[i % cols.length];
      s.style.animationDuration = (2.2 + Math.random() * 2) + 's';
      s.style.animationDelay = (Math.random() * 0.6) + 's';
      document.body.appendChild(s);
      setTimeout(function (el) { return function () { if (el.parentNode) { el.parentNode.removeChild(el); } }; }(s), 5400);
    }
  }

  // ---------- Angemeldetes Kind ----------
  function getMe() {
    try { var s = localStorage.getItem('kk_me'); return s ? JSON.parse(s) : memMe; } catch (e) { return memMe; }
  }
  function setMe(m) {
    memMe = m;
    try { if (m) localStorage.setItem('kk_me', JSON.stringify(m)); else localStorage.removeItem('kk_me'); } catch (e) { /* privater Modus */ }
  }
  function takeNext() {
    var n = null;
    try { n = sessionStorage.getItem('kk_next'); sessionStorage.removeItem('kk_next'); } catch (e) { /* egal */ }
    return n;
  }
  function putNext(n) { try { sessionStorage.setItem('kk_next', String(n)); } catch (e) { /* egal */ } }

  // ---------- Datenbank ----------
  // Prüft config.js: liefert null (alles gut) oder einen Fehlercode
  function cfgProblem() {
    if (CFG_MISSING) { return 'cfgload'; }
    var u = String(CFG.url || '').trim(), k = String(CFG.key || '').trim();
    if (!u || !k) { return 'config'; }
    if (!/^(https:\/\/[a-z0-9.-]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)\/?$/i.test(u) || /(^|\.)supabase\.com$/i.test(u.replace(/^https:\/\//i, '').replace(/\/$/, ''))) { return 'badurl'; }
    if (/^sb_secret_/i.test(k)) { return 'secretkey'; }
    if (k.indexOf('eyJ') === 0) {
      try {
        var pl = JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (pl && pl.role === 'service_role') { return 'secretkey'; }
      } catch (e) { /* kein lesbarer Schlüssel: egal */ }
    }
    return null;
  }
  function baseUrl() { return String(CFG.url || '').trim().replace(/\/$/, ''); }
  async function rpc(fn, args) {
    var prob = cfgProblem();
    if (prob) { throw new Error(prob); }
    var key = String(CFG.key).trim();
    var headers = { 'Content-Type': 'application/json', apikey: key };
    if (key.indexOf('eyJ') === 0) { headers.Authorization = 'Bearer ' + key; }
    var res;
    try {
      res = await fetch(baseUrl() + '/rest/v1/rpc/' + fn, { method: 'POST', headers: headers, body: JSON.stringify(args || {}) });
    } catch (e) { throw new Error('network'); }
    if (!res.ok) { throw new Error('server'); }
    return res.json();
  }
  async function authed(fn, extra) {
    var me = getMe();
    if (!me) { throw new Error('login'); }
    var r = await rpc(fn, Object.assign({ p_name: me.name, p_code: me.code }, extra || {}));
    if (r && r.ok === false && (r.error === 'wrong' || r.error === 'name' || r.error === 'code')) {
      setMe(null);
      throw new Error('login');
    }
    if (r && r.avatar && me.avatar !== r.avatar && fn !== 'kk_set_avatar') { me.avatar = r.avatar; setMe(me); }
    return r;
  }
  async function getCards() {
    if (!cardsCache) { cardsCache = await rpc('kk_cards', {}); }
    return cardsCache;
  }
  function hostOf() { try { return new URL(baseUrl()).host; } catch (e) { return ''; } }
  function errText(e) {
    var m = e && e.message;
    if (m === 'config') { return 'Die Seite ist noch nicht eingerichtet. Die Lehrkraft muss die Datei config.js ausfüllen.'; }
    if (m === 'cfgload') { return 'Die Datei config.js konnte nicht gelesen werden. Wahrscheinlich ist ein Zeichen falsch (Anführungszeichen oder Komma), oder die Datei liegt nicht im selben Ordner wie index.html.'; }
    if (m === 'badurl') { return 'Die Project URL in config.js sieht nicht richtig aus. Sie muss so aussehen: https://abcdefghijklmnopqrst.supabase.co (ohne Zusatz dahinter).'; }
    if (m === 'secretkey') { return 'In config.js steht der geheime Schlüssel. Bitte den publishable key eintragen und den geheimen Schlüssel bei Supabase erneuern.'; }
    if (m === 'network') { return 'Keine Verbindung. Bist du mit dem Internet verbunden? (Lehrkraft: Project URL in config.js prüfen, gerade eingetragen: ' + (hostOf() || 'ungültig') + '. Siehe auch ' + location.pathname + '#/test)'; }
    return 'Das hat leider nicht geklappt. Versuche es bitte gleich noch einmal.';
  }

  // ---------- Verbindungstest für die Lehrkraft ----------
  async function viewTest() {
    var rows = [];
    function row(ok, label, detail) { rows.push('<tr><td style="width:2.2rem"><b style="color:' + (ok ? 'var(--good)' : 'var(--bad)') + '">' + (ok ? 'OK' : 'X') + '</b></td><td><b>' + esc(label) + '</b><br><span class="lead">' + esc(detail) + '</span></td></tr>'); }
    mount('<div class="card"><h1>Verbindungstest</h1><p class="loading">Wird geprüft …</p></div>', '', false);
    var prob = cfgProblem();
    row(!prob, 'config.js', prob ? errText(new Error(prob)) : 'Adresse: ' + (hostOf() || '?') + ', Schlüssel: ' + (/^sb_publishable_/i.test(CFG.key || '') ? 'publishable key' : 'anderer Schlüssel (ok, wenn es der anon key ist)'));
    if (!prob) {
      var url = baseUrl() + '/rest/v1/rpc/kk_cards';
      var key = String(CFG.key).trim();
      var headers = { 'Content-Type': 'application/json', apikey: key };
      if (key.indexOf('eyJ') === 0) { headers.Authorization = 'Bearer ' + key; }
      try {
        var res = await fetch(url, { method: 'POST', headers: headers, body: '{}' });
        var body = null; try { body = await res.json(); } catch (e2) { body = null; }
        if (res.ok && Array.isArray(body)) {
          row(true, 'Datenbank erreichbar', body.length + ' Karten gefunden.');
          try {
            var t = await rpc('kk_teacher_players', { p_pw: '' });
            row(t.error !== 'setup', 'Lehrer-Passwort', t.error === 'setup' ? 'Noch nicht gesetzt. Führe in Supabase den Befehl select public.kk_set_teacher_password(\'DeinPasswort\'); aus.' : 'Ist gesetzt.');
          } catch (e3) { row(false, 'Lehrer-Passwort', 'Konnte nicht geprüft werden.'); }
        } else if (res.status === 404 || (body && body.code === 'PGRST202')) {
          row(false, 'Datenbank erreichbar, aber nicht eingerichtet', 'Die Funktion kk_cards fehlt. Führe die Datei setup.sql im SQL Editor von Supabase aus (Status ' + res.status + ').');
        } else if (res.status === 401 || res.status === 403) {
          row(false, 'Schlüssel abgelehnt', 'Der Schlüssel in config.js passt nicht zu diesem Projekt (Status ' + res.status + ').');
        } else {
          row(false, 'Unerwartete Antwort', 'Status ' + res.status + (body && body.message ? ': ' + body.message : ''));
        }
      } catch (e4) {
        row(false, 'Keine Verbindung zu ' + (hostOf() || '?'), 'Mögliche Gründe: Tippfehler in der Project URL, ein neues Projekt braucht nach dem Anlegen ein bis zwei Minuten, das Projekt ist pausiert, oder ein Schulnetz bzw. Werbeblocker sperrt supabase.co.');
      }
    }
    mount('<div class="card"><h1>Verbindungstest</h1><table><tbody>' + rows.join('') + '</tbody></table><div class="row" style="margin-top:1rem"><button class="btn blue" id="again" type="button">Noch einmal prüfen</button><a class="btn plain" href="#/">Zur Startseite</a></div></div>', '', false);
    document.getElementById('again').onclick = viewTest;
  }

  // ---------- Grundgerüst ----------
  function shell(inner, active, nav) {
    var me = getMe();
    var links = '';
    if (me && nav !== false) {
      links = '<a href="#/karten" class="' + (active === 'karten' ? 'on' : '') + '">Meine Karten</a>' +
              '<a href="#/medaillen" class="' + (active === 'medaillen' ? 'on' : '') + '">Medaillenspiegel</a>' +
              '<a href="#/figur" class="' + (active === 'figur' ? 'on' : '') + '">Meine Figur</a>' +
              '<span class="who">' + av(me.avatar, me.name, 's') + '<span class="wn">' + esc(me.name) + '</span></span><button id="logout" type="button">Abmelden</button>';
    }
    return '<header class="top"><div class="top-in"><a class="brand" href="#/">' +
      '<span class="torch" aria-hidden="true">' + (ICON.torch || '') + '</span>Mathe-Olympiade</a>' +
      '<nav class="nav">' + links + '</nav></div></header>' +
      '<div class="band" style="background-image:url(&quot;' + (ICON.meanderGold || '') + '&quot;)"></div>' +
      '<main>' + inner + '</main>' +
      '<p class="foot">Mathe-Olympiade · Knobelkartei · <a href="#/lehrer">Lehrkraft</a> · <a href="#/test">Verbindungstest</a></p>';
  }
  function mount(html, active, nav) {
    app.innerHTML = shell(html, active, nav);
    var lo = document.getElementById('logout');
    if (lo) { lo.onclick = function () { setMe(null); go('#/'); }; }
    window.scrollTo(0, 0);
  }
  function enter(r, code) {
    setMe({ name: r.name, code: code, avatar: r.avatar || '' });
    if (r.new) { try { sessionStorage.setItem('kk_welcome', code); } catch (e) { /* egal */ } }
    var nx = takeNext();
    go(nx ? '#/karte/' + nx : '#/karten');
  }

  // ---------- Anmelden (Schritt 1: Name und Code) ----------
  function viewLogin(message) {
    mount(
      '<div class="narrow"><div class="hero">' + CONFETTI + '<div class="torch-big" aria-hidden="true">' + (ICON.torch || '') + '</div>' +
      '<div class="kick">Knobelkartei · Klasse 3 und 4</div><h1>Mathe-Olympiade</h1>' +
      '<p class="lead">Löse die Knobelkarten, sammle Medaillen und lass deine Figur gegen die anderen antreten!</p></div>' +
      '<form id="f" class="card" autocomplete="off" novalidate>' +
      '<label for="nm" style="margin-top:0">Dein Spitzname</label>' +
      '<input id="nm" type="text" maxlength="16" autocapitalize="words" autocorrect="off" spellcheck="false" placeholder="z. B. Blitz-Anna" required>' +
      '<label for="cd">Dein Zahlencode (3 Ziffern)</label>' +
      '<input id="cd" class="code-in" type="tel" inputmode="numeric" pattern="[0-9]{3}" maxlength="3" placeholder="000" required>' +
      (message ? '<div class="msg bad" id="m" role="alert">' + esc(message) + '</div>' : '<div id="m"></div>') +
      '<p class="lead" style="margin:.9rem 0 1.1rem">Neu hier? Dann denk dir einen Spitznamen und einen Zahlencode aus. ' +
      'Merke dir beides gut! Bitte schreibe <b>keinen Nachnamen</b>.</p>' +
      '<button class="btn" id="go" type="submit">Los geht’s!</button></form>' +
      '<div class="legend"><span>' + medal('gold') + '1. Versuch</span><span>' + medal('silver') + '2. Versuch</span><span>' + medal('bronze') + 'ab dem 3. Versuch</span></div></div>',
      '', false);
    var f = document.getElementById('f');
    f.onsubmit = async function (ev) {
      ev.preventDefault();
      var name = document.getElementById('nm').value.trim();
      var code = document.getElementById('cd').value.trim();
      var btn = document.getElementById('go'), box = document.getElementById('m');
      btn.disabled = true;
      try {
        var r = await rpc('kk_login', { p_name: name, p_code: code });
        if (r.ok) { enter(r, code); return; }
        if (r.error === 'new') { viewAvatarStep(name, code); return; }
        box.className = 'msg bad'; box.setAttribute('role', 'alert'); box.textContent = loginText(r);
      } catch (e) {
        box.className = 'msg bad'; box.textContent = errText(e);
      }
      btn.disabled = false;
    };
  }
  function loginText(r) {
    return { name: 'Dein Spitzname braucht 2 bis 16 Buchstaben oder Zahlen.',
             code: 'Der Zahlencode besteht aus genau 3 Ziffern, zum Beispiel 482.',
             wrong: 'Das passt nicht. Entweder ist dieser Spitzname schon vergeben oder der Code stimmt nicht. Probiere es noch einmal oder nimm einen anderen Spitznamen.',
             avatar: 'Mit deiner Figur stimmt etwas nicht. Drücke bitte einmal auf „Zufall“.',
             locked: 'Zu viele Versuche. Warte bitte ' + (r.seconds || 60) + ' Sekunden.' }[r.error] || 'Das hat nicht geklappt.';
  }

  // ---------- Anmelden (Schritt 2: Figur bauen) ----------
  function viewAvatarStep(name, code) {
    mount('<div class="narrow"><div class="card"><div class="steps" aria-label="Schritt 2 von 2"><i></i><i class="on"></i></div>' +
      '<h1>Baue deine Sportfigur</h1>' +
      '<p class="lead">Hallo <b>' + esc(name) + '</b>! Dein Spitzname ist neu. Deine Figur tritt im Medaillenspiegel gegen die Figuren der anderen an.</p>' +
      '<div id="ae"></div><div id="m"></div>' +
      '<div class="row" style="margin-top:1.2rem"><button class="btn" id="ok" type="button">Los geht’s!</button><button class="btn plain" id="bk" type="button">Zurück</button></div>' +
      '<p class="lead" style="margin-top:1rem">Du warst schon einmal hier? Dann gehe zurück und prüfe deinen Spitznamen. Er muss genau so geschrieben sein wie beim ersten Mal.</p>' +
      '</div></div>', '', false);
    var ed = KA.editor(document.getElementById('ae'), null, name);
    document.getElementById('bk').onclick = function () { viewLogin(); };
    document.getElementById('ok').onclick = async function () {
      var btn = this, box = document.getElementById('m');
      btn.disabled = true;
      try {
        var r = await rpc('kk_login', { p_name: name, p_code: code, p_avatar: ed.get() });
        if (r.ok) { enter(r, code); return; }
        if (r.error === 'wrong' || r.error === 'locked' || r.error === 'name' || r.error === 'code') { viewLogin(loginText(r)); return; }
        box.className = 'msg bad'; box.textContent = loginText(r);
      } catch (e) { box.className = 'msg bad'; box.textContent = errText(e); }
      btn.disabled = false;
    };
  }

  // ---------- Meine Figur ----------
  function viewFigur() {
    var me = getMe();
    mount('<div class="narrow"><div class="card"><h1>Meine Figur</h1><p class="lead">Ändere, wie deine Sportfigur aussieht. Alle sehen sie im Medaillenspiegel.</p>' +
      '<div id="ae"></div><div id="m"></div>' +
      '<div class="row" style="margin-top:1.2rem"><button class="btn" id="sv" type="button">Speichern</button><a class="btn plain" href="#/karten">Zurück</a></div></div></div>', 'figur');
    var ed = KA.editor(document.getElementById('ae'), me.avatar || null, me.name);
    document.getElementById('sv').onclick = async function () {
      var btn = this, box = document.getElementById('m');
      btn.disabled = true;
      try {
        var r = await authed('kk_set_avatar', { p_avatar: ed.get() });
        if (r.ok) { me = getMe(); me.avatar = r.avatar; setMe(me); box.className = 'msg good'; box.textContent = 'Gespeichert! Deine neue Figur ist dabei.'; var w = document.querySelector('.who .av'); if (w) { w.innerHTML = KA.svg(me.avatar, { deco: true }); } }
        else { box.className = 'msg bad'; box.textContent = loginText(r); }
      } catch (e) { if (e.message === 'login') { return fail(e); } box.className = 'msg bad'; box.textContent = errText(e); }
      btn.disabled = false;
    };
  }

  // ---------- Meine Karten ----------
  async function viewCards() {
    mount('<p class="loading">Deine Karten werden geladen …</p>', 'karten');
    var cards, pr;
    try { cards = await getCards(); pr = await authed('kk_progress'); } catch (e) { return fail(e); }
    var me = getMe();
    var by = {}; (pr.progress || []).forEach(function (p) { by[p.nr] = p; });
    var g = 0, s = 0, b = 0;
    (pr.progress || []).forEach(function (p) { if (p.medal === 'gold') g++; else if (p.medal === 'silver') s++; else if (p.medal === 'bronze') b++; });
    var done = g + s + b;
    var welcome = '';
    try { var wc = sessionStorage.getItem('kk_welcome'); if (wc) { welcome = '<div class="msg info" style="margin-top:0;margin-bottom:1rem">Willkommen, ' + esc(me.name) + '! Dein Zahlencode ist <b>' + esc(wc) + '</b>. Merke ihn dir gut.</div>'; sessionStorage.removeItem('kk_welcome'); } } catch (e) { /* egal */ }
    var tiles = cards.map(function (c) {
      var cat = CATS[c.cat] || CATS.zahl, p = by[c.nr];
      return '<a class="tile' + (p && p.medal ? ' done' : '') + '" style="--c:' + cat.col + ';--tint:' + cat.tint + '" href="#/karte/' + c.nr + '">' +
        (p && p.medal ? '<span class="md">' + (ICON.medal[p.medal] || '') + '</span>' : '') +
        '<span class="n">' + (ICON.badges[c.nr] || c.nr) + '</span><span class="t">' + esc(c.title) + '</span><span class="st">' + stars(c.stars) + '</span></a>';
    }).join('');
    var catl = Object.keys(CATS).map(function (k) { return '<span><i style="background:' + CATS[k].col + '"></i>' + esc(CATS[k].name) + '</span>'; }).join('');
    mount(welcome + '<div class="card"><div class="sum">' + av(me.avatar, me.name, 'l') + '<div><div class="big">' + done + ' von ' + cards.length + '</div><div class="lead">Karten gelöst · ' + esc(me.name) + '</div></div>' +
      '<div class="meds"><div>' + medal('gold') + g + '</div><div>' + medal('silver') + s + '</div><div>' + medal('bronze') + b + '</div></div></div>' +
      '<div class="bar" role="img" aria-label="' + done + ' von ' + cards.length + ' Karten gelöst"><i style="width:0%" data-w="' + Math.round(100 * done / cards.length) + '"></i></div></div>' +
      '<div class="grid">' + tiles + '</div><div class="catl">' + catl + '</div>', 'karten');
    var bar = document.querySelector('.bar i');
    if (bar) { setTimeout(function () { bar.style.width = bar.getAttribute('data-w') + '%'; }, 60); }
  }

  // ---------- Eine Karte ----------
  function solutionHtml(sol) {
    if (!sol) { return ''; }
    var steps = (sol.steps || []).map(function (t) { return '<li><div>' + t + '</div></li>'; }).join('');
    return '<div class="sol"><div class="ans"><small>Die Lösung</small>' + sol.answer + '</div>' +
      '<h3 style="margin-top:1.1rem">So geht’s</h3><ol>' + steps + '</ol>' +
      (sol.svg ? '<div class="vis">' + sol.svg + '</div>' : '') +
      (sol.note ? '<div class="note">' + sol.note + '</div>' : '') + '</div>';
  }
  async function viewCard(nr) {
    mount('<p class="loading">Karte ' + esc(nr) + ' wird geladen …</p>', 'karten');
    var cards, st;
    try { cards = await getCards(); st = await authed('kk_card_state', { p_nr: nr }); } catch (e) { return fail(e); }
    var me = getMe();
    var c = cards.filter(function (x) { return x.nr === nr; })[0];
    if (!c || !st.ok) { return mount('<div class="card"><h2>Diese Karte gibt es nicht.</h2><a class="btn blue" href="#/karten">Zu meinen Karten</a></div>', 'karten'); }
    var cat = CATS[c.cat] || CATS.zahl;
    var numeric = c.hint === 'eine Zahl';
    var nav = '<div class="row noprint" style="margin-top:1.3rem">' +
      (nr < cards.length ? '<a class="btn" href="#/karte/' + (nr + 1) + '">Nächste Karte</a>' : '') +
      '<a class="btn blue" href="#/karten">Meine Karten</a><a class="btn plain" href="#/medaillen">Medaillenspiegel</a></div>';

    function head() {
      return '<div class="chead"><div class="badge">' + (ICON.badges[nr] || '') + '</div><div><div class="cat">' + esc(cat.name) + '</div>' +
        '<h1>' + esc(c.title) + '</h1><div class="stars" aria-label="' + c.stars + ' von 3 Sternen">' + stars(c.stars) + '</div></div></div>';
    }
    function question() {
      return '<div class="qbox"><div class="ql">Deine Frage zur Karte</div><div class="qt">' + esc(c.question) + '</div>' +
        '<div class="qh">Antwort: ' + esc(c.hint) + '</div></div>';
    }
    function winBlock(kind, attempts, sol, already) {
      var txt = already ? 'Das hast du schon geschafft.' :
        kind === 'gold' ? 'Gleich beim ersten Mal! Super!' : kind === 'silver' ? 'Im zweiten Versuch geschafft. Stark!' : 'Du bist drangeblieben. Das zählt!';
      return '<div class="win"><div class="stage"><span class="hop">' + av(me.avatar, me.name, 'xl', kind, kind) + '</span><div class="bigm">' + (ICON.medal[kind] || '') + '</div></div>' +
        '<h2>' + (already ? '' : 'Richtig! ') + MEDAL_NAME[kind] + '</h2><p class="lead">' + txt + '</p></div>' + solutionHtml(sol);
    }

    var style = '--c:' + cat.col + ';--tint:' + cat.tint;
    if (st.status === 'solved') {
      mount('<div style="' + style + '"><div class="card">' + head() + winBlock(st.medal, st.attempts, st.solution, true) + '</div>' + nav + '</div>', 'karten');
      return;
    }
    if (st.status === 'revealed') {
      mount('<div style="' + style + '"><div class="card">' + head() +
        '<div class="msg info">Du hast dir die Lösung angesehen. Dafür gibt es keine Medaille. Die nächste Karte schaffst du bestimmt selbst!</div>' +
        solutionHtml(st.solution) + '</div>' + nav + '</div>', 'karten');
      return;
    }

    mount('<div style="' + style + '"><div class="card" id="cardbox">' + head() + question() +
      '<form id="af" autocomplete="off" novalidate><div class="answer-row">' +
      '<input id="an" type="text" ' + (numeric ? 'inputmode="numeric"' : '') + ' autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="60" placeholder="Deine Antwort" aria-label="Deine Antwort" required>' +
      '<button class="btn" id="ab" type="submit">Prüfen</button></div></form>' +
      '<div class="next" id="nx"></div><div id="res"></div></div>' + nav + '</div>', 'karten');

    var attempts = st.attempts || 0;
    var canReveal = !!st.canReveal;
    var nx = document.getElementById('nx'), res = document.getElementById('res');
    function showNext() {
      nx.innerHTML = medal(nextMedal(attempts)) + '<span>Dein nächster Versuch zählt für <b>' + MEDAL_NAME[nextMedal(attempts)] + '</b>.</span>';
    }
    function hintBlock() {
      var h = '';
      if (attempts >= 2) { h += '<div class="msg info">Tipp: Auf der <b>Rückseite der Karte</b> steht ein Tipp für dich.</div>'; }
      if (canReveal) { h += '<div class="row" style="margin-top:.8rem"><button class="btn plain small" id="rv" type="button">Lösung ansehen (ohne Medaille)</button></div>'; }
      return h;
    }
    function bindReveal() {
      var rv = document.getElementById('rv');
      if (!rv) { return; }
      rv.onclick = async function () {
        if (!window.confirm('Möchtest du die Lösung wirklich sehen? Dann gibt es für diese Karte keine Medaille.')) { return; }
        try { await authed('kk_reveal', { p_nr: nr }); viewCard(nr); } catch (e) { fail(e); }
      };
    }
    showNext(); res.innerHTML = hintBlock(); bindReveal();

    document.getElementById('af').onsubmit = async function (ev) {
      ev.preventDefault();
      var inp = document.getElementById('an'), btn = document.getElementById('ab');
      var val = inp.value.trim();
      if (!val) { return; }
      btn.disabled = true;
      try {
        var r = await authed('kk_submit', { p_nr: nr, p_answer: val });
        if (r.correct && r.medal) {
          mount('<div style="' + style + '"><div class="card">' + head() + winBlock(r.medal, r.attempts, r.solution, !!r.already) + '</div>' + nav + '</div>', 'karten');
          if (!r.already) { confetti(); }
          return;
        }
        if (r.correct && r.revealed) { viewCard(nr); return; }
        attempts = r.attempts || attempts + 1; canReveal = !!r.canReveal;
        var box = document.getElementById('cardbox');
        box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
        res.innerHTML = '<div class="msg bad" role="alert">Noch nicht ganz. Lies die Frage noch einmal genau und versuche es wieder!</div>' + hintBlock();
        bindReveal(); showNext(); inp.select();
      } catch (e) { if (e.message !== 'login') { res.innerHTML = '<div class="msg bad">' + esc(errText(e)) + '</div>'; } else { return fail(e); } }
      btn.disabled = false;
    };
    document.getElementById('an').focus();
  }

  // ---------- Medaillenspiegel ----------
  async function viewBoard() {
    mount('<p class="loading">Der Medaillenspiegel wird geladen …</p>', 'medaillen');
    var first = true;
    async function load() {
      var r, cards;
      try { cards = await getCards(); r = await authed('kk_leaderboard'); } catch (e) { return fail(e); }
      var rows = r.rows || [];
      var maxP = Math.max(1, 3 * cards.length);
      rows.forEach(function (x) { x.rank = 1 + rows.filter(function (y) { return y.points > x.points; }).length; });
      var top = rows.filter(function (x) { return x.points > 0; }).slice(0, 3);
      var pod = '';
      if (top.length) {
        var order = top.length >= 3 ? [1, 0, 2] : top.length === 2 ? [1, 0] : [0];
        pod = '<div class="podium">' + order.map(function (i) {
          var x = top[i]; var k = ['gold', 'silver', 'bronze'][i];
          return '<div class="pod p' + (i + 1) + (x.me ? ' me' : '') + '"><div class="nm">' + esc(x.name) + '</div>' + av(x.avatar, x.name, 'l', k) + medal(k) +
            '<div class="blk">' + (i + 1) + '<small>' + x.points + ' Punkte</small></div></div>';
        }).join('') + '</div>';
      }
      // Laufbahn: die ersten 8 und das eigene Kind
      var lane = rows.slice(0, 8);
      var mine = rows.filter(function (x) { return x.me; })[0];
      if (mine && lane.indexOf(mine) < 0) { lane.push(mine); }
      var lanes = lane.map(function (x) {
        var p = Math.min(1, x.points / maxP);
        return '<div class="lane' + (x.me ? ' me' : '') + '"><span class="ln">' + x.rank + '</span><span class="lnm">' + esc(x.name) + '</span>' +
          '<div class="trk"><i class="fin"></i><div class="runner' + (p > 0.8 ? ' fr' : '') + '" style="--p:' + p.toFixed(3) + '">' + av(x.avatar, x.name, '') + '<span class="pt">' + x.points + '</span></div></div></div>';
      }).join('');
      var body = rows.map(function (x) {
        return '<tr class="' + (x.me ? 'me' : '') + '"><td><span class="rk">' + x.rank + '</span></td><td><span class="nmc">' + av(x.avatar, x.name, 's') + '<span>' + esc(x.name) + (x.me ? ' (du)' : '') + '</span></span></td>' +
          '<td class="num"><span class="mm">' + flat('gold') + x.gold + '</span></td><td class="num"><span class="mm">' + flat('silver') + x.silver + '</span></td>' +
          '<td class="num"><span class="mm">' + flat('bronze') + x.bronze + '</span></td><td class="num hm">' + x.solved + '</td><td class="num"><b>' + x.points + '</b></td></tr>';
      }).join('');
      mount('<h1>Medaillenspiegel</h1><p class="lead">Gold zählt 3 Punkte, Silber 2 und Bronze 1. Wer rennt am weitesten?</p>' + pod +
        '<div class="card" style="margin-top:1.2rem"><h3>Die Laufbahn</h3><div class="lanes" id="lanes">' +
        (lanes || '<p class="lead">Noch ist niemand angemeldet.</p>') + '</div><div class="tl">Das Ziel ist ganz rechts: ' + maxP + ' Punkte, also alle Karten mit Gold.</div></div>' +
        '<div class="card wide" style="margin-top:1.2rem"><table><thead><tr><th>Platz</th><th>Sportler</th><th class="num">Gold</th><th class="num">Silber</th><th class="num">Bronze</th><th class="num hm">Karten</th><th class="num">Punkte</th></tr></thead><tbody>' +
        (body || '<tr><td colspan="7">Noch hat niemand eine Medaille. Sei der Erste!</td></tr>') + '</tbody></table></div>' +
        '<div class="row noprint" style="margin-top:1.1rem"><button class="btn blue" id="rf" type="button">Neu laden</button><a class="btn plain" href="#/karten">Meine Karten</a></div>', 'medaillen');
      var ln = document.getElementById('lanes');
      if (first) { requestAnimationFrame(function () { requestAnimationFrame(function () { ln.classList.add('go'); }); }); } else { ln.classList.add('go'); }
      first = false;
      document.getElementById('rf').onclick = load;
    }
    await load();
    timers.push(setInterval(function () { if (location.hash.indexOf('#/medaillen') === 0) { load(); } }, 30000));
  }

  // ---------- Lehrkraft ----------
  function tpw() { try { return sessionStorage.getItem('kk_tpw'); } catch (e) { return null; } }
  function setTpw(v) { try { if (v) sessionStorage.setItem('kk_tpw', v); else sessionStorage.removeItem('kk_tpw'); } catch (e) { /* egal */ } }
  function tmsg(r) {
    return { setup: 'Der Lehrerzugang ist noch nicht eingerichtet. Setze das Lehrer-Passwort in der Datenbank (siehe Anleitung).',
             wrong: 'Das Passwort stimmt nicht.', locked: 'Zu viele Versuche. Bitte warte ' + (r.seconds || 30) + ' Sekunden.',
             code: 'Der Code muss aus genau 3 Ziffern bestehen.' }[r.error] || 'Das hat nicht geklappt.';
  }
  function viewTeacherLogin(message) {
    if (!message && cfgProblem()) { message = errText(new Error(cfgProblem())); }
    mount('<div class="narrow"><div class="card"><h1>Lehrkraft</h1><p class="lead">Hier siehst du die Namen und Zahlencodes deiner Kinder.</p>' +
      '<form id="tf" novalidate><label for="tp">Lehrer-Passwort</label><input id="tp" type="password" autocomplete="current-password" required>' +
      (message ? '<div class="msg bad">' + esc(message) + '</div>' : '') +
      '<div class="row" style="margin-top:1.1rem"><button class="btn blue" type="submit">Anmelden</button><a class="btn plain" href="#/">Zurück</a></div></form></div></div>', '', false);
    document.getElementById('tf').onsubmit = async function (ev) {
      ev.preventDefault();
      var pw = document.getElementById('tp').value;
      try {
        var r = await rpc('kk_teacher_players', { p_pw: pw });
        if (r.ok) { setTpw(pw); viewTeacher(r); } else { viewTeacherLogin(tmsg(r)); }
      } catch (e) { viewTeacherLogin(errText(e)); }
    };
  }
  function fmtDate(s) {
    if (!s) { return '–'; }
    var d = new Date(s);
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  }
  async function viewTeacher(first) {
    var pw = tpw();
    if (!pw) { return viewTeacherLogin(); }
    var r = first;
    if (!r) {
      try { r = await rpc('kk_teacher_players', { p_pw: pw }); } catch (e) { return viewTeacherLogin(errText(e)); }
    }
    if (!r.ok) { setTpw(null); return viewTeacherLogin(tmsg(r)); }
    var rows = r.rows || [];
    var body = rows.map(function (x) {
      return '<tr><td><span class="nmc">' + av(x.avatar, x.name, 's') + '<b>' + esc(x.name) + '</b></span></td><td><span class="code">' + esc(x.code) + '</span></td>' +
        '<td class="num"><span class="mm">' + flat('gold') + x.gold + '</span> <span class="mm">' + flat('silver') + x.silver + '</span> <span class="mm">' + flat('bronze') + x.bronze + '</span></td>' +
        '<td class="num">' + x.solved + '</td><td class="num">' + x.tries + '</td><td>' + fmtDate(x.last_seen) + '</td>' +
        '<td class="noprint"><div class="acts"><button class="btn plain small" data-a="code" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '">Code ändern</button>' +
        '<button class="btn plain small" data-a="reset" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '">Fortschritt löschen</button>' +
        '<button class="btn danger small" data-a="del" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '">Kind löschen</button></div></td></tr>';
    }).join('');
    mount('<h1>Lehrkraft: Kinder und Zahlencodes</h1>' +
      '<div class="t-tools"><button class="btn blue small" id="tr" type="button">Neu laden</button><button class="btn plain small" id="tp2" type="button">Liste drucken</button>' +
      '<button class="btn plain small" id="tc" type="button">Als Tabelle (CSV) laden</button><button class="btn plain small" id="to" type="button">Abmelden</button></div>' +
      '<div class="card wide"><table><thead><tr><th>Spitzname</th><th>Code</th><th class="num">Medaillen</th><th class="num">Karten</th><th class="num">Versuche</th><th>Zuletzt aktiv</th><th class="noprint">Aktionen</th></tr></thead><tbody>' +
      (body || '<tr><td colspan="7">Noch hat sich kein Kind angemeldet.</td></tr>') + '</tbody></table></div>' +
      '<div class="card noprint" style="margin-top:1.2rem"><h3>Neues Schuljahr?</h3><p class="lead">Löscht alle Kinder samt Fortschritt. Das geht nicht rückgängig.</p>' +
      '<button class="btn danger small" id="tw" type="button" style="margin-top:.6rem">Alle Kinder löschen</button></div>', '', false);

    async function act(fn, args) {
      try {
        var rr = await rpc(fn, Object.assign({ p_pw: pw }, args));
        if (!rr.ok) { window.alert(tmsg(rr)); if (rr.error === 'wrong' || rr.error === 'setup') { setTpw(null); } return viewTeacher(); }
        viewTeacher();
      } catch (e) { window.alert(errText(e)); }
    }
    document.getElementById('tr').onclick = function () { viewTeacher(); };
    document.getElementById('tp2').onclick = function () { window.print(); };
    document.getElementById('to').onclick = function () { setTpw(null); go('#/'); };
    document.getElementById('tc').onclick = function () {
      var lines = ['Name;Code;Gold;Silber;Bronze;Karten;Versuche'].concat(rows.map(function (x) {
        return [x.name, x.code, x.gold, x.silver, x.bronze, x.solved, x.tries].join(';');
      }));
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = 'mathe-olympiade-kinder.csv'; document.body.appendChild(a); a.click(); a.remove();
    };
    document.getElementById('tw').onclick = function () {
      if (window.prompt('Zum Bestätigen bitte LÖSCHEN eintippen. Danach sind alle Kinder und ihr Fortschritt weg.') === 'LÖSCHEN') { act('kk_teacher_wipe', {}); }
    };
    Array.prototype.forEach.call(document.querySelectorAll('button[data-a]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-id'), n = b.getAttribute('data-n'), a = b.getAttribute('data-a');
        if (a === 'code') {
          var c = window.prompt('Neuer Zahlencode für ' + n + ' (3 Ziffern):');
          if (c !== null) { act('kk_teacher_set_code', { p_id: id, p_code: c.trim() }); }
        } else if (a === 'reset') {
          if (window.confirm('Den ganzen Fortschritt von ' + n + ' löschen?')) { act('kk_teacher_reset', { p_id: id }); }
        } else if (window.confirm(n + ' wirklich löschen (mit Fortschritt)?')) { act('kk_teacher_delete', { p_id: id }); }
      };
    });
  }

  // ---------- Fehler / Router ----------
  function fail(e) {
    if (e && e.message === 'login') { return viewLogin('Bitte melde dich noch einmal an.'); }
    mount('<div class="card"><h2>Hoppla!</h2><div class="msg bad">' + esc(errText(e)) + '</div><div class="row" style="margin-top:1rem"><a class="btn blue" href="#/">Zur Startseite</a></div></div>', '');
  }
  function render() {
    clearTimers();
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/'), page = parts[0], arg = parts[1];
    var me = getMe();
    if (page === 'lehrer') { return viewTeacher(); }
    if (page === 'test') { return viewTest(); }
    if (!me) {
      if (page === 'karte' && /^\d+$/.test(arg || '')) { putNext(arg); }
      return viewLogin();
    }
    if (page === 'karte' && /^\d+$/.test(arg || '')) { return viewCard(parseInt(arg, 10)); }
    if (page === 'medaillen') { return viewBoard(); }
    if (page === 'figur') { return viewFigur(); }
    return viewCards();
  }

  // Einstieg über den QR-Code: ...?k=7
  (function entry() {
    var m = /[?&]k=(\d{1,2})(?:&|$)/.exec(location.search);
    if (m) {
      var n = parseInt(m[1], 10);
      if (n >= 1 && n <= 30) {
        try { history.replaceState(null, '', location.pathname + '#/karte/' + n); } catch (e) { location.hash = '#/karte/' + n; }
      }
    }
  })();
  window.addEventListener('hashchange', render);
  render();
})();
