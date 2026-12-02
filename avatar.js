/* Mathe-Olympiade · Avatare: kleine Sportler aus SVG-Teilen, gespeichert als "haut-frisur-haarfarbe-gesicht-trikot-extra" */
(function () {
  'use strict';
  var SKIN = ['#FFDDB8', '#F5C79A', '#DFA371', '#BF7B45', '#8D5524', '#5B3A22'];
  var HAIR = ['#1F1B1A', '#5A3825', '#E5B94E', '#C2571A', '#E75A97', '#3B6FD8', '#D9D9D9'];
  var SHIRT = ['#E63946', '#2563EB', '#16A34A', '#F5B301', '#7C3AED', '#EC4899', '#0EA5A4', '#F97316'];
  var STYLE = ['Ohne', 'Kurz', 'Lang', 'Locken', 'Zopf', 'Dutt', 'Stachel'];
  var FACE = ['Lächeln', 'Grinsen', 'Zwinkern', 'Sterne'];
  var EXTRA = ['Nichts', 'Lorbeer', 'Stirnband', 'Sonnenbrille', 'Kappe', 'Krone'];
  var COUNTS = [SKIN.length, STYLE.length, HAIR.length, FACE.length, SHIRT.length, EXTRA.length];
  var ROWS = [
    { k: 0, label: 'Haut',      sw: SKIN },
    { k: 1, label: 'Frisur',    names: STYLE },
    { k: 2, label: 'Haarfarbe', sw: HAIR },
    { k: 3, label: 'Gesicht',   names: FACE },
    { k: 4, label: 'Trikot',    sw: SHIRT },
    { k: 5, label: 'Extra',     names: EXTRA }
  ];
  var MEDAL = { gold: ['#F2C230', '#9A6B05', '1'], silver: ['#C9D0D8', '#6B7683', '2'], bronze: ['#D6925A', '#7E4513', '3'] };

  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function f(c) { return Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); }
    return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }
  function hashName(name) {
    var h = 7;
    for (var i = 0; i < (name || '').length; i++) { h = (h * 31 + name.charCodeAt(i)) % 100003; }
    return h;
  }
  function parse(str, name) {
    var p = String(str || '').split('-').map(function (x) { return parseInt(x, 10); });
    var ok = p.length === 6 && p.every(function (v, i) { return v >= 0 && v < COUNTS[i]; });
    if (ok) { return p; }
    var h = hashName(name);
    return COUNTS.map(function (c, i) { return (h >> (i * 2)) % c; });
  }
  function random() {
    return COUNTS.map(function (c) { return Math.floor(Math.random() * c); }).join('-');
  }
  function star(cx, cy, r, fill) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      pts.push((cx + rr * Math.cos(ang)).toFixed(1) + ',' + (cy + rr * Math.sin(ang)).toFixed(1));
    }
    return '<polygon points="' + pts.join(' ') + '" fill="' + fill + '" stroke="#B45309" stroke-width="1" stroke-linejoin="round"/>';
  }
  function laurel() {
    var out = '', leaf = 'M0 0 C3.4 -3 3.4 -8 0 -11.5 C-3.4 -8 -3.4 -3 0 0Z';
    for (var side = 0; side < 2; side++) {
      for (var i = 0; i < 6; i++) {
        var th = (205 + i * 24) * Math.PI / 180;
        var x = 50 + 29 * Math.cos(th), y = 46 + 29 * Math.sin(th);
        if (side) { x = 100 - x; }
        var rot = (205 + i * 24) + 180 + (side ? 0 : 0);
        out += '<path d="' + leaf + '" fill="#E3B73B" stroke="#9A6B05" stroke-width=".9" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (side ? -rot : rot) + ')"/>';
      }
    }
    return out;
  }

  function svg(av, o) {
    o = o || {};
    var a = parse(av, o.name), skin = SKIN[a[0]], hs = a[1], hc = HAIR[a[2]], face = a[3], shirt = SHIRT[a[4]], acc = a[5];
    var dark = shade(skin, -0.16), ink = '#1F2937', s = '';
    if (hs === 2) { s += '<path d="M21 48 C18 18 36 12 50 12 C64 12 82 18 79 48 L82 84 C70 88 66 76 66 62 L34 62 C34 76 30 88 18 84 Z" fill="' + hc + '"/>'; }
    if (hs === 4) { s += '<path d="M68 28 C94 30 98 62 84 82 C80 72 82 60 72 50 Z" fill="' + hc + '"/>'; }
    // Oberkörper (Trikot) mit Streifen
    s += '<path d="M8 112 C8 86 28 76 50 76 C72 76 92 86 92 112 Z" fill="' + shirt + '"/>';
    s += '<path d="M19 112 C19 94 28 86 37 82 L41 83 C33 88 27 95 27 112Z M81 112 C81 94 72 86 63 82 L59 83 C67 88 73 95 73 112Z" fill="#FFFFFF" opacity=".55"/>';
    s += '<rect x="43" y="62" width="14" height="19" rx="6" fill="' + dark + '"/>';
    s += '<path d="M37 77 Q50 94 63 77 Q50 81 37 77Z" fill="' + dark + '"/>';
    s += '<circle cx="24" cy="48" r="5.5" fill="' + skin + '"/><circle cx="76" cy="48" r="5.5" fill="' + skin + '"/>';
    s += '<circle cx="50" cy="46" r="26" fill="' + skin + '"/>';
    s += '<circle cx="34" cy="55" r="4.6" fill="#FF6B81" opacity=".32"/><circle cx="66" cy="55" r="4.6" fill="#FF6B81" opacity=".32"/>';
    // Gesicht
    if (face === 0) {
      s += '<circle cx="41" cy="46" r="3.3" fill="' + ink + '"/><circle cx="59" cy="46" r="3.3" fill="' + ink + '"/>' +
           '<path d="M41 57 Q50 65 59 57" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>';
    } else if (face === 1) {
      s += '<path d="M36.5 47 Q41 41 45.5 47 M54.5 47 Q59 41 63.5 47" fill="none" stroke="' + ink + '" stroke-width="2.8" stroke-linecap="round"/>' +
           '<path d="M38 54 Q50 71 62 54 Z" fill="#7F1D1D"/><ellipse cx="50" cy="62.5" rx="5.2" ry="2.8" fill="#F87171"/>';
    } else if (face === 2) {
      s += '<circle cx="41" cy="46" r="3.3" fill="' + ink + '"/><path d="M54.5 46.5 L63.5 46.5" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/>' +
           '<path d="M41 56 Q52 66 61 54" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>';
    } else {
      s += star(41, 46, 6, '#FFC53D') + star(59, 46, 6, '#FFC53D') +
           '<path d="M40 56 Q50 66 60 56" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>';
    }
    // Haare vorn
    var cap = 'M24 44 C22 24 36 17 50 17 C64 17 78 24 76 44 C72 36 64 30 50 30 C36 30 28 36 24 44Z';
    if (hs === 1 || hs === 2 || hs === 4 || hs === 5) { s += '<path d="' + cap + '" fill="' + hc + '"/>'; }
    if (hs === 5) { s += '<circle cx="50" cy="13" r="9.5" fill="' + hc + '"/>'; }
    if (hs === 3) {
      s += '<path d="' + cap + '" fill="' + hc + '"/>';
      [[30, 29], [40, 20], [52, 17], [63, 21], [71, 30], [24, 41], [76, 41]].forEach(function (c) { s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="9" fill="' + hc + '"/>'; });
    }
    if (hs === 6) { s += '<path d="M24 42 L26 20 L37 29 L43 12 L52 27 L62 12 L66 29 L75 21 L76 42 C69 33 59 30 50 30 C41 30 32 33 24 42Z" fill="' + hc + '"/>'; }
    // Extra
    if (acc === 1) { s += laurel(); }
    if (acc === 2) { s += '<path d="M24.5 37 Q50 26 75.5 37 L75.5 44 Q50 33 24.5 44Z" fill="' + shirt + '"/><path d="M24.5 40 Q50 29.5 75.5 40" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/>'; }
    if (acc === 3) { s += '<rect x="30" y="40" width="18.5" height="12" rx="5.5" fill="#111827"/><rect x="51.5" y="40" width="18.5" height="12" rx="5.5" fill="#111827"/><path d="M48 44.5 H52" stroke="#111827" stroke-width="2.6"/><path d="M34 43.5 L38 43.5 M55.5 43.5 L59.5 43.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>'; }
    if (acc === 4) { s += '<path d="M23.5 38 C23.5 12 76.5 12 76.5 38Z" fill="' + shirt + '"/><path d="M58 33 H91 C91 42 80 43 68 41 H58Z" fill="' + shade(shirt, -0.25) + '"/><circle cx="50" cy="15" r="3" fill="' + shade(shirt, -0.25) + '"/>'; }
    if (acc === 5) { s += '<path d="M29 29 L32 10 L41 21 L50 6 L59 21 L68 10 L71 29Z" fill="#F5B301" stroke="#B45309" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="22" r="2.4" fill="#E63946"/><circle cx="38.5" cy="25" r="1.8" fill="#2563EB"/><circle cx="61.5" cy="25" r="1.8" fill="#16A34A"/>'; }
    // Medaille um den Hals oder Anfangsbuchstabe
    if (o.medal && MEDAL[o.medal]) {
      var m = MEDAL[o.medal];
      s += '<path d="M39 77 L51 97 L57.5 93 L46 76Z" fill="#E63946"/><path d="M61 77 L49 97 L42.5 93 L54 76Z" fill="#2563EB"/>' +
           '<circle cx="50" cy="101" r="9.5" fill="' + m[0] + '" stroke="' + m[1] + '" stroke-width="2.2"/>' +
           '<text x="50" y="101.5" font-size="11" font-weight="bold" fill="' + m[1] + '" text-anchor="middle" dominant-baseline="central" font-family="Poppins, Verdana, sans-serif">' + m[2] + '</text>';
    } else if (o.name && !o.deco) {
      s += '<text x="50" y="100" font-size="15" font-weight="bold" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="Poppins, Verdana, sans-serif">' + String(o.name).charAt(0).toUpperCase().replace(/[<>&"']/g, '') + '</text>';
    }
    var lab = o.deco ? 'aria-hidden="true"' : 'role="img" aria-label="Figur' + (o.name ? ' von ' + String(o.name).replace(/[<>&"']/g, '') : '') + '"';
    var vb = o.view === 'head' ? '10 4 80 80' : '0 0 100 112';
    return '<svg viewBox="' + vb + '" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" ' + lab + ' style="display:block;width:100%;height:100%">' + s + '</svg>';
  }

  var ICO = {
    dice: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="8.5" cy="8.5" r="1.7" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.7" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.7" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.7" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 2.8 14.7 9l6.7.6-5.1 4.4 1.6 6.6L12 17l-5.9 3.6 1.6-6.6L2.6 9.6 9.3 9z" fill="currentColor"/></svg>'
  };
  var TABS = [
    { k: 0, label: 'Haut' },
    { k: 1, label: 'Frisur', names: STYLE },
    { k: 2, label: 'Haarfarbe' },
    { k: 3, label: 'Gesicht', names: FACE },
    { k: 4, label: 'Trikot', full: true },
    { k: 5, label: 'Extra', names: EXTRA }
  ];
  function escName(n) { return String(n || '').replace(/[&<>"']/g, ''); }

  /* Figuren-Studio: Bühne mit Vorschau, Reiter pro Körperteil, Auswahl per Vorschaubild.
     Rückgabe: { get() } liefert den aktuellen Figurencode. */
  function editor(box, initial, name) {
    var cur = (initial ? parse(initial, null) : parse(random(), null)).slice();
    var tab = 1, posing = false, poseTimer = null;
    var shown = escName(name);

    function variant(k, i) { var v = cur.slice(); v[k] = i; return v; }
    function thumb(t, i) {
      var v = variant(t.k, i);
      if (t.k === 2 && v[1] === 0) { v[1] = 1; }   // Haarfarbe sieht man nur mit Frisur
      return svg(v.join('-'), { deco: true, view: t.full ? 'full' : 'head' });
    }
    function drawTabs() {
      return TABS.map(function (t) {
        return '<button type="button" role="tab" class="avtab' + (t.k === tab ? ' on' : '') + '" aria-selected="' + (t.k === tab) + '" data-tab="' + t.k + '">' + t.label + '</button>';
      }).join('');
    }
    function drawGrid() {
      var t = TABS[tab], out = '';
      for (var i = 0; i < COUNTS[t.k]; i++) {
        var lab = t.names ? t.names[i] : t.label + ' ' + (i + 1);
        out += '<button type="button" role="radio" class="avopt' + (cur[t.k] === i ? ' on' : '') + '" aria-checked="' + (cur[t.k] === i) + '" aria-label="' + lab + '" data-k="' + t.k + '" data-i="' + i + '">' +
          '<span class="avth' + (t.full ? ' full' : '') + '">' + thumb(t, i) + '</span>' + (t.names ? '<span class="avnm">' + lab + '</span>' : '') + '</button>';
      }
      return out;
    }
    function preview() {
      return svg(cur.join('-'), { name: shown || null, medal: posing ? 'gold' : null, deco: !shown });
    }
    function build() {
      box.innerHTML =
        '<div class="studio"><div class="stage" style="--tint:' + SHIRT[cur[4]] + '"><div class="spot"></div>' +
        '<div class="avprev">' + preview() + '</div><div class="plinth">' + (shown ? '<span class="avtag">' + shown + '</span>' : '') + '</div>' +
        '<div class="stbtns"><button type="button" class="avrand">' + ICO.dice + ' Zufall</button><button type="button" class="avpose">' + ICO.star + ' Siegerpose</button></div></div>' +
        '<div class="stpanel"><div class="avtabs" role="tablist" aria-label="Körperteil wählen">' + drawTabs() + '</div>' +
        '<div class="avgrid" role="radiogroup" aria-label="' + TABS[tab].label + '">' + drawGrid() + '</div></div></div>';
    }
    function sparkle(n) {
      var stage = box.querySelector('.stage');
      if (!stage) { return; }
      for (var j = 0; j < n; j++) {
        var sp = document.createElement('span');
        sp.className = 'spk';
        var ang = Math.random() * Math.PI * 2, dist = 70 + Math.random() * 70;
        sp.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
        sp.style.setProperty('--dy', Math.round(Math.sin(ang) * dist - 20) + 'px');
        sp.style.background = ['#FFC83D', '#FF5C7A', '#19B394', '#7B5CF0', '#2F5BEA'][j % 5];
        stage.appendChild(sp);
        setTimeout(function (el) { return function () { if (el.parentNode) { el.parentNode.removeChild(el); } }; }(sp), 900);
      }
    }
    function refreshPreview(pop) {
      var stage = box.querySelector('.stage'), pv = box.querySelector('.avprev');
      stage.style.setProperty('--tint', SHIRT[cur[4]]);
      pv.innerHTML = preview();
      if (pop) { pv.classList.remove('pop'); void pv.offsetWidth; pv.classList.add('pop'); sparkle(6); }
    }
    box.onclick = function (ev) {
      var t = ev.target;
      while (t && t !== box && !(t.classList && (t.classList.contains('avtab') || t.classList.contains('avopt') || t.classList.contains('avrand') || t.classList.contains('avpose')))) { t = t.parentNode; }
      if (!t || t === box) { return; }
      if (t.classList.contains('avtab')) {
        tab = parseInt(t.getAttribute('data-tab'), 10);
        Array.prototype.forEach.call(box.querySelectorAll('.avtab'), function (b) { var on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
        box.querySelector('.avgrid').innerHTML = drawGrid();
        box.querySelector('.avgrid').setAttribute('aria-label', TABS[tab].label);
      } else if (t.classList.contains('avopt')) {
        var k = parseInt(t.getAttribute('data-k'), 10), i = parseInt(t.getAttribute('data-i'), 10);
        cur[k] = i;
        Array.prototype.forEach.call(box.querySelectorAll('.avopt'), function (b) { var on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
        refreshPreview(true);
        if (k !== tab) { box.querySelector('.avgrid').innerHTML = drawGrid(); }
      } else if (t.classList.contains('avrand')) {
        cur = parse(random(), null).slice();
        box.querySelector('.avgrid').innerHTML = drawGrid();
        refreshPreview(true); sparkle(6);
        t.classList.remove('roll'); void t.offsetWidth; t.classList.add('roll');
      } else if (t.classList.contains('avpose')) {
        posing = true; refreshPreview(false);
        var pv = box.querySelector('.avprev');
        pv.classList.remove('winpose'); void pv.offsetWidth; pv.classList.add('winpose');
        sparkle(16);
        clearTimeout(poseTimer);
        poseTimer = setTimeout(function () { posing = false; var p2 = box.querySelector('.avprev'); if (p2) { p2.classList.remove('winpose'); refreshPreview(false); } }, 1800);
      }
    };
    build();
    return { get: function () { return cur.join('-'); } };
  }

  window.KK_AVATAR = { svg: svg, parse: parse, random: random, editor: editor, COUNTS: COUNTS };
})();
