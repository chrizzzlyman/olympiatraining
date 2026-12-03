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
  var CAT_ORDER = ['zahl', 'logik', 'form', 'zaehl', 'alltag'];
  var MEDAL_NAME = { gold: 'Gold', silver: 'Silber', bronze: 'Bronze' };
  var KINDS = ['gold', 'silver', 'bronze'];
  var HERO_AVATARS = ['3-3-0-0-4-0', '1-4-1-1-1-2', '0-1-2-1-2-3', '4-5-0-2-7-0'];
  var SVGI = function (d) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var I = {
    grid: SVGI('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
    trophy: SVGI('<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/><path d="M12 14v4M8 21h8M9.5 18h5"/>'),
    person: SVGI('<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>'),
    out: SVGI('<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5"/><path d="M15 8l4 4-4 4M19 12H9"/>'),
    left: SVGI('<path d="M15 5l-7 7 7 7"/>'),
    right: SVGI('<path d="M9 5l7 7-7 7"/>'),
    flag: SVGI('<path d="M5 21V4M5 5h12l-2 4 2 4H5"/>')
  };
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
  function av(a, name, size, ring, medalOnChest) {
    return '<span class="av ' + (size || '') + (ring ? ' ' + ring : '') + '">' + KA.svg(a, { name: name, deco: true, medal: medalOnChest || null }) + '</span>';
  }
  function confetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
    var cols = ['#FFC83D', '#FF5C7A', '#19B394', '#7B5CF0', '#2F5BEA', '#FF9F43'];
    for (var i = 0; i < 56; i++) {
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

  // ---------- Rahmen ----------
  var FOOT = '<p class="foot">Mathe-Olympiade · Knobelkartei · <a href="#/lehrer">Lehrkraft</a> · <a href="#/test">Verbindungstest</a></p>';
  function logoHtml() { return '<a class="logo" href="#/"><span class="torch" aria-hidden="true">' + (ICON.torch || '') + '</span><span>Mathe-<br>Olympiade</span></a>'; }
  // Mit Seitenleiste (PC) und Tab-Leiste (Handy)
  function mountApp(inner, active) {
    var me = getMe();
    var nav = [['karten', '#/karten', I.grid, 'Meine Karten', 'Karten'], ['medaillen', '#/medaillen', I.trophy, 'Medaillenspiegel', 'Medaillen'], ['figur', '#/figur', I.person, 'Meine Figur', 'Figur']];
    var menu = nav.map(function (n) { return '<a href="' + n[1] + '" class="' + (active === n[0] ? 'on' : '') + '">' + n[2] + '<span>' + n[3] + '</span></a>'; }).join('');
    var tabs = nav.map(function (n) { return '<a href="' + n[1] + '" class="' + (active === n[0] ? 'on' : '') + '">' + n[2] + '<span>' + n[4] + '</span></a>'; }).join('');
    app.innerHTML = '<div class="app"><aside class="side">' + logoHtml() + '<nav class="menu" aria-label="Hauptmenü">' + menu + '</nav>' +
      '<div class="me"><div class="who">' + av(me.avatar, me.name, '') + '<span style="min-width:0"><b>' + esc(me.name) + '</b><small>Angemeldet</small></span></div>' +
      '<button type="button" class="logout">' + I.out + 'Abmelden</button></div></aside>' +
      '<div class="main"><header class="mtop">' + logoHtml() + '<span class="who">' + av(me.avatar, me.name, 's') + '<button type="button" class="logout">Abmelden</button></span></header>' +
      '<div class="wrap">' + inner + '</div>' + FOOT + '</div><nav class="tabbar" aria-label="Hauptmenü">' + tabs + '</nav></div>';
    Array.prototype.forEach.call(app.querySelectorAll('.logout'), function (b) { b.onclick = function () { setMe(null); go('#/'); }; });
    window.scrollTo(0, 0);
  }
  // Ohne Seitenleiste (Lehrkraft, Test, Figur bauen)
  function mountPlain(inner, wide) {
    app.innerHTML = '<div class="pageshell"><header class="tbar">' + logoHtml() + '<nav class="tr"><a href="#/">Zur Startseite</a></nav></header>' +
      '<div class="wrap' + (wide ? ' full' : '') + '">' + inner + '</div>' + FOOT + '</div>';
    window.scrollTo(0, 0);
  }
  function enter(r, code) {
    setMe({ name: r.name, code: code, avatar: r.avatar || '' });
    if (r.new) { try { sessionStorage.setItem('kk_welcome', code); } catch (e) { /* egal */ } }
    var nx = takeNext();
    go(nx ? '#/karte/' + nx : '#/karten');
  }

  // ---------- Anmelden (Schritt 1: Vorname und Code) ----------
  function viewLogin(message) {
    var heroAv = HERO_AVATARS.map(function (a) { return av(a, '', 'l'); }).join('');
    app.innerHTML = '<div class="login"><section class="lhero">' + CONFETTI +
      '<div class="torch-big" aria-hidden="true">' + (ICON.torch || '') + '</div>' +
      '<div><div class="kick">Knobelkartei · 30 Karten</div><h1>Mathe-<br>Olympiade</h1>' +
      '<p>Löse die Knobelkarten, sammle Medaillen und lass deine Figur gegen die anderen antreten!</p></div>' +
      '<div class="feat"><div>' + medal('gold') + '<span>Beim ersten Versuch richtig? Dann gibt es Gold.</span></div>' +
      '<div class="fa" style="gap:.5rem">' + heroAv + '</div>' +
      '<div>' + medal('bronze') + '<span>Baue deine eigene Sportfigur und lauf im Medaillenspiegel um die Wette.</span></div></div></section>' +
      '<section class="lform"><div style="width:100%;max-width:460px"><form id="f" class="panel" autocomplete="off" novalidate>' +
      '<h2 style="margin-bottom:.2rem">Anmelden</h2><p class="lead">Neu hier? Dann legst du gleich ein Konto an.</p>' +
      '<label for="nm">Dein Vorname</label>' +
      '<input id="nm" type="text" maxlength="16" autocapitalize="words" autocorrect="off" spellcheck="false" placeholder="z. B. Anna" required>' +
      '<label for="cd">Dein Zahlencode (3 Ziffern)</label>' +
      '<input id="cd" class="code-in" type="tel" inputmode="numeric" pattern="[0-9]{3}" maxlength="3" placeholder="000" required>' +
      (message ? '<div class="msg bad" id="m" role="alert">' + esc(message) + '</div>' : '<div id="m"></div>') +
      '<p class="lead" style="margin:.9rem 0 1.2rem">Schreibe nur deinen <b>Vornamen</b>, keinen Nachnamen. Gibt es in deiner Klasse noch ein Kind mit deinem Vornamen? ' +
      'Dann hänge den ersten Buchstaben deines Nachnamens an, zum Beispiel <b>Anna K</b>. Denk dir einen Zahlencode aus und merke ihn dir gut!</p>' +
      '<button class="btn big" id="go" type="submit" style="width:100%">Los geht’s!</button>' +
      '<div class="legend"><span>' + medal('gold') + '1. Versuch</span><span>' + medal('silver') + '2. Versuch</span><span>' + medal('bronze') + 'ab 3. Versuch</span></div></form>' +
      FOOT + '</div></section></div>';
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
    return { name: 'Dein Vorname braucht 2 bis 16 Zeichen und keine Sonderzeichen.',
             code: 'Der Zahlencode besteht aus genau 3 Ziffern, zum Beispiel 482.',
             wrong: 'Das passt nicht. Entweder ist dieser Vorname schon vergeben (dann hänge den ersten Buchstaben deines Nachnamens an, zum Beispiel Anna K) oder der Code stimmt nicht.',
             avatar: 'Mit deiner Figur stimmt etwas nicht. Drücke bitte einmal auf „Zufall“.',
             locked: 'Zu viele Versuche. Warte bitte ' + (r.seconds || 60) + ' Sekunden.' }[r.error] || 'Das hat nicht geklappt.';
  }

  // ---------- Anmelden (Schritt 2: Figur bauen) ----------
  function viewAvatarStep(name, code) {
    app.innerHTML = '<div class="pageshell"><div class="studio-page"><div class="panel"><div class="steps" aria-label="Schritt 2 von 2"><i></i><i class="on"></i></div>' +
      '<div class="pagehead" style="margin-bottom:1rem"><div><h1>Baue deine Sportfigur</h1>' +
      '<p>Hallo <b>' + esc(name) + '</b>! Du bist neu. Deine Figur tritt im Medaillenspiegel gegen die Figuren der anderen an.</p></div></div>' +
      '<div id="ae"></div><div id="m"></div>' +
      '<div class="row" style="margin-top:1.4rem"><button class="btn big" id="ok" type="button">Los geht’s!</button><button class="btn plain" id="bk" type="button">Zurück</button></div>' +
      '<p class="lead" style="margin-top:1rem">Du warst schon einmal hier? Dann gehe zurück und prüfe deinen Vornamen. Er muss genau so geschrieben sein wie beim ersten Mal.</p>' +
      '</div></div></div>';
    window.scrollTo(0, 0);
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
    mountApp('<div class="pagehead"><div><h1>Meine Figur</h1><p>Bau dir deine Sportfigur um. Alle sehen sie im Medaillenspiegel.</p></div></div>' +
      '<div id="ae"></div><div id="m"></div>' +
      '<div class="row" style="margin-top:1.4rem"><button class="btn big" id="sv" type="button">Speichern</button><a class="btn plain" href="#/karten">Zurück</a></div>', 'figur');
    var ed = KA.editor(document.getElementById('ae'), me.avatar || null, me.name);
    document.getElementById('sv').onclick = async function () {
      var btn = this, box = document.getElementById('m');
      btn.disabled = true;
      try {
        var r = await authed('kk_set_avatar', { p_avatar: ed.get() });
        if (r.ok) {
          me = getMe(); me.avatar = r.avatar; setMe(me);
          box.className = 'msg good'; box.textContent = 'Gespeichert! Deine neue Figur ist dabei.';
          Array.prototype.forEach.call(app.querySelectorAll('.side .me .av, .mtop .av'), function (w) { w.innerHTML = KA.svg(me.avatar, { deco: true }); });
        } else { box.className = 'msg bad'; box.textContent = loginText(r); }
      } catch (e) { if (e.message === 'login') { return fail(e); } box.className = 'msg bad'; box.textContent = errText(e); }
      btn.disabled = false;
    };
  }

  // ---------- Meine Karten ----------
  async function viewCards() {
    mountApp('<p class="loading">Deine Karten werden geladen …</p>', 'karten');
    var cards, pr, board = null;
    try { cards = await getCards(); pr = await authed('kk_progress'); } catch (e) { return fail(e); }
    try { board = await authed('kk_leaderboard'); } catch (e2) { board = null; }
    var me = getMe();
    var by = {}; (pr.progress || []).forEach(function (p) { by[p.nr] = p; });
    var g = 0, s = 0, b = 0;
    (pr.progress || []).forEach(function (p) { if (p.medal === 'gold') g++; else if (p.medal === 'silver') s++; else if (p.medal === 'bronze') b++; });
    var done = g + s + b, total = cards.length;
    var welcome = '';
    try { var wc = sessionStorage.getItem('kk_welcome'); if (wc) { welcome = '<div class="msg info" style="margin:0 0 1.2rem">Willkommen, ' + esc(me.name) + '! Dein Zahlencode ist <b>' + esc(wc) + '</b>. Merke ihn dir gut.</div>'; sessionStorage.removeItem('kk_welcome'); } } catch (e3) { /* egal */ }

    var nxt = cards.filter(function (c) { var p = by[c.nr]; return !(p && (p.medal || p.revealed)); })[0];
    var rankHtml = '';
    if (board && board.rows) {
      var mine = board.rows.filter(function (x) { return x.me; })[0];
      if (mine) {
        var rk = 1 + board.rows.filter(function (y) { return y.points > mine.points; }).length;
        rankHtml = '<div class="rank">' + I.trophy + '<span>Du bist auf <b>Platz ' + rk + '</b> von ' + board.rows.length + ' mit ' + mine.points + ' Punkten.</span></div>';
      }
    }
    var cta = nxt
      ? '<div class="kick">Weiter geht’s</div><a class="nxt" href="#/karte/' + nxt.nr + '" style="text-decoration:none;color:inherit"><span class="badge">' + (ICON.badges[nxt.nr] || nxt.nr) + '</span><span><b>' + esc(nxt.title) + '</b><span class="lead">' + esc((CATS[nxt.cat] || CATS.zahl).name) + ' · ' + stars(nxt.stars) + '</span></span></a>' +
        '<a class="btn blue" href="#/karte/' + nxt.nr + '">Karte ' + nxt.nr + ' knobeln ' + I.right + '</a>'
      : '<div class="kick">Geschafft</div><b style="font-size:1.3rem">Du bist ein Knobel-Champion!</b><span class="lead">Alle Karten sind erledigt.</span><a class="btn blue" href="#/medaillen">Zum Medaillenspiegel ' + I.right + '</a>';

    var C = 2 * Math.PI * 52;
    var ring = '<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="12"/>' +
      '<circle class="fg" cx="60" cy="60" r="52" fill="none" stroke="#FFC83D" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-off="' + (C * (1 - done / Math.max(1, total))).toFixed(1) + '"/></svg>' +
      '<div class="rt"><b>' + done + '</b><small>von ' + total + '</small></div></div>';

    var secs = CAT_ORDER.map(function (k) {
      var cat = CATS[k], list = cards.filter(function (c) { return c.cat === k; });
      if (!list.length) { return ''; }
      var dn = list.filter(function (c) { return by[c.nr] && by[c.nr].medal; }).length;
      var tiles = list.map(function (c) {
        var p = by[c.nr], solved = !!(p && p.medal);
        return '<a class="tile ' + (solved ? 'done' : 'open') + '" style="--c:' + cat.col + ';--tint:' + cat.tint + '" href="#/karte/' + c.nr + '">' +
          (solved ? '<span class="md">' + (ICON.medal[p.medal] || '') + '</span>' : '') +
          '<span class="n">' + (ICON.badges[c.nr] || c.nr) + '</span><span class="t">' + esc(c.title) + '</span><span class="st">' + stars(c.stars) + '</span></a>';
      }).join('');
      return '<section class="catsec" style="--c:' + cat.col + ';--tint:' + cat.tint + '"><div class="cathead"><span class="bar3"></span><h2>' + esc(cat.name) + '</h2><span class="cnt">' + dn + ' von ' + list.length + '</span></div><div class="tiles">' + tiles + '</div></section>';
    }).join('');

    mountApp(welcome +
      '<div class="dash"><section class="hero2">' + CONFETTI + av(me.avatar, me.name, 'xl') +
      '<div class="hi"><h1>Hallo, ' + esc(me.name) + '!</h1><p class="lead">Schön, dass du knobelst.</p>' +
      '<div class="mstats"><span class="mstat">' + medal('gold') + g + '</span><span class="mstat">' + medal('silver') + s + '</span><span class="mstat">' + medal('bronze') + b + '</span></div></div>' + ring + '</section>' +
      '<section class="panel cta">' + cta + rankHtml + '</section></div>' +
      '<div class="filter"><h2 style="margin:0">Alle Knobelkarten</h2><div class="chips" role="group" aria-label="Karten filtern"><button class="chip on" data-f="all" type="button">Alle</button><button class="chip" data-f="open" type="button">Noch offen</button><button class="chip" data-f="done" type="button">Geschafft</button></div></div>' +
      '<div id="secs">' + secs + '</div>', 'karten');

    var fg = app.querySelector('.ring circle.fg');
    if (fg) { setTimeout(function () { fg.style.strokeDashoffset = fg.getAttribute('data-off'); }, 80); }
    Array.prototype.forEach.call(app.querySelectorAll('.chip'), function (ch) {
      ch.onclick = function () {
        var f = ch.getAttribute('data-f');
        Array.prototype.forEach.call(app.querySelectorAll('.chip'), function (c2) { c2.classList.toggle('on', c2 === ch); });
        Array.prototype.forEach.call(app.querySelectorAll('.tile'), function (t) {
          t.classList.toggle('hide', (f === 'open' && t.classList.contains('done')) || (f === 'done' && !t.classList.contains('done')));
        });
        Array.prototype.forEach.call(app.querySelectorAll('.catsec'), function (sec) {
          sec.classList.toggle('hide', !sec.querySelector('.tile:not(.hide)'));
        });
      };
    });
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
  function slotsHtml(attempts, earned) {
    var cur = KINDS.indexOf(nextMedal(attempts));
    return '<div class="slots">' + KINDS.map(function (k, i) {
      var cls = earned ? (k === earned ? 'got' : 'gone') : (i < cur ? 'gone' : i === cur ? 'cur' : '');
      var lab = i === 0 ? '1. Versuch' : i === 1 ? '2. Versuch' : 'ab 3. Versuch';
      return '<div class="slot ' + cls + '">' + medal(k) + '<small>' + lab + '</small></div>';
    }).join('') + '</div>';
  }
  async function viewCard(nr) {
    mountApp('<p class="loading">Karte ' + esc(nr) + ' wird geladen …</p>', 'karten');
    var cards, st;
    try { cards = await getCards(); st = await authed('kk_card_state', { p_nr: nr }); } catch (e) { return fail(e); }
    var me = getMe();
    var c = cards.filter(function (x) { return x.nr === nr; })[0];
    if (!c || !st.ok) { return mountApp('<div class="panel"><h2>Diese Karte gibt es nicht.</h2><a class="btn blue" href="#/karten">Zu meinen Karten</a></div>', 'karten'); }
    var cat = CATS[c.cat] || CATS.zahl;
    var numeric = c.hint === 'eine Zahl';
    var style = '--c:' + cat.col + ';--tint:' + cat.tint;

    function crumb() {
      return '<div class="crumb"><a href="#/karten">Meine Karten</a><span aria-hidden="true">›</span><span>Karte ' + nr + '</span></div>';
    }
    function head() {
      return '<div class="chead"><div class="badge">' + (ICON.badges[nr] || '') + '</div><div><div class="cat">' + esc(cat.name) + '</div>' +
        '<h1>' + esc(c.title) + '</h1><div class="stars" aria-label="' + c.stars + ' von 3 Sternen">' + stars(c.stars) + '</div></div></div>';
    }
    function question() {
      return '<div class="qbox"><div class="ql">Deine Frage zur Karte</div><div class="qt">' + esc(c.question) + '</div><div class="qh">Antwort: ' + esc(c.hint) + '</div></div>';
    }
    function cnav() {
      return '<div class="cnav noprint">' + (nr > 1 ? '<a class="btn plain" href="#/karte/' + (nr - 1) + '">' + I.left + 'Zurück</a>' : '') +
        (nr < cards.length ? '<a class="btn" href="#/karte/' + (nr + 1) + '">Nächste Karte' + I.right + '</a>' : '') + '<a class="btn plain" href="#/karten">Alle Karten</a></div>';
    }
    function coach(text) {
      return '<section class="panel"><div class="coach">' + av(me.avatar, me.name, 'l') + '<div class="bubble" id="cb">' + text + '</div></div></section>';
    }
    function winBlock(kind, sol, already) {
      var txt = already ? 'Das hast du schon geschafft.' :
        kind === 'gold' ? 'Gleich beim ersten Mal! Super!' : kind === 'silver' ? 'Im zweiten Versuch geschafft. Stark!' : 'Du bist drangeblieben. Das zählt!';
      return '<div class="win"><div class="stage2"><span class="hop">' + av(me.avatar, me.name, 'xl', kind, kind) + '</span><div class="bigm">' + (ICON.medal[kind] || '') + '</div></div>' +
        '<h2>' + (already ? '' : 'Richtig! ') + MEDAL_NAME[kind] + '</h2><p class="lead">' + txt + '</p></div>' + solutionHtml(sol);
    }
    function page(left, right) {
      mountApp('<div style="' + style + '">' + crumb() + '<div class="cardgrid"><div><section class="panel" id="cardbox">' + left + '</section>' + cnav() + '</div><div class="rside">' + right + '</div></div></div>', 'karten');
    }

    if (st.status === 'solved') {
      page(head() + winBlock(st.medal, st.solution, true),
        '<section class="panel"><h3>Dein Ergebnis</h3>' + slotsHtml(st.attempts || 0, st.medal) + '</section>');
      return;
    }
    if (st.status === 'revealed') {
      page(head() + '<div class="msg info">Du hast dir die Lösung angesehen. Dafür gibt es keine Medaille. Die nächste Karte schaffst du bestimmt selbst!</div>' + solutionHtml(st.solution),
        '<section class="panel"><h3>Dein Ergebnis</h3><p class="lead">Keine Medaille für diese Karte.</p></section>');
      return;
    }

    page(head() + question() +
      '<form id="af" autocomplete="off" novalidate><div class="answer-row">' +
      '<input id="an" type="text" ' + (numeric ? 'inputmode="numeric"' : '') + ' autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="60" placeholder="Deine Antwort" aria-label="Deine Antwort" required>' +
      '<button class="btn big" id="ab" type="submit">Prüfen</button></div></form><div id="res"></div>',
      '<section class="panel" id="slotbox"><h3>Dein Wettkampf</h3><p class="lead">Je früher richtig, desto besser die Medaille.</p><div id="sl"></div></section>' +
      coach('Lies die Frage genau. Auf der <b>Rückseite der Karte</b> steht ein Knobel-Tipp.'));

    var attempts = st.attempts || 0;
    var canReveal = !!st.canReveal;
    var res = document.getElementById('res'), sl = document.getElementById('sl');
    function showSlots() { sl.innerHTML = slotsHtml(attempts, null); }
    function hintBlock() {
      var h = '';
      if (canReveal) { h += '<div class="row" style="margin-top:.9rem"><button class="btn plain small" id="rv" type="button">Lösung ansehen (ohne Medaille)</button></div>'; }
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
    showSlots(); res.innerHTML = hintBlock(); bindReveal();

    document.getElementById('af').onsubmit = async function (ev) {
      ev.preventDefault();
      var inp = document.getElementById('an'), btn = document.getElementById('ab');
      var val = inp.value.trim();
      if (!val) { return; }
      btn.disabled = true;
      try {
        var r = await authed('kk_submit', { p_nr: nr, p_answer: val });
        if (r.correct && r.medal) {
          page(head() + winBlock(r.medal, r.solution, !!r.already),
            '<section class="panel"><h3>Dein Ergebnis</h3>' + slotsHtml(r.attempts || 0, r.medal) + '</section>');
          if (!r.already) { confetti(); }
          return;
        }
        if (r.correct && r.revealed) { viewCard(nr); return; }
        attempts = r.attempts || attempts + 1; canReveal = !!r.canReveal;
        var box = document.getElementById('cardbox');
        box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
        res.innerHTML = '<div class="msg bad" role="alert">Noch nicht ganz. Lies die Frage noch einmal genau und versuche es wieder!</div>' + hintBlock();
        var cb = document.getElementById('cb');
        if (cb) { cb.innerHTML = attempts >= 2 ? 'Schau auf die <b>Rückseite der Karte</b>. Dort steht ein Knobel-Tipp für dich.' : 'Nicht aufgeben! Probier es gleich noch einmal.'; }
        bindReveal(); showSlots(); inp.select();
      } catch (e) { if (e.message !== 'login') { res.innerHTML = '<div class="msg bad">' + esc(errText(e)) + '</div>'; } else { return fail(e); } }
      btn.disabled = false;
    };
    document.getElementById('an').focus();
  }

  // ---------- Medaillenspiegel ----------
  async function viewBoard() {
    mountApp('<p class="loading">Der Medaillenspiegel wird geladen …</p>', 'medaillen');
    var first = true;
    async function load() {
      var r, cards;
      try { cards = await getCards(); r = await authed('kk_leaderboard'); } catch (e) { return fail(e); }
      var rows = r.rows || [];
      var maxP = Math.max(1, 3 * cards.length);
      rows.forEach(function (x) { x.rank = 1 + rows.filter(function (y) { return y.points > x.points; }).length; });
      var top = rows.filter(function (x) { return x.points > 0; }).slice(0, 3);
      var pod = '<p class="lead">Noch hat niemand eine Medaille. Sei der Erste!</p>';
      if (top.length) {
        var order = top.length >= 3 ? [1, 0, 2] : top.length === 2 ? [1, 0] : [0];
        pod = '<div class="podium">' + order.map(function (i) {
          var x = top[i]; var k = KINDS[i];
          return '<div class="pod p' + (i + 1) + (x.me ? ' me' : '') + '"><div class="nm">' + esc(x.name) + '</div>' + av(x.avatar, x.name, 'l', k) + medal(k) +
            '<div class="blk">' + (i + 1) + '<small>' + x.points + ' Punkte</small></div></div>';
        }).join('') + '</div>';
      }
      var lane = rows.slice(0, 8);
      var mine = rows.filter(function (x) { return x.me; })[0];
      if (mine && lane.indexOf(mine) < 0) { lane.push(mine); }
      var lanes = lane.map(function (x) {
        var p = Math.min(1, x.points / maxP);
        return '<div class="lane' + (x.me ? ' me' : '') + '"><span class="ln">' + x.rank + '</span><span class="lnm">' + esc(x.name) + '</span>' +
          '<div class="trk"><i class="fin"></i><div class="runner' + (p > 0.8 ? ' fr' : '') + '" style="--p:' + p.toFixed(3) + '">' + av(x.avatar, x.name, '') + '<span class="pt">' + x.points + '</span></div></div></div>';
      }).join('');
      var yours = mine ? '<section class="panel"><div class="yours">' + av(mine.avatar, mine.name, 'l') + '<div><b>Platz ' + mine.rank + '</b><span class="lead">' + mine.points + ' Punkte · ' + mine.solved + ' Karten</span></div></div></section>' : '';
      var body = rows.map(function (x) {
        return '<tr class="' + (x.me ? 'me' : '') + '"><td><span class="rk">' + x.rank + '</span></td><td><span class="nmc">' + av(x.avatar, x.name, 's') + '<span>' + esc(x.name) + (x.me ? ' (du)' : '') + '</span></span></td>' +
          '<td class="num"><span class="mm">' + flat('gold') + x.gold + '</span></td><td class="num"><span class="mm">' + flat('silver') + x.silver + '</span></td>' +
          '<td class="num"><span class="mm">' + flat('bronze') + x.bronze + '</span></td><td class="num hm">' + x.solved + '</td><td class="num"><b>' + x.points + '</b></td></tr>';
      }).join('');
      mountApp('<div class="pagehead"><div><h1>Medaillenspiegel</h1><p>Gold zählt 3 Punkte, Silber 2 und Bronze 1. Wer rennt am weitesten?</p></div>' +
        '<div class="row noprint"><button class="btn blue small" id="rf" type="button">Neu laden</button></div></div>' +
        '<div class="boardgrid"><div><section class="panel"><h2>Die Laufbahn</h2><div class="lanes" id="lanes">' +
        (lanes || '<p class="lead">Noch ist niemand angemeldet.</p>') + '</div><div class="tl">Das Ziel ist ganz rechts: ' + maxP + ' Punkte, also alle Karten mit Gold.</div></section></div>' +
        '<div><section class="panel"><h2>Das Siegerpodest</h2>' + pod + '</section>' + yours + '</div></div>' +
        '<section class="panel wide" style="margin-top:1.4rem"><h2>Alle Sportlerinnen und Sportler</h2><table><thead><tr><th>Platz</th><th>Vorname</th><th class="num">Gold</th><th class="num">Silber</th><th class="num">Bronze</th><th class="num hm">Karten</th><th class="num">Punkte</th></tr></thead><tbody>' +
        (body || '<tr><td colspan="7">Noch hat niemand eine Medaille.</td></tr>') + '</tbody></table></section>', 'medaillen');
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
  function teacherTabs(active) {
    return '<nav class="ttabs noprint" aria-label="Lehrkraft"><a href="#/lehrer" class="' + (active === 'list' ? 'on' : '') + '">Kinder und Codes</a>' +
      '<a href="#/lehrer/loesungen" class="' + (active === 'sol' ? 'on' : '') + '">Lösungen der Rätsel</a></nav>';
  }
  function viewTeacherLogin(message, target) {
    if (!message && cfgProblem()) { message = errText(new Error(cfgProblem())); }
    mountPlain('<div class="narrow"><div class="panel"><h1>Lehrkraft</h1><p class="lead">' + (target === 'sol' ? 'Hier siehst du die Lösungen aller Rätsel.' : 'Hier siehst du die Vornamen und Zahlencodes deiner Kinder.') + '</p>' +
      '<form id="tf" novalidate><label for="tp">Lehrer-Passwort</label><input id="tp" type="password" autocomplete="current-password" required>' +
      (message ? '<div class="msg bad">' + esc(message) + '</div>' : '') +
      '<div class="row" style="margin-top:1.2rem"><button class="btn blue" type="submit">Anmelden</button><a class="btn plain" href="#/">Zurück</a></div></form></div></div>');
    document.getElementById('tf').onsubmit = async function (ev) {
      ev.preventDefault();
      var pw = document.getElementById('tp').value;
      try {
        var r = await rpc('kk_teacher_players', { p_pw: pw });
        if (r.ok) { setTpw(pw); if (target === 'sol') { viewTeacherSolutions(); } else { viewTeacher(r); } } else { viewTeacherLogin(tmsg(r), target); }
      } catch (e) { viewTeacherLogin(errText(e), target); }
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
    var tg = 0, ts = 0, tb = 0;
    rows.forEach(function (x) { tg += x.gold; ts += x.silver; tb += x.bronze; });
    var body = rows.map(function (x) {
      return '<tr><td><span class="nmc">' + av(x.avatar, x.name, 's') + '<b>' + esc(x.name) + '</b></span></td><td><span class="code">' + esc(x.code) + '</span></td>' +
        '<td class="num"><span class="mm">' + flat('gold') + x.gold + '</span> <span class="mm">' + flat('silver') + x.silver + '</span> <span class="mm">' + flat('bronze') + x.bronze + '</span></td>' +
        '<td class="num">' + x.solved + '</td><td class="num">' + x.tries + '</td><td>' + fmtDate(x.last_seen) + '</td>' +
        '<td class="noprint"><div class="acts"><button class="btn blue small" data-a="cards" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '">Karten ansehen</button>' +
        '<button class="btn plain small" data-a="code" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '">Code ändern</button>' +
        '<button class="btn plain small" data-a="reset" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '">Fortschritt löschen</button>' +
        '<button class="btn danger small" data-a="del" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '">Kind löschen</button></div></td></tr>';
    }).join('');
    mountPlain('<div class="pagehead"><div><h1>Lehrkraft: Kinder und Zahlencodes</h1><p>Nur du siehst diese Liste.</p></div>' +
      '<div class="t-tools" style="margin:0"><button class="btn blue small" id="tr" type="button">Neu laden</button><button class="btn plain small" id="tp2" type="button">Liste drucken</button>' +
      '<button class="btn plain small" id="tc" type="button">Als Tabelle (CSV) laden</button><button class="btn plain small" id="to" type="button">Abmelden</button></div></div>' +
      teacherTabs('list') +
      '<div class="tstats"><div class="stat"><b>' + rows.length + '</b><span>Kinder</span></div><div class="stat"><b>' + tg + '</b><span>Gold</span></div><div class="stat"><b>' + ts + '</b><span>Silber</span></div><div class="stat"><b>' + tb + '</b><span>Bronze</span></div></div>' +
      '<section class="panel wide"><table><thead><tr><th>Vorname</th><th>Code</th><th class="num">Medaillen</th><th class="num">Karten</th><th class="num">Versuche</th><th>Zuletzt aktiv</th><th class="noprint">Aktionen</th></tr></thead><tbody>' +
      (body || '<tr><td colspan="7">Noch hat sich kein Kind angemeldet.</td></tr>') + '</tbody></table></section>' +
      '<section class="panel noprint" style="margin-top:1.2rem"><h3>Neues Schuljahr?</h3><p class="lead">Löscht alle Kinder samt Fortschritt. Das geht nicht rückgängig.</p>' +
      '<button class="btn danger small" id="tw" type="button" style="margin-top:.6rem">Alle Kinder löschen</button></section>', true);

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
      var lines = ['Vorname;Code;Gold;Silber;Bronze;Karten;Versuche'].concat(rows.map(function (x) {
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
        if (a === 'cards') {
          go('#/lehrer/kind/' + id);
        } else if (a === 'code') {
          var c = window.prompt('Neuer Zahlencode für ' + n + ' (3 Ziffern):');
          if (c !== null) { act('kk_teacher_set_code', { p_id: id, p_code: c.trim() }); }
        } else if (a === 'reset') {
          if (window.confirm('Den ganzen Fortschritt von ' + n + ' löschen?')) { act('kk_teacher_reset', { p_id: id }); }
        } else if (window.confirm(n + ' wirklich löschen (mit Fortschritt)?')) { act('kk_teacher_delete', { p_id: id }); }
      };
    });
  }

  // ---------- Lehrkraft: Karten eines Kindes, einzelne Lösung rückgängig machen ----------
  async function viewTeacherKid(id) {
    var pw = tpw();
    if (!pw) { return viewTeacherLogin(); }
    var r;
    try { r = await rpc('kk_teacher_player_cards', { p_pw: pw, p_id: id }); } catch (e) {
      if (e.message === 'server') {
        return mountPlain('<div class="narrow"><div class="panel"><h1>Noch nicht freigeschaltet</h1><div class="msg info">Die Datenbank kennt diese Funktion noch nicht. ' +
          'Führe einmal die Datei <b>datenbank-update.sql</b> im SQL Editor von Supabase aus (Anleitung in LIES-MICH.txt). Danach funktioniert diese Seite.</div>' +
          '<div class="row" style="margin-top:1.2rem"><a class="btn blue" href="#/lehrer">Zurück zur Lehrer-Seite</a></div></div></div>');
      }
      return viewTeacherLogin(errText(e));
    }
    if (!r.ok && r.error === 'nokid') {
      return mountPlain('<div class="narrow"><div class="panel"><h1>Kind nicht gefunden</h1><p class="lead">Dieses Kind gibt es nicht mehr.</p><div class="row" style="margin-top:1.2rem"><a class="btn blue" href="#/lehrer">Zurück zur Liste</a></div></div></div>');
    }
    if (!r.ok) { setTpw(null); return viewTeacherLogin(tmsg(r)); }
    var kid = r.player, rows = r.rows || [];
    var g = 0, sv = 0, br = 0;
    rows.forEach(function (x) { if (x.medal === 'gold') { g++; } else if (x.medal === 'silver') { sv++; } else if (x.medal === 'bronze') { br++; } });
    var body = rows.map(function (x) {
      var cat = CATS[x.cat] || CATS.zahl;
      var state = x.medal ? '<span class="mm">' + flat(x.medal) + MEDAL_NAME[x.medal] + '</span>' :
        (x.revealed ? 'Lösung angesehen, keine Medaille' : 'Noch nicht geschafft');
      return '<tr><td><span class="nmc"><span class="badge sm" style="--c:' + cat.col + '">' + (ICON.badges[x.nr] || x.nr) + '</span><b>' + esc(x.title) + '</b></span></td>' +
        '<td>' + state + '</td><td class="num">' + x.attempts + '</td><td>' + fmtDate(x.solved_at) + '</td>' +
        '<td class="noprint"><button class="btn danger small" type="button" data-undo="' + x.nr + '" data-t="' + esc(x.title) + '">Rückgängig machen</button></td></tr>';
    }).join('');
    mountPlain('<div class="pagehead"><div><h1>' + av(kid.avatar, kid.name, 's') + ' ' + esc(kid.name) + '</h1><p>Zahlencode <span class="code">' + esc(kid.code) + '</span> · Nur du siehst diese Seite.</p></div>' +
      '<div class="t-tools" style="margin:0"><a class="btn plain small" href="#/lehrer">Zurück zur Liste</a></div></div>' +
      teacherTabs('list') +
      '<div class="tstats"><div class="stat"><b>' + rows.length + '</b><span>Karten bearbeitet</span></div><div class="stat"><b>' + g + '</b><span>Gold</span></div><div class="stat"><b>' + sv + '</b><span>Silber</span></div><div class="stat"><b>' + br + '</b><span>Bronze</span></div></div>' +
      '<section class="panel wide"><p class="lead noprint" style="margin-top:0">„Rückgängig machen“ löscht Medaille, Versuche und das Aufdecken der Lösung bei genau dieser Karte. ' + esc(kid.name) + ' kann sie danach neu lösen und bekommt wieder eine volle Medaille. Die anderen Karten bleiben unverändert.</p>' +
      '<table><thead><tr><th>Karte</th><th>Ergebnis</th><th class="num">Versuche</th><th>Geschafft am</th><th class="noprint">Aktion</th></tr></thead><tbody>' +
      (body || '<tr><td colspan="5">' + esc(kid.name) + ' hat noch keine Karte bearbeitet.</td></tr>') + '</tbody></table></section>', true);
    Array.prototype.forEach.call(document.querySelectorAll('button[data-undo]'), function (b) {
      b.onclick = async function () {
        var nr = parseInt(b.getAttribute('data-undo'), 10), t = b.getAttribute('data-t');
        if (!window.confirm('Die Lösung von ' + kid.name + ' bei Karte ' + nr + ' (' + t + ') rückgängig machen? Medaille und Versuche dieser Karte werden gelöscht.')) { return; }
        try {
          var rr = await rpc('kk_teacher_reset_card', { p_pw: pw, p_id: id, p_nr: nr });
          if (!rr.ok) { window.alert(tmsg(rr)); if (rr.error === 'wrong' || rr.error === 'setup') { setTpw(null); } }
        } catch (e) { window.alert(errText(e)); }
        viewTeacherKid(id);
      };
    });
  }

  // ---------- Lehrkraft: Lösungen der Rätsel ----------
  function checkNote(x) {
    var acc = x.accepted || [];
    var a = acc.filter(function (t) { return t.charAt(0) !== '!'; }).join(' · ');
    var no = acc.filter(function (t) { return t.charAt(0) === '!'; }).map(function (t) { return t.slice(1); }).join(', ');
    if (x.kind === 'num') { return 'Eine Zahl. Gezählt wird die erste Zahl der Eingabe. Richtig ist: ' + a; }
    if (x.kind === 'set') { return 'Die Reihenfolge ist egal. Leer- und Satzzeichen werden ignoriert. Richtig ist: ' + a; }
    if (x.kind === 'digits') { return 'Nur die Ziffern zählen, in der Reihenfolge der Frage. Wörter, Buchstaben wie a) und b), Leer- und Satzzeichen werden ignoriert. Richtig ist: ' + a; }
    if (x.kind === 'has') { return 'Auch ein ganzer Satz ist erlaubt. Richtig, wenn die Eingabe eines dieser Stücke enthält: ' + a + (no ? ' – und keines von: ' + no : '') + '.'; }
    return 'Leer- und Satzzeichen sowie Groß- und Kleinschreibung werden ignoriert. Richtig ist: ' + a;
  }
  async function viewTeacherSolutions() {
    var pw = tpw();
    if (!pw) { return viewTeacherLogin(undefined, 'sol'); }
    mountPlain('<div class="narrow"><div class="panel"><p class="loading">Die Lösungen werden geladen …</p></div></div>');
    var r;
    try { r = await rpc('kk_teacher_solutions', { p_pw: pw }); } catch (e) {
      if (e.message === 'server') {
        return mountPlain('<div class="narrow"><div class="panel"><h1>Lösungen noch nicht freigeschaltet</h1><div class="msg info">Die Datenbank kennt diese Funktion noch nicht. ' +
          'Führe einmal die Datei <b>lehrer-loesungen.sql</b> im SQL Editor von Supabase aus (Anleitung in LIES-MICH.txt). Danach funktioniert diese Seite.</div>' +
          '<div class="row" style="margin-top:1.2rem"><a class="btn blue" href="#/lehrer">Zurück zur Lehrer-Seite</a></div></div></div>');
      }
      return viewTeacherLogin(errText(e), 'sol');
    }
    if (!r.ok) { setTpw(null); return viewTeacherLogin(tmsg(r), 'sol'); }
    var rows = r.rows || [];
    var cards = rows.map(function (x) {
      var cat = CATS[x.cat] || CATS.zahl;
      var steps = (x.steps || []).map(function (t) { return '<li><div>' + t + '</div></li>'; }).join('');
      return '<details class="solcard" id="sol-' + x.nr + '" data-cat="' + esc(x.cat) + '" style="--c:' + cat.col + ';--tint:' + cat.tint + '">' +
        '<summary><span class="badge">' + (ICON.badges[x.nr] || x.nr) + '</span>' +
        '<span class="stx"><b>' + esc(x.title) + '</b><small>' + esc(cat.name) + ' · ' + stars(x.stars) + '</small></span>' +
        '<span class="ch"><span class="show">Lösung anzeigen</span><span class="hidet">Lösung verbergen</span></span></summary>' +
        '<div class="solbody"><div class="ask"><small>Online gefragt</small><b>' + esc(x.question) + '</b><span>Antwort: ' + esc(x.hint) + '</span></div>' +
        '<div class="sol solgrid"><div><div class="ans"><small>Die Lösung</small>' + x.answer + '</div>' +
        '<h3 style="margin-top:1.1rem">So geht’s</h3><ol>' + steps + '</ol>' +
        (x.note ? '<div class="note">' + x.note + '</div>' : '') + '</div>' +
        (x.svg ? '<div class="vis">' + x.svg + '</div>' : '') + '</div>' +
        '<p class="pruef"><b>Prüfung online:</b> ' + esc(checkNote(x)) + '</p></div></details>';
    }).join('');
    var nums = rows.map(function (x) {
      var cat = CATS[x.cat] || CATS.zahl;
      return '<button type="button" class="numchip" data-n="' + x.nr + '" data-cat="' + esc(x.cat) + '" style="--c:' + cat.col + '" aria-label="Karte ' + x.nr + '">' + x.nr + '</button>';
    }).join('');
    var chips = '<button class="chip on" data-f="all" type="button">Alle</button>' + CAT_ORDER.map(function (k) {
      return '<button class="chip" data-f="' + k + '" type="button">' + esc(CATS[k].name) + '</button>';
    }).join('');
    mountPlain('<div class="pagehead"><div><h1>Lehrkraft: Lösungen der Rätsel</h1><p>Nur du siehst diese Seite. Tippe auf eine Karte, um ihre Lösung zu zeigen.</p></div>' +
      '<div class="t-tools" style="margin:0"><button class="btn blue small" id="sa" type="button">Alle aufklappen</button><button class="btn plain small" id="sz" type="button">Alle zuklappen</button>' +
      '<button class="btn plain small" id="sp" type="button">Lösungen drucken</button><button class="btn plain small" id="to" type="button">Abmelden</button></div></div>' +
      teacherTabs('sol') +
      '<section class="panel noprint solnav"><div class="numrow" role="group" aria-label="Zu Karte springen">' + nums + '</div>' +
      '<div class="chips" role="group" aria-label="Rubrik wählen" style="margin-top:.9rem">' + chips + '</div></section>' +
      '<div class="solist">' + (cards || '<p class="lead">Noch keine Karten in der Datenbank.</p>') + '</div>', true);

    var all = function () { return Array.prototype.slice.call(document.querySelectorAll('.solcard')); };
    document.getElementById('sa').onclick = function () { all().forEach(function (d) { if (!d.classList.contains('hide')) { d.open = true; } }); };
    document.getElementById('sz').onclick = function () { all().forEach(function (d) { d.open = false; }); };
    document.getElementById('to').onclick = function () { setTpw(null); go('#/'); };
    document.getElementById('sp').onclick = function () {
      var ds = all(), was = ds.map(function (d) { return d.open; });
      ds.forEach(function (d) { d.open = true; });
      var back = function () { ds.forEach(function (d, i) { d.open = was[i]; }); window.removeEventListener('afterprint', back); };
      window.addEventListener('afterprint', back);
      window.print();
    };
    Array.prototype.forEach.call(document.querySelectorAll('.numchip'), function (b) {
      b.onclick = function () {
        var d = document.getElementById('sol-' + b.getAttribute('data-n'));
        if (!d) { return; }
        if (d.classList.contains('hide')) {
          Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (c) { c.classList.toggle('on', c.getAttribute('data-f') === 'all'); });
          all().forEach(function (x) { x.classList.remove('hide'); });
          Array.prototype.forEach.call(document.querySelectorAll('.numchip'), function (n) { n.classList.remove('hide'); });
        }
        d.open = true;
        d.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (ch) {
      ch.onclick = function () {
        var f = ch.getAttribute('data-f');
        Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (c) { c.classList.toggle('on', c === ch); });
        all().forEach(function (d) { d.classList.toggle('hide', f !== 'all' && d.getAttribute('data-cat') !== f); });
        Array.prototype.forEach.call(document.querySelectorAll('.numchip'), function (n) { n.classList.toggle('hide', f !== 'all' && n.getAttribute('data-cat') !== f); });
      };
    });
  }

  // ---------- Verbindungstest für die Lehrkraft ----------
  async function viewTest() {
    var rows = [];
    function row(ok, label, detail) { rows.push('<tr><td style="width:2.4rem"><b style="color:' + (ok ? 'var(--good)' : 'var(--bad)') + '">' + (ok ? 'OK' : 'X') + '</b></td><td><b>' + esc(label) + '</b><br><span class="lead">' + esc(detail) + '</span></td></tr>'); }
    mountPlain('<div class="narrow"><div class="panel"><h1>Verbindungstest</h1><p class="loading">Wird geprüft …</p></div></div>');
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
          var t = null, solFn = true;
          try { t = await rpc('kk_teacher_solutions', { p_pw: '' }); } catch (e5) {
            solFn = false;
            try { t = await rpc('kk_teacher_players', { p_pw: '' }); } catch (e3) { t = null; }
          }
          if (t) { row(t.error !== 'setup', 'Lehrer-Passwort', t.error === 'setup' ? 'Noch nicht gesetzt. Führe in Supabase den Befehl select public.kk_set_teacher_password(\'DeinPasswort\'); aus.' : 'Ist gesetzt.'); }
          else { row(false, 'Lehrer-Passwort', 'Konnte nicht geprüft werden.'); }
          row(solFn, 'Lösungsansicht für die Lehrkraft', solFn ? 'Ist eingerichtet.' : 'Noch nicht eingerichtet. Führe die Datei lehrer-loesungen.sql im SQL Editor von Supabase aus.');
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
    mountPlain('<div class="narrow"><div class="panel"><h1>Verbindungstest</h1><table><tbody>' + rows.join('') + '</tbody></table><div class="row" style="margin-top:1.2rem"><button class="btn blue" id="again" type="button">Noch einmal prüfen</button><a class="btn plain" href="#/">Zur Startseite</a></div></div></div>');
    document.getElementById('again').onclick = viewTest;
  }

  // ---------- Fehler / Router ----------
  function fail(e) {
    if (e && e.message === 'login') { return viewLogin('Bitte melde dich noch einmal an.'); }
    mountPlain('<div class="narrow"><div class="panel"><h2>Hoppla!</h2><div class="msg bad">' + esc(errText(e)) + '</div><div class="row" style="margin-top:1.2rem"><a class="btn blue" href="#/">Zur Startseite</a></div></div></div>');
  }
  function render() {
    clearTimers();
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/'), page = parts[0], arg = parts[1];
    var me = getMe();
    if (page === 'lehrer') {
      if (arg === 'kind' && /^[0-9a-f-]{36}$/i.test(parts[2] || '')) { return viewTeacherKid(parts[2]); }
      return arg === 'loesungen' ? viewTeacherSolutions() : viewTeacher();
    }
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
