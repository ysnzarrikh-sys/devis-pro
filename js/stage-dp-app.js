/* DEVIS PRO — application (vanilla, sans dépendance) */
(function () {
  'use strict';
  var C = window.DPCalc, D = window.DPData, I = window.DPI18N;
  var KEY = 'devispro.v1';
  var $ = function (id) { return document.getElementById(id); };
  var app = $('app'), view = $('view'), topbar = $('topbar'), tabbar = $('tabbar');

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid(p) { return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /* ---------- état ---------- */
  var S = load();
  function blank() { return { v: 1, account: null, company: null, customers: [], quotes: [], invoices: [], cats: [], gone: {}, settings: { lang: 'fr' } }; }
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && raw.v === 1) { fixQuoteDates(raw); return raw; }
    } catch (e) {}
    return blank();
  }
  /* un devis sans date est un devis qui imprimera une date vide : on la remet à la source */
  function fixQuoteDates(st) {
    if (!st || !st.quotes) return st;
    var today = iso();
    st.quotes.forEach(function (q) {
      if (!q.date) {
        var c = String(q.createdAt || q.created || '').slice(0, 10);
        q.date = /^\d{4}-\d{2}-\d{2}$/.test(c) ? c : today;
      }
      if (!q.status) q.status = 'draft';
      if (!q.validUntil) {
        var vd = Number((st.company && st.company.validityDays) || 30);
        var p = String(q.date).split('-');
        if (p.length === 3) {
          var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + vd);
          q.validUntil = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
        }
      }
    });
    return st;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('Stockage plein. Exportez une sauvegarde.'); }
    if (window.DPSync) { try { window.DPSync.schedule(syncState()); } catch (e) {} }
  }
  function lang() { return S.settings.lang || 'fr'; }
  function t(k, vars) {
    var d = I[lang()] || I.fr;
    var s = d[k] != null ? d[k] : (I.fr[k] != null ? I.fr[k] : null);
    if (s == null) {
      /* clé absente : on affiche un mot lisible, jamais « status.undefined » */
      var tail = String(k == null ? '' : k).split('.').pop();
      if (!tail || tail === 'undefined' || tail === 'null' || tail === '') tail = String(k || '').split('.').pop() || '';
      if (tail === 'undefined' || tail === 'null') tail = '';
      s = tail ? tail.charAt(0).toUpperCase() + tail.slice(1) : '';
    }
    if (vars) Object.keys(vars).forEach(function (v) { s = s.replace('{' + v + '}', vars[v]); });
    return s;
  }
  function money(n) { return '<bdi dir="ltr">' + C.money(n, lang(), (S.company && S.company.currency) || 'MAD') + '</bdi>'; }
  function num(n, dec) { return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec === undefined ? 2 : dec }).format(Number(n) || 0); }

  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }

  /* ---------- hachage local du mot de passe (SHA-256 + sel) ---------- */
  function hashPass(pass, salt) {
    if (!window.crypto || !window.crypto.subtle) {
      return Promise.resolve('plain:' + btoa(unescape(encodeURIComponent(salt + pass))));
    }
    var buf = new TextEncoder().encode(salt + '|' + pass);
    return crypto.subtle.digest('SHA-256', buf).then(function (h) {
      return 'sha256:' + Array.prototype.map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }
  function salt() { return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); }

  /* ---------- dates ---------- */
  function iso(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addDays(s, n) { var p = String(s || iso()).split('-').map(Number); var d = new Date(p[0], (p[1] || 1) - 1, p[2] || 1); d.setDate(d.getDate() + n); return iso(d); }
  /* الأرقام اللي كيكتب المستعمل: الفاصلة عشرية، النقطة آلاف، الأرقام العربية */
  function moneyIn(v) {
    if (v === '' || v == null) return '';
    var s = String(v)
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
      .replace(/[\s\u00A0\u202F]/g, '')
      .replace(/,/g, '.')
      .replace(/\.(?=\d{3}(\D|$))/g, '')
      .replace(/[^\d.\-]/g, '');
    var n = parseFloat(s);
    return isFinite(n) ? n : '';
  }
  function dLabel(s) { if (!s) return '—'; var p = String(s).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; }

  /* ---------- accès données ---------- */
  function customer(id) {
    var c = S.customers.filter(function (x) { return x.id === id; })[0];
    if (c) return c;
    return (S.gone && id && S.gone[id]) || null;   /* client supprime : le devis garde son nom */
  }
  function quote(id) { return S.quotes.filter(function (q) { return q.id === id; })[0] || null; }
  function nextNumber() {
    var y = String(new Date().getFullYear()).slice(2), m = String(new Date().getMonth() + 1).padStart(2, '0');
    var pre = 'DEV-' + y + m + '-', n = 0;
    S.quotes.forEach(function (q) { if (q.number && q.number.indexOf(pre) === 0) n = Math.max(n, Number(q.number.split('-')[2]) || 0); });
    return pre + String(n + 1).padStart(3, '0');
  }
  function nextCreditNumber(inv) {
    var base = (inv && inv.number ? inv.number : nextInvoiceNumber()) + '-AV', num = base, i = 2;
    while (invoices().some(function (v) { return v.number === num; })) { num = base + '-' + i; i++; }
    return num;
  }

  /* ---------- icônes ---------- */
  function ic(name, size) {
    var s = size || 20;
    var p = {
      home: '<path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
      users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M17 5.2a3 3 0 0 1 0 5.6M18 14.4c2.1.7 3.5 2.4 3.5 5.6"/>',
      doc: '<path d="M6 2.8h7.5L19 8.3V21a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1z"/><path d="M13.2 3v5.3H18.7"/><path d="M8.6 13h6.8M8.6 17h4.6"/>',
      gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7.5 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.6 14H3.5a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 5.2 7.4l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 10 3.6V3.5a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.1a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      bell: '<path d="M18 16.5v-5a6 6 0 1 0-12 0v5l-1.6 2.4h15.2z"/><path d="M9.8 21.2a2.4 2.4 0 0 0 4.4 0"/>',
      back: '<path d="M15 5l-7 7 7 7"/>',
      chev: '<path d="M9 5l7 7-7 7"/>',
      trash: '<path d="M4 7h16M9 7V4.6h6V7M6.5 7l.9 13.4h9.2L17.5 7"/>',
      copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 5.5H5.5a1 1 0 0 0-1 1v10"/>',
      up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
      down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
      print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="7.5" rx="1.6"/><path d="M7 16.5h10v4H7z"/>',
      share: '<path d="M12 16V4M7.5 8.5 12 4l4.5 4.5"/><path d="M5 14v5.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V14"/>',
      check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
      x: '<path d="M6 6l12 12M18 6 6 18"/>',
      calc: '<rect x="4.5" y="3" width="15" height="18" rx="2"/><path d="M8 7.5h8M8 12h2M12 12h2M16 12h.01M8 16h2M12 16h2M16 16h.01"/>',
      logout: '<path d="M15 4.5H19a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-4"/><path d="M11 8 7 12l4 4M7 12h9"/>',
      chart: '<path d="M4 20V11M10 20V4.5M16 20v-6.5M21.5 20H2.5"/>'
    }[name] || '';
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }

  /* ---------- topbar / tabbar ---------- */
  function setTop(opts) {
    opts = opts || {};
    var back = opts.back ? '<button class="iconbtn ghost" data-act="back">' + ic('back', 21) + '</button>' : '';
    var right = opts.right || '';
    /* العنوان فالهيدر = رابط للرئيسية (بلا ما يتبدل الشكل) */
    topbar.innerHTML = back + '<button type="button" class="ttl" data-go="#/home" aria-label="' + esc(t('nav.home') || 'الرئيسية') + '">' + esc(opts.title || '') + (opts.sub ? '<span class="sub">' + esc(opts.sub) + '</span>' : '') + '</button>' + right;
  }
  function setTabs(active) {
    if (!S.account) { tabbar.hidden = true; return; }
    tabbar.hidden = false;
    var items = [['home', t('nav.home'), 'home'], ['clients', t('nav.clients'), 'users'], ['quotes', t('nav.quotes'), 'doc'], ['settings', t('nav.settings'), 'gear']];
    tabbar.innerHTML = items.map(function (it) {
      return '<button data-go="#/' + it[0] + '" class="' + (active === it[0] ? 'on' : '') + '">' + ic(it[2], 21) + '<span>' + esc(it[1]) + '</span></button>';
    }).join('');
  }

  /* ---------- feuille (modal) ---------- */
  function sheet(html) {
    $('sheetCard').innerHTML = html;
    $('sheet').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeSheet() { $('sheet').hidden = true; document.body.style.overflow = ''; }
  $('sheet').addEventListener('click', function (e) { if (e.target.id === 'sheet') closeSheet(); });

  /* ---------- navigation ---------- */
  function go(hash) { if (hash !== '#/trade') tradeDraft = null; if (location.hash === hash) route(); else location.hash = hash; }
  window.addEventListener('hashchange', route);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]');
    if (b) { e.preventDefault(); go(b.getAttribute('data-go')); return; }
    var a = e.target.closest('[data-act]');
    if (a) { var fn = ACT[a.getAttribute('data-act')]; if (fn) { e.preventDefault(); fn(a, e); } }
  });
  document.addEventListener('change', function (e) {
    var a = e.target.closest('select[data-act]');
    if (a) { var fn = ACT[a.getAttribute('data-act')]; if (fn) fn(a, e); }
  });

  var ACT = {};
  ACT.back = function () { history.length > 1 ? history.back() : go('#/home'); };
  ACT.closeSheet = closeSheet;

  /* ================= AUTH ================= */
  var authTab = 'register';
  var authMode = 'cloud';
  function viewAuth() {
    setTabs(null); tabbar.hidden = true;
    setTop({ title: '' });
    var L = lang();
    var cloud = authMode === 'cloud';
    var reg = authTab === 'register';
    var body;
    if (cloud) {
      body =
        '<h1>' + esc(reg ? t('auth.cloudTitle') : t('auth.cloudLoginTitle')) + '</h1>' +
        '<div class="lead">' + esc(t('auth.cloudLead')) + '</div>' +
        (reg ? '<label class="field"><span>' + esc(t('auth.name')) + '</span><input class="inp" id="aName" autocomplete="name" value="' + esc((S.account && S.account.name) || '') + '"></label>' : '') +
        '<label class="field"><span>' + esc(t('auth.email')) + '</span><input class="inp" id="aEmail" type="email" inputmode="email" autocomplete="email" value="' + esc((S.account && S.account.email) || (window.DPSync ? window.DPSync.email() : '')) + '"></label>' +
        '<label class="field"><span>' + esc(t('auth.password')) + '</span><input class="inp" id="aPass" type="password" autocomplete="' + (reg ? 'new-password' : 'current-password') + '"></label>' +
        '<div class="note">' + esc(t('auth.cloudNote')) + '</div>' +
        '<button class="btn full" data-act="cloudAuth">' + esc(reg ? t('auth.create') : t('auth.login')) + '</button>' +
        (reg ? '' : '<div style="text-align:center;margin-top:10px"><button class="small" style="color:var(--blue);font-weight:600" data-go="#/forgot">' + esc(t('auth.forgot')) + '</button></div>') +
        '<div style="text-align:center;margin-top:14px"><button class="small" style="color:var(--blue);font-weight:600" data-act="switchAuth">' +
          esc(reg ? t('auth.haveAccount') : t('auth.noAccount')) + '</button></div>' +
        '<div style="text-align:center;margin-top:6px"><button class="small" style="color:#66738a;font-weight:600" data-act="authMode" data-mode="local">' +
          esc(t('auth.cloudOff')) + '</button></div>';
    } else {
      body =
        '<h1>' + esc(reg ? t('auth.title') : t('auth.loginTitle')) + '</h1>' +
        '<div class="lead">' + esc(t('auth.lead')) + '</div>' +
        (reg ? '<label class="field"><span>' + esc(t('auth.name')) + '</span><input class="inp" id="aName" autocomplete="name" value="' + esc((S.account && S.account.name) || '') + '"></label>' : '') +
        '<label class="field"><span>' + esc(t('auth.email')) + '</span><input class="inp" id="aEmail" type="email" inputmode="email" autocomplete="email" value="' + esc((S.account && S.account.email) || '') + '"></label>' +
        '<label class="field"><span>' + esc(t('auth.password')) + '</span><input class="inp" id="aPass" type="password" autocomplete="' + (reg ? 'new-password' : 'current-password') + '"></label>' +
        '<div class="note">' + esc(t('auth.localNote')) + '</div>' +
        '<button class="btn full" data-act="doAuth">' + esc(reg ? t('auth.create') : t('auth.login')) + '</button>' +
        '<div style="text-align:center;margin-top:14px"><button class="small" style="color:var(--blue);font-weight:600" data-act="switchAuth">' +
          esc(reg ? t('auth.haveAccount') : t('auth.noAccount')) + '</button></div>' +
        '<div style="text-align:center;margin-top:6px"><button class="small" style="color:#66738a;font-weight:600" data-act="authMode" data-mode="cloud">' +
          esc(t('auth.modeCloud')) + '</button></div>';
    }
    view.innerHTML =
      '<div class="authwrap">' +
        '<div class="brand"><div class="mk">' + ic('doc', 22) + '</div>' +
          '<div><div style="font-weight:750;letter-spacing:-.3px">' + esc(t('app.name')) + '</div>' +
          '<div class="tiny muted">' + esc(t('app.tagline')) + '</div></div></div>' +
        '<div class="langpick">' + ['fr', 'ar', 'en'].map(function (l) {
          return '<button data-act="setLang" data-lang="' + l + '" class="' + (L === l ? 'on' : '') + '">' + (l === 'fr' ? 'Français' : l === 'ar' ? 'العربية' : 'English') + '</button>';
        }).join('') + '</div>' +
        '<div class="langpick" style="margin-top:-4px">' +
          '<button data-act="authMode" data-mode="cloud" class="' + (cloud ? 'on' : '') + '">' + esc(t('auth.modeCloud')) + '</button>' +
          '<button data-act="authMode" data-mode="local" class="' + (cloud ? '' : 'on') + '">' + esc(t('auth.modeLocal')) + '</button>' +
        '</div>' +
        '<button class="btn full ghost" style="margin-top:10px" data-act="demo">' + esc(t('auth.demo')) + '</button>' +
        '<div class="tiny muted" style="text-align:center;margin-top:6px;margin-bottom:14px">' + esc(t('auth.demoHint')) + '</div>' +
        body +
      '</div>';
  }
  ACT.authMode = function (b) { authMode = b.getAttribute('data-mode'); route(); };
  ACT.cloudAuth = function () {
    var email = ($('aEmail').value || '').trim().toLowerCase();
    var pass = $('aPass').value || '';
    var nm = $('aName') ? ($('aName').value || '').trim() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast(t('auth.errEmail'));
    if (pass.length < 6) return toast(t('auth.errPass6'));
    if (authTab === 'register' && !nm) return toast(t('auth.errName'));
    if (!window.DPSync) return toast(t('sync.errNet'));
    toast(t('sync.working'));
    var p = authTab === 'register' ? DPSync.signUp(email, pass, nm) : DPSync.signIn(email, pass);
    p.then(function (r) {
      if (!r.ok) {
        if (r.code === 'exists') return toast(t('sync.errExists'));
        if (r.code === 'bad') return toast(t('auth.wrong'));
        if (r.code === 'confirm') return toast(t('sync.errConfirm'));
        if (r.code === 'limit') return toast(t('sync.errLimit'));
        return toast(t('sync.errNet'));
      }
      S.account = S.account || {};
      S.account.email = email;
      S.account.name = nm || DPSync.name() || S.account.name || email;
      S.account.cloud = true;
      S.locked = false;
      save();
      toast(t('sync.syncing'));
      return DPSync.sync(S).then(function () {
        if (S.company) go('#/home'); else { route(); }
      });
    });
  };
  ACT.setLang = function (b) { S.settings.lang = b.getAttribute('data-lang'); save(); applyLang(); route(); };
  ACT.switchAuth = function () { authTab = authTab === 'register' ? 'login' : 'register'; route(); };
  ACT.demo = function () {
    var s = salt();
    hashPass('exemple', s).then(function (h) {
      S.account = { email: 'exemple@devispro.app', name: 'Yacine Zarrikh', salt: s, hash: h, demo: true, createdAt: new Date().toISOString() };
      S.locked = false;
      S.customers = []; S.quotes = [];
      seedSamples(true);
      save(); toast(t('toast.sample')); go('#/home');
    });
  };
  ACT.doAuth = function () {
    var email = ($('aEmail').value || '').trim().toLowerCase();
    var pass = $('aPass').value || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast(t('auth.errEmail'));
    if (pass.length < 4) return toast(t('auth.errPass'));
    if (authTab === 'register') {
      var name = ($('aName').value || '').trim();
      if (!name) return toast(t('auth.errName'));
      var s = salt();
      hashPass(pass, s).then(function (h) {
        S.account = { email: email, name: name, salt: s, hash: h, createdAt: new Date().toISOString() };
        S.locked = false;
        save(); go(S.company ? '#/home' : '#/company');
      });
    } else {
      if (!S.account) return toast(t('auth.wrong'));
      if (S.account.email !== email) return toast(t('auth.wrong'));
      hashPass(pass, S.account.salt).then(function (h) {
        if (h !== S.account.hash) return toast(t('auth.wrong'));
        S.locked = false; save();
        go(S.company ? '#/home' : '#/company');
      });
    }
  };

  /* ================= ENTREPRISE ================= */
  function viewCompany() {
    setTabs('settings');
    setTop({ title: t('company.title'), sub: S.account ? S.account.email : '' });
    var c = S.company || { currency: 'MAD', vat: 0, depositPct: 30, validityDays: 30, terms: { fr: '', ar: '', en: '' } };
    function f(k, label, ph, type, extra) {
      return '<label class="field"><span>' + esc(label) + '</span><input class="inp" data-c="' + k + '" type="' + (type || 'text') + '" ' + (extra || '') + ' value="' + esc(c[k] == null ? '' : c[k]) + '" placeholder="' + esc(ph || '') + '"></label>';
    }
    function up(k, label) {
      var v = c[k];
      return '<div class="field"><span>' + esc(label) + '</span><div class="upload">' +
        (v ? '<img src="' + v + '" alt="">' : '<div class="ph">' + esc(label.slice(0, 8)) + '</div>') +
        '<div class="grow"><button class="btn sm ghost" data-act="pickImg" data-k="' + k + '">' + esc(t('company.upload')) + '</button></div>' +
        (v ? '<button class="btn sm danger" data-act="clearImg" data-k="' + k + '">' + esc(t('company.remove')) + '</button>' : '') +
        '</div></div>';
    }
    view.innerHTML =
      '<div class="card"><div class="small muted" style="margin-bottom:6px">' + esc(t('company.lead')) + '</div>' +
        '<div class="tiny" style="color:#1f7a53;margin-bottom:10px">' + esc(t('company.onlyName')) + '</div>' +
        '<div class="grid2"><div>' + f('name', t('company.name'), 'Atlas Rénovation') + '</div><div>' + f('legal', t('company.legal'), 'SARL …') + '</div></div>' +
        '<div class="grid2"><div>' + f('phone', t('company.phone'), '06 …', 'tel', 'inputmode="tel"') + '</div><div>' + f('email', t('company.email'), '', 'email', 'inputmode="email"') + '</div></div>' +
        f('address', t('company.address'), '') +
        '<div class="grid2"><div>' + f('city', t('company.city'), 'Casablanca') + '</div><div>' + f('bank', t('company.bank'), 'RIB …') + '</div></div>' +
        '<div class="grid3">' + f('ice', t('company.ice')) + f('if', t('company.if')) + f('rc', t('company.rc')) + '</div>' +
        '<div class="grid3">' + f('patente', t('company.patente')) + f('cnss', t('company.cnss')) +
          '<label class="field"><span>' + esc(t('company.currency')) + '</span><select class="inp" data-c="currency">' +
          D.currencies.map(function (x) { return '<option value="' + x + '"' + (c.currency === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label></div>' +
      '</div>' +
      '<div class="card"><div class="row between" style="margin-bottom:10px"><b class="small">' + esc(t('settings.defaults')) + '</b></div>' +
        '<div class="grid3">' + f('vat', t('company.vatDefault'), '0', 'number', 'inputmode="decimal" step="0.1"') +
          f('depositPct', t('company.depositDefault'), '30', 'number', 'inputmode="decimal" step="1"') +
          f('validityDays', t('company.validityDays'), '30', 'number', 'inputmode="numeric" step="1"') + '</div>' +
        '<div class="note">' + esc(t('company.taxNote')) + '</div>' +
      '</div>' +
      '<div class="card">' + up('logo', t('company.logo')) + up('signature', t('company.signature')) + up('stamp', t('company.stamp')) + '</div>' +
      '<div class="card"><label class="field"><span>' + esc(t('company.terms')) + ' — ' + esc(t('quotes.docLang')) + '</span>' +
        '<select class="inp" id="termsLang" data-act="termsLang">' + D.langs.map(function (l) { return '<option value="' + l + '"' + (lang() === l ? ' selected' : '') + '>' + l.toUpperCase() + '</option>'; }).join('') + '</select></label>' +
        '<textarea class="inp" id="termsTxt" data-terms="1" rows="5">' + esc((c.terms && c.terms[lang()]) || '') + '</textarea></div>' +
      '<button class="btn full" data-act="saveCompany">' + esc(t('company.finish')) + '</button>' +
      '<input type="file" id="imgFile" accept="image/*" hidden>';
    view.querySelectorAll('[data-c]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var k = inp.getAttribute('data-c');
        S.company = S.company || { terms: {} };
        S.company[k] = (inp.type === 'number') ? (inp.value === '' ? '' : Number(inp.value)) : inp.value;
        save();
      });
    });
    var tt = view.querySelector('[data-terms]');
    if (tt) tt.addEventListener('input', function () {
      S.company = S.company || {}; S.company.terms = S.company.terms || {};
      S.company.terms[lang()] = tt.value; save();
    });
  }
  ACT.termsLang = function (sel) { S.settings.lang = sel.value; save(); applyLang(); viewCompany(); };
  ACT.pickImg = function (b) {
    var k = b.getAttribute('data-k'), input = $('imgFile');
    input.onchange = function () {
      var file = input.files && input.files[0]; if (!file) return;
      shrink(file, 900, function (dataUrl) {
        S.company = S.company || {}; S.company[k] = dataUrl; save(); viewCompany(); toast(t('toast.saved'));
      });
      input.value = '';
    };
    input.click();
  };
  ACT.clearImg = function (b) { S.company[b.getAttribute('data-k')] = ''; save(); viewCompany(); };
  ACT.saveCompany = function () {
    S.company = S.company || {};
    if (!String(S.company.name || '').trim()) return toast(t('company.errName'));
    S.company.terms = S.company.terms || {};
    if (S.company.vat === '' || S.company.vat == null) S.company.vat = 0;
    if (S.company.depositPct === '' || S.company.depositPct == null) S.company.depositPct = 0;
    if (!Number(S.company.validityDays)) S.company.validityDays = 30;
    if (!S.company.currency) S.company.currency = 'MAD';
    D.langs.forEach(function (l) { if (!S.company.terms[l]) S.company.terms[l] = D.sampleCompany.terms[l]; });
    save();
    go('#/home');
  };

  /* image -> dataURL compressé */
  function shrink(file, max, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.width, img.height));
        var cv = document.createElement('canvas');
        cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        cb(cv.toDataURL('image/png'));
      };
      img.onerror = function () { cb(fr.result); };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  /* ================= EXEMPLES ================= */
  function tagDemo(list) {
    (list || []).forEach(function (x) { if (x) x.demo = true; });
    return list;
  }
  function seedSamples(force) {
    if (!S.company || force) S.company = JSON.parse(JSON.stringify(D.sampleCompany));
    if (force || !S.customers.length) S.customers = tagDemo(JSON.parse(JSON.stringify(D.sampleCustomers)));
    if (force || !S.quotes.length) S.quotes = tagDemo(JSON.parse(JSON.stringify(D.sampleQuotes)));
    if (S.account) S.account.demo = true;
    save();
  }
  function demoCount() {
    return (S.customers || []).filter(function (x) { return x.demo; }).length +
           (S.quotes || []).filter(function (x) { return x.demo; }).length +
           (S.invoices || []).filter(function (x) { return x.demo; }).length;
  }
  function demoBadge() { return '<span class="badge ambe" style="font-size:10px">' + esc(t('demo.badge')) + '</span>'; }
  function demoBanner() {
    if (!demoCount()) return '';
    return '<div class="card" style="border-color:#c9a227;margin-bottom:12px">' +
      '<div class="row between" style="gap:8px"><b style="font-size:13px">' + esc(t('demo.badge')) + '</b>' +
      '<button class="btn sm" data-act="clearDemo">' + esc(t('demo.clear')) + '</button></div>' +
      '<div class="small muted" style="margin-top:6px">' + esc(t('demo.note')) + '</div></div>';
  }
  /* a sample must never leave the device: no backup, no sync */
  /* ---------- conflits de synchronisation : on ne perd jamais une version ---------- */
  function cl(k) {
    var L = lang();
    var D = {
      fr: {
        title: 'Ce devis a été modifié sur un autre appareil',
        body: 'Deux versions existent. Choisissez celle à garder : l\'autre sera conservée comme copie séparée, clairement étiquetée.',
        mine: 'Cet appareil', other: 'Autre appareil', keep: 'Garder celle-ci',
        client: 'Client', total: 'Total', date: 'Date', close: 'Plus tard'
      },
      en: {
        title: 'This quote was changed on another device',
        body: 'Two versions exist. Pick the one to keep: the other is saved as a separate, clearly labelled copy.',
        mine: 'This device', other: 'Other device', keep: 'Keep this one',
        client: 'Client', total: 'Total', date: 'Date', close: 'Later'
      },
      ar: {
        title: 'هاد الـdevis تبدل فجهاز آخر',
        body: 'كاينين جوج نسخ. ختار اللي بغيتي تحتفظ بيها: الأخرى كتتحفظ كنسخة منفصلة ومكتوب عليها.',
        mine: 'هاد الجهاز', other: 'جهاز آخر', keep: 'احتفظ بهادي',
        client: 'الكليان', total: 'المجموع', date: 'التاريخ', close: 'من بعد'
      }
    };
    return (D[L] || D.fr)[k] || k;
  }
  function conflictLine(rec) {
    var cu = customer(rec.customerId) || {};
    var tot = '';
    try { tot = money(C.quoteTotals(rec).totalInclTax); } catch (e) { tot = ''; }
    return '<div style="font-size:13px;line-height:1.5">' +
      '<b>' + esc(rec.number || '') + '</b><br>' +
      esc(rec.title || '') + '<br>' +
      esc(cu.company || cu.name || '') + '<br>' +
      (tot ? tot + ' · ' : '') + esc(frDate(rec.date || '')) + '</div>';
  }
  function conflictOverlay() {
    var list = S.conflicts || [];
    var old = document.getElementById('dpConflict');
    if (old) old.remove();
    if (!list.length) return;
    var c = list[0];
    var wrap = document.createElement('div');
    wrap.id = 'dpConflict';
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px';
    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;border-radius:16px;max-width:520px;width:100%;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.25);max-height:92vh;overflow:auto';
    box.innerHTML =
      '<div style="font-weight:700;font-size:15px;margin-bottom:6px">⚠️ ' + esc(cl('title')) + '</div>' +
      '<div style="font-size:12.5px;color:#475569;margin-bottom:12px">' + esc(cl('body')) + '</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:200px;border:1px solid #e2e8f0;border-radius:12px;padding:10px">' +
          '<div style="font-size:11px;color:#64748b;margin-bottom:6px">' + esc(cl('mine')) + '</div>' +
          conflictLine(c.local) +
          '<button class="btn" data-act="conflictKeep" data-id="' + esc(c.id) + '" data-keep="local" style="margin-top:10px;width:100%">' + esc(cl('keep')) + '</button>' +
        '</div>' +
        '<div style="flex:1;min-width:200px;border:1px solid #e2e8f0;border-radius:12px;padding:10px">' +
          '<div style="font-size:11px;color:#64748b;margin-bottom:6px">' + esc(cl('other')) + '</div>' +
          conflictLine(c.remote) +
          '<button class="btn ghost" data-act="conflictKeep" data-id="' + esc(c.id) + '" data-keep="remote" style="margin-top:10px;width:100%">' + esc(cl('keep')) + '</button>' +
        '</div>' +
      '</div>' +
      '<button class="btn ghost" data-act="conflictLater" style="margin-top:12px;width:100%">' + esc(cl('close')) + '</button>';
    wrap.appendChild(box);
    document.body.appendChild(wrap);
  }
  ACT.conflictKeep = function (b) {
    var id = b.getAttribute('data-id'), keep = b.getAttribute('data-keep');
    if (!window.DPSync || !DPSync.resolveConflict) return;
    S = DPSync.resolveConflict(S, id, keep);
    save();
    conflictOverlay();
  };
  ACT.conflictLater = function () {
    var el = document.getElementById('dpConflict');
    if (el) el.remove();
  };

  function syncState() {
    var c = JSON.parse(JSON.stringify(S));
    ['customers', 'quotes', 'invoices'].forEach(function (k) {
      c[k] = (c[k] || []).filter(function (x) { return !x.demo; });
    });
    return c;
  }

  function quoteTotal(q) { return C.quoteTotals(q); }
  function statusBadge(st) {
    st = st || 'draft';
    var cls = { draft: '', sent: 'blue', accepted: 'green', rejected: 'red', expired: 'amber', invoiced: 'green' }[st] || '';
    return '<span class="badge ' + cls + '">' + esc(t('status.' + st)) + '</span>';
  }

  /* ================= ACCUEIL ================= */
  function viewHome() {
    setTabs('home');
    setTop({ title: S.company ? S.company.name : t('app.name'), sub: t('app.tagline') });
    var qs = S.quotes.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    var sum = { total: 0, accepted: 0, pending: 0, profit: 0, count: qs.length };
    qs.forEach(function (q) {
      var x = quoteTotal(q);
      sum.total += x.totalInclTax;
      if (q.status === 'accepted') sum.accepted += x.totalInclTax;
      if (q.status === 'sent' || q.status === 'draft') sum.pending += x.totalInclTax;
      if (q.status === 'accepted') sum.profit += x.profit;
    });
    var recent = qs.slice(0, 4);
    view.innerHTML = demoBanner() +
      '<div class="hero"><div class="cap">' + esc(t('totals.ttc')) + ' — ' + esc(t('nav.quotes')) + '</div>' +
        '<div class="big">' + money(sum.total) + '</div>' +
        '<div class="stats">' +
          '<div><b>' + sum.count + '</b>' + esc(t('nav.quotes')) + '</div>' +
          '<div><b>' + money(Math.round(sum.accepted)) + '</b>' + esc(t('status.accepted')) + '</div>' +
          '<div><b>' + money(Math.round(sum.profit)) + '</b>' + esc(t('totals.profit')) + '</div>' +
        '</div></div>' +
      '<div class="kpis">' +
        '<div class="kpi"><div class="lbl">' + esc(t('status.draft') + ' + ' + t('status.sent')) + '</div><div class="val">' + money(sum.pending) + '</div></div>' +
        '<div class="kpi"><div class="lbl">' + esc(t('clients.title')) + '</div><div class="val">' + S.customers.length + '</div></div>' +
      '</div>' +
      '<div class="btnrow" style="margin-bottom:10px">' +
        '<button class="btn ghost grow" data-go="#/dash">' + ic('chart', 18) + ' ' + esc(t('dash.title')) + '</button>' +
      '</div>' +
      '<div class="btnrow" style="margin-bottom:14px">' +
        '<button class="btn grow" data-act="newQuote">' + ic('plus', 18) + ' ' + esc(t('quotes.new')) + '</button>' +
        '<button class="btn ghost" data-act="newClient" style="white-space:nowrap">' + ic('users', 18) + ' ' + esc(t('nav.clients')) + '</button>' +
      '</div>' +
      (recent.length ? '<div class="row between" style="margin:0 2px 8px"><b class="small">' + esc(t('nav.quotes')) + '</b>' +
        '<button class="small" style="color:var(--blue);font-weight:600" data-go="#/quotes">' + esc(t('common.all')) + ' →</button></div>' +
        recent.map(quoteRow).join('') : '<div class="empty"><div class="ico">' + ic('doc', 24) + '</div><b>' + esc(t('quotes.empty')) + '</b><div class="small" style="margin-top:6px">' + esc(t('quotes.emptyHint')) + '</div></div>');
  }

  function quoteRow(q) {
    var x = quoteTotal(q), c = customer(q.customerId);
    return '<div class="item" data-go="#/quote/' + q.id + '">' +
      '<div class="av">' + esc((c ? (c.name || '?') : '?').slice(0, 1).toUpperCase()) + '</div>' +
      '<div class="grow"><div class="t" dir="auto">' + esc(q.projectTitle || q.number) + '</div>' +
      '<div class="s" dir="auto">' + esc(q.number) + ' · ' + esc(c ? (c.company || c.name) : '—') + ' · ' + dLabel(q.date) + '</div></div>' +
      '<div style="text-align:end"><div class="amt">' + money(x.totalInclTax) + '</div><div style="margin-top:3px">' + statusBadge(q.status) + (q.demo ? ' ' + demoBadge() : '') + '</div></div></div>';
  }

  /* ================= CLIENTS ================= */
  var clientQuery = '';
  function viewClients() {
    setTabs('clients');
    setTop({ title: t('clients.title'), right: '<button class="iconbtn" data-act="newClient">' + ic('plus', 20) + '</button>' });
    var list = S.customers.slice().sort(function (a, b) { return (a.name || '').localeCompare(b.name || ''); });
    if (clientQuery) {
      var ql = clientQuery.toLowerCase();
      list = list.filter(function (c) { return ((c.name || '') + ' ' + (c.company || '') + ' ' + (c.phone || '') + ' ' + (c.city || '')).toLowerCase().indexOf(ql) >= 0; });
    }
    view.innerHTML =
      '<input class="inp" id="cq" placeholder="' + esc(t('common.search')) + '…" value="' + esc(clientQuery) + '" style="margin-bottom:12px">' +
      '<div class="small muted" style="margin:0 2px 8px">' + esc(t('clients.count', { n: S.customers.length })) + '</div>' +
      (list.length ? list.map(function (c) {
        var n = S.quotes.filter(function (q) { return q.customerId === c.id; }).length;
        return '<div class="item" data-act="editClient" data-id="' + c.id + '">' +
          '<div class="av">' + esc((c.name || '?').slice(0, 1).toUpperCase()) + '</div>' +
          '<div class="grow"><div class="t" dir="auto">' + esc(c.company || c.name) + '</div>' +
          '<div class="s" dir="auto">' + esc(c.company ? c.name + ' · ' : '') + esc(c.phone || '') + (c.city ? ' · ' + esc(c.city) : '') + '</div></div>' +
          '<div class="amt muted" style="font-size:12.5px">' + n + ' ' + esc(t('nav.quotes')).toLowerCase() + (c.demo ? ' · ' + demoBadge() : '') + '</div></div>';
      }).join('') :
        '<div class="empty"><div class="ico">' + ic('users', 24) + '</div><b>' + esc(t('clients.empty')) + '</b><div class="small" style="margin-top:6px">' + esc(t('clients.emptyHint')) + '</div>' +
        '<button class="btn" style="margin-top:16px" data-act="newClient">' + esc(t('clients.new')) + '</button></div>');
    var inp = $('cq');
    if (inp) inp.addEventListener('input', function () { clientQuery = inp.value; viewClients(); $('cq').focus(); $('cq').setSelectionRange(clientQuery.length, clientQuery.length); });
  }
  ACT.newClient = function () { clientSheet(null); };
  ACT.editClient = function (b) { clientSheet(b.getAttribute('data-id')); };

  function clientSheet(id) {
    var c = id ? customer(id) : { id: '', name: '', company: '', phone: '', email: '', billing: '', city: '', projectAddr: '', ice: '', notes: '' };
    function f(k, label, ph, type, wide) {
      return '<label class="field"><span>' + esc(label) + '</span><input class="inp" data-cf="' + k + '" type="' + (type || 'text') + '" value="' + esc(c[k] || '') + '" placeholder="' + esc(ph || '') + '"' + (wide ? ' style="min-height:64px"' : '') + '></label>';
    }
    sheet('<div class="row between" style="margin-bottom:12px"><h3 style="margin:0">' + esc(id ? t('clients.edit') : t('clients.new')) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      f('name', t('clients.name'), 'Salma Bennani') +
      f('company', t('clients.company') + ' (' + t('common.optional') + ')', 'Café Le Riad') +
      '<div class="grid2">' + f('phone', t('clients.phone'), '06 …', 'tel') + f('city', t('clients.city'), 'Casablanca') + '</div>' +
      f('email', t('clients.email'), '', 'email') +
      f('billing', t('clients.billing'), '') +
      f('projectAddr', t('clients.projectAddr') + ' (' + t('common.optional') + ')', '') +
      '<div class="grid2">' + f('ice', t('clients.ice')) + '' + '</div>' +
      f('notes', t('clients.notes'), '') +
      (id ? '<button class="btn ghost full" type="button" data-act="statement" data-id="' + id + '">' + esc(t('inv.statement')) + '</button>' : '') +
      '<button class="btn full" data-act="saveClient" data-id="' + esc(id || '') + '">' + esc(t('common.save')) + '</button>' +
      (id ? '<button class="btn full ghost" style="margin-top:8px" data-act="newQuoteFor" data-id="' + id + '">' + ic('doc', 18) + ' ' + esc(t('quotes.new')) + '</button>' : '') +
      (id ? '<button class="btn full danger" style="margin-top:8px" data-act="delClient" data-id="' + id + '">' + esc(t('common.delete')) + '</button>' : ''));
  }
  ACT.saveClient = function (b) {
    var id = b.getAttribute('data-id');
    var data = {};
    document.querySelectorAll('[data-cf]').forEach(function (i) { data[i.getAttribute('data-cf')] = i.value.trim(); });
    if (!data.name) return toast(t('clients.errName'));
    if (id) { var c = customer(id); Object.keys(data).forEach(function (k) { c[k] = data[k]; }); }
    else {
      data.id = uid('c'); data.createdAt = new Date().toISOString(); S.customers.push(data);
      var cq = currentQuote();
      if (cq && !cq.customerId) cq.customerId = data.id;
    }
    save(); closeSheet(); toast(t('toast.saved'));
    route();
  };
  ACT.delClient = function (b) {
    var id = b.getAttribute('data-id');
    var used = S.quotes.filter(function (q) { return q.customerId === id; }).length;
    if (!confirm(t('common.confirmDelete') + (used ? ' — ' + used + ' ' + t('quotes.title').toLowerCase() : ''))) return;
    var gone = customer(id);
    if (gone) { S.gone = S.gone || {}; S.gone[id] = gone; }
    S.customers = S.customers.filter(function (c) { return c.id !== id; });
    save(); closeSheet(); toast(t('toast.deleted')); route();
  };
  /* ================= LISTE DES DEVIS ================= */
  var qFilter = 'all';
  function viewQuotes() {
    setTabs('quotes');
    setTop({ title: t('quotes.title'), right: '<button class="iconbtn" data-act="newQuote">' + ic('plus', 20) + '</button>' });
    var invN = (S.invoices || []).length;
    var all = S.quotes.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    var counts = { all: all.length };
    ['draft', 'sent', 'accepted', 'invoiced', 'rejected'].forEach(function (s) { counts[s] = all.filter(function (q) { return q.status === s; }).length; });
    var list = qFilter === 'all' ? all : all.filter(function (q) { return q.status === qFilter; });
    view.innerHTML =
      '<div class="btnrow" style="margin-bottom:12px;flex-wrap:nowrap;overflow:auto;-webkit-overflow-scrolling:touch">' +
      ['all', 'draft', 'sent', 'accepted', 'invoiced', 'rejected'].map(function (s) {
        return '<button class="btn sm ' + (qFilter === s ? '' : 'ghost') + '" data-act="qFilter" data-s="' + s + '" style="flex:none">' +
          esc(s === 'all' ? t('common.all') : t('status.' + s)) + ' <span class="tiny" style="opacity:.7">' + (counts[s] || 0) + '</span></button>';
      }).join('') + '</div>' +
      '<button class="btn ghost full" style="margin:4px 0 12px" data-go="#/invoices">' + ic('print', 17) + ' ' + esc(t('inv.title')) + ' (' + invN + ')</button>' +
      (list.length ? list.map(quoteRow).join('') :
        '<div class="empty"><div class="ico">' + ic('doc', 24) + '</div><b>' + esc(t('quotes.empty')) + '</b><div class="small" style="margin-top:6px">' + esc(t('quotes.emptyHint')) + '</div>' +
        '<button class="btn" style="margin-top:16px" data-act="newQuote">' + esc(t('quotes.new')) + '</button></div>');
  }
  ACT.qFilter = function (b) { qFilter = b.getAttribute('data-s'); viewQuotes(); };

  /* ================= BIBLIOTHÈQUE DE PRIX ================= */
  function tradesAll() { return D.trades.concat(S.trades || []); }
  function tradeName(id) {
    var t = tradesAll().filter(function (x) { return x.id === id; })[0];
    return t ? (t[lang()] || t.fr) : id;
  }
  function defaultCatFor(tradeId) {
    var counts = {};
    (S.prices || []).forEach(function (it) {
      if (itemInTrade(it, tradeId) && it.cat) counts[it.cat] = (counts[it.cat] || 0) + 1;
    });
    var best = 'other', n = 0;
    Object.keys(counts).forEach(function (k) { if (counts[k] > n) { n = counts[k]; best = k; } });
    return best;
  }
  function itemName(it, l) {
    var n = it.name || {};
    return n[l || lang()] || n.fr || n.en || '';
  }
  /* Amorce la bibliothèque une fois, puis ajoute seulement les nouveaux articles
     livrés avec l'app (jamais ceux que l'utilisateur a supprimés ou modifiés). */
  function seedPrices() {
    S.prices = S.prices || [];
    S.trades = S.trades || [];
    var have = {};
    S.prices.forEach(function (p) { if (p && p.id) have[p.id] = 1; });
    if (typeof S.seedN !== 'number') {
      S.seedN = 0;
      for (var k = 0; k < D.prices.length; k++) if (have['lib-' + k]) S.seedN = k + 1;
    }
    var added = 0;
    for (var i = S.seedN; i < D.prices.length; i++) {
      if (have['lib-' + i]) continue;
      var p = D.prices[i];
      var rec = { id: 'lib-' + i, trade: p.trade, cat: p.cat, name: { fr: p.fr, ar: p.ar, en: p.en }, unit: p.unit, mat: p.mat, lab: p.lab, src: 'lib' };
      if (p.trades && p.trades.length) rec.trades = p.trades.slice();
      S.prices.push(rec);
      added++;
    }
    if (S.seedN !== D.prices.length) { S.seedN = D.prices.length; added = added || 1; }
    if (added) save();
  }
  var priceFilter = { q: '', trade: '', touched: false };
  var tradeDraft = null;
  function myTrades() {
    var s = S.settings || {};
    var list = (s.trades || []).slice();
    if (!list.length && s.mainTrade) list = [s.mainTrade];
    return list.filter(function (id) { return tradesAll().some(function (x) { return x.id === id; }); });
  }
  function hasTrades() { return myTrades().length > 0; }
  function isMine(tradeId) { return myTrades().indexOf(tradeId) >= 0; }
  /* un article peut appartenir à plusieurs métiers (ex. une caméra IP Hikvision :
     informatique & réseau ET caméras de surveillance). item.trades est optionnel. */
  function itemTrades(it) {
    if (it && it.trades && it.trades.length) return it.trades;
    return (it && it.trade) ? [it.trade] : [];
  }
  function itemInTrade(it, tradeId) { return itemTrades(it).indexOf(tradeId) >= 0; }
  function itemInMyTrades(it) { return itemTrades(it).some(isMine); }
  function priceTradeSel() { return priceFilter.touched ? priceFilter.trade : (hasTrades() ? 'mine' : ''); }
  function tradesOrdered() {
    var mine = myTrades();
    if (!mine.length) return tradesAll();
    var first = mine.map(function (id) { return tradesAll().filter(function (x) { return x.id === id; })[0]; });
    var rest = tradesAll().filter(function (x) { return mine.indexOf(x.id) < 0; });
    return first.filter(Boolean).concat(rest);
  }

  function tradeChips() {
    var sel = priceTradeSel();
    var mine = myTrades();
    var head = mine.length ? '<button data-act="priceTrade" data-t="mine" class="' + (sel === 'mine' ? 'on' : '') + '">' + esc(t('trade.mine')) + '</button>' : '';
    var one = mine.length > 1 ? mine.map(function (id) {
      var tr = tradesAll().filter(function (x) { return x.id === id; })[0];
      return '<button data-act="priceTrade" data-t="' + id + '" class="' + (sel === id ? 'on' : '') + '">' + esc(tr ? (tr[lang()] || tr.fr) : id) + '</button>';
    }).join('') : '';
    var all = '<button data-act="priceTrade" data-t="" class="' + (sel === '' ? 'on' : '') + '">' + esc(t('common.all')) + '</button>';
    return head + one + all;
  }

  /* ================= CHOIX DU MÉTIER ================= */
  function viewTrade() {
    setTabs(hasTrades() ? 'settings' : '');
    setTop({ title: t('trade.title'), sub: t('trade.sub'), back: hasTrades() });
    if (!Array.isArray(tradeDraft)) tradeDraft = myTrades().slice();
    var cur = tradeDraft;
    var rows = tradesAll().map(function (tr) {
      var n = (S.prices || []).filter(function (it) { return itemInTrade(it, tr.id); }).length;
      var on = cur.indexOf(tr.id) >= 0;
      var dim = (!on && cur.length >= 2) ? 'opacity:.5' : '';
      return '<div class="item" data-act="toggleTrade" data-id="' + tr.id + '" style="' + (on ? 'box-shadow:0 0 0 2px var(--blue) inset' : dim) + '">' +
        '<div class="av">' + esc((tr[lang()] || tr.fr).slice(0, 1).toUpperCase()) + '</div>' +
        '<div class="grow"><div class="t">' + esc(tr[lang()] || tr.fr) + '</div>' +
        '<div class="s">' + n + ' ' + esc(t('lib.items')) + '</div></div>' +
        '<div class="amt" style="color:var(--blue)">' + (on ? ic('check', 20) : '') + '</div></div>';
    }).join('');
    view.innerHTML = '<div class="card tight" style="padding:0;overflow:hidden">' + rows + '</div>' +
      '<div class="tiny muted" style="text-align:center;padding:10px 0 4px">' + esc(t('trade.hint')) + '</div>' +
      '<button class="btn full" style="margin-top:8px" data-act="saveTrades" id="saveTradesBtn">' + esc(t('trade.pick')) + ' <span id="tradeCount">(' + cur.length + ')</span></button>' +
      (hasTrades() ? '<button class="btn ghost full" style="margin-top:8px" data-go="#/home">' + esc(t('trade.later')) + '</button>' : '');
  }
  ACT.toggleTrade = function (b) {
    var id = b.getAttribute('data-id');
    var i = tradeDraft.indexOf(id);
    if (i >= 0) tradeDraft.splice(i, 1);
    else if (tradeDraft.length >= 2) return toast(t('trade.max2'));
    else tradeDraft.push(id);
    viewTrade();
  };
  ACT.saveTrades = function () {
    if (!tradeDraft.length) return toast(t('trade.needOne'));
    S.settings = S.settings || {};
    S.settings.trades = tradeDraft.slice();
    delete S.settings.mainTrade;
    priceFilter.trade = ''; priceFilter.touched = false;
    save();
    tradeDraft = null;
    toast(t('trade.saved'));
    go('#/home');
  };

  function viewPrices() {
    setTabs('settings');
    var q = normTxt(priceFilter.q || '');
    var toks = q ? q.split(' ').filter(Boolean) : [];
    var sel = priceTradeSel();
    var list = (S.prices || []).filter(function (it) {
      if (sel === 'mine' && !itemInMyTrades(it)) return false;
      if (sel && sel !== 'mine' && !itemInTrade(it, sel)) return false;
      if (!toks.length) return true;
      /* recherche par mots : tous les mots doivent être présents, accents et casse ignorés,
         dans le nom (fr/ar/en) ou dans la référence du modèle */
      var n = normTxt((it.name && (it.name.fr + ' ' + it.name.ar + ' ' + it.name.en)) || '');
      for (var i = 0; i < toks.length; i++) if (n.indexOf(toks[i]) < 0) return false;
      return true;
    });
    var subName = sel === 'mine' ? myTrades().map(tradeName).join(' · ') : (sel ? tradeName(sel) : '');
    setTop({ title: t('lib.title'), sub: list.length + ' ' + t('lib.items') + (subName ? ' · ' + subName : ''), back: true });
    var groups = {};
    list.forEach(function (it) { var g = (sel && sel !== 'mine') ? sel : it.trade; (groups[g] = groups[g] || []).push(it); });
    var h = '<div class="card tight"><div class="row between" style="gap:8px;margin-bottom:10px">' +
        '<input class="inp grow" id="pQ" placeholder="' + esc(t('lib.search')) + '" value="' + esc(priceFilter.q) + '">' +
        '<button class="iconbtn" data-act="newItem">' + ic('plus', 20) + '</button></div>' +
      '<div class="chips">' + tradeChips() + '</div></div>';
    var count = 0;
    tradesOrdered().forEach(function (tr) {
      var items = groups[tr.id]; if (!items || !items.length) return;
      count += items.length;
      h += '<div class="sechead" style="margin-top:14px"><span class="st">' + esc(tr[lang()] || tr.fr) + ' · ' + items.length + '</span></div>';
      items.forEach(function (it) {
        h += '<div class="item" data-act="editItem" data-id="' + it.id + '">' +
          '<div class="av">' + esc(itemName(it).slice(0, 1).toUpperCase()) + '</div>' +
          '<div class="grow"><div class="t" dir="auto">' + esc(itemName(it)) + '</div>' +
          '<div class="s">' + esc(t('unit.' + it.unit)) + ' · ' + esc(t('cat.' + it.cat)) + ' · ' + esc(t('lib.mat')) + ' ' + money(it.mat) + ' · ' + esc(t('lib.lab')) + ' ' + money(it.lab) + '</div></div>' +
          '<div class="amt">' + money((Number(it.mat) || 0) + (Number(it.lab) || 0)) + '</div></div>';
      });
    });
    if (!count) h += '<div class="empty">' + esc(t('lib.empty')) + '</div>';
    h += '<button class="btn full ghost" style="margin:14px 0 8px" data-act="newTrade">' + ic('plus', 17) + ' ' + esc(t('lib.newTrade')) + '</button>';
    h += '<div class="tiny muted" style="text-align:center;padding:0 0 26px">' + esc(t('lib.note')) + '</div>';
    view.innerHTML = h;
    var qi = $('pQ');
    if (qi) qi.addEventListener('input', function () {
      priceFilter.q = qi.value;
      clearTimeout(viewPrices._t);
      viewPrices._t = setTimeout(function () {
        var pos = qi.selectionStart; viewPrices();
        var n2 = $('pQ'); if (n2) { n2.focus(); try { n2.setSelectionRange(pos, pos); } catch (e) {} }
      }, 220);
    });
  }
  ACT.priceTrade = function (b) { priceFilter.trade = b.getAttribute('data-t'); priceFilter.touched = true; viewPrices(); };

  function itemSheet(it) {
    var isNew = !it || !(S.prices || []).some(function (x) { return x.id === it.id; });
    var defTrade = myTrades()[0] || priceFilter.trade || D.trades[0].id;
    it = it || { id: uid('it'), trade: defTrade, cat: defaultCatFor(defTrade), name: { fr: '', ar: '', en: '' }, unit: 'u', mat: 0, lab: 0, src: 'custom' };
    sheet('<div class="row between" style="margin-bottom:12px"><h3 style="margin:0">' + esc(isNew ? t('lib.newItem') : t('lib.editItem')) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      '<label class="field"><span>' + esc(t('lib.trade')) + '</span><select class="inp" id="iTrade">' +
        tradesAll().map(function (tr) { return '<option value="' + tr.id + '"' + (it.trade === tr.id ? ' selected' : '') + '>' + esc(tr[lang()] || tr.fr) + '</option>'; }).join('') + '</select></label>' +
      '<button class="small" style="color:var(--blue);font-weight:650;margin:-4px 0 10px" data-act="tradeInline">+ ' + esc(t('lib.newTrade')) + '</button>' +
      '<div id="tradeNew" hidden style="background:#f5f7fb;border-radius:12px;padding:10px;margin-bottom:12px">' +
        '<div class="grid2"><label class="field" style="margin:0"><span>' + esc(t('lib.nameFr')) + '</span><input class="inp" id="ntFr"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('lib.nameAr')) + '</span><input class="inp" id="ntAr" dir="rtl"></label></div>' +
        '<label class="field"><span>' + esc(t('lib.nameEn')) + '</span><input class="inp" id="ntEn" dir="ltr"></label>' +
        '<button class="btn sm full" data-act="saveTradeInline">' + esc(t('common.save')) + '</button></div>' +
      '<label class="field"><span>' + esc(t('lib.nameFr')) + '</span><input class="inp" id="iFr" dir="ltr" value="' + esc(it.name.fr) + '"></label>' +
      '<label class="field"><span>' + esc(t('lib.nameAr')) + '</span><input class="inp" id="iAr" dir="rtl" value="' + esc(it.name.ar) + '"></label>' +
      '<label class="field"><span>' + esc(t('lib.nameEn')) + '</span><input class="inp" id="iEn" dir="ltr" value="' + esc(it.name.en) + '"></label>' +
      '<div class="grid3"><label class="field" style="margin:0"><span>' + esc(t('quotes.unit')) + '</span><select class="inp" id="iUnit">' + unitOptions(it.unit) + '</select></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('lib.mat')) + '</span><input class="inp" inputmode="decimal" id="iMat" value="' + esc(it.mat) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('lib.lab')) + '</span><input class="inp" inputmode="decimal" id="iLab" value="' + esc(it.lab) + '"></label></div>' +
      '<label class="field"><span>' + esc(t('lib.cat')) + '</span><select class="inp" id="iCat">' + catOptions(it.cat) + '</select></label>' +
      '<button class="small" style="color:var(--blue);font-weight:650;margin:-4px 0 10px" data-act="catInline">+ ' + esc(t('lib.newCat')) + '</button>' +
      '<div id="catNew" hidden style="background:#f5f7fb;border-radius:12px;padding:10px;margin-bottom:12px">' +
        '<div class="grid2"><label class="field" style="margin:0"><span>' + esc(t('lib.nameFr')) + '</span><input class="inp" id="ncFr"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('lib.nameAr')) + '</span><input class="inp" id="ncAr" dir="rtl"></label></div>' +
        '<label class="field"><span>' + esc(t('lib.nameEn')) + '</span><input class="inp" id="ncEn" dir="ltr"></label>' +
        '<button class="btn sm full" data-act="saveCatInline">' + esc(t('common.save')) + '</button></div>' +
      '<button class="btn full" data-act="saveItem" data-id="' + it.id + '">' + esc(t('common.save')) + '</button>' +
      (isNew ? '' :
        '<div class="row" style="gap:8px;margin-top:8px">' +
        '<button class="btn sm ghost grow" data-act="moveItem" data-dir="-1" data-id="' + it.id + '">' + ic('up', 16) + ' ' + esc(t('trade.up')) + '</button>' +
        '<button class="btn sm ghost grow" data-act="moveItem" data-dir="1" data-id="' + it.id + '">' + ic('down', 16) + ' ' + esc(t('trade.down')) + '</button>' +
        '</div>') +
      (isNew ? '' : '<button class="btn full danger" style="margin-top:8px" data-act="delItem" data-id="' + it.id + '">' + ic('trash', 17) + ' ' + esc(t('common.delete')) + '</button>') +
      '<input type="hidden" id="iSrc" value="' + esc(it.src || 'custom') + '">');
    var trSel = $('iTrade');
    if (trSel) trSel.addEventListener('change', function () {
      var cSel = $('iCat');
      if (!cSel) return;
      var used = {};
      (S.prices || []).forEach(function (x) { if (x.trade === trSel.value) used[x.cat] = 1; });
      if (!used[cSel.value]) cSel.value = defaultCatFor(trSel.value);
    });
  }
  function itemDraft() {
    return {
      id: (document.querySelector('[data-act="saveItem"]') || {}).getAttribute ? document.querySelector('[data-act="saveItem"]').getAttribute('data-id') : uid('it'),
      trade: $('iTrade') ? $('iTrade').value : '',
      cat: $('iCat') ? $('iCat').value : 'other',
      unit: $('iUnit') ? $('iUnit').value : 'u',
      name: { fr: $('iFr') ? $('iFr').value : '', ar: $('iAr') ? $('iAr').value : '', en: $('iEn') ? $('iEn').value : '' },
      mat: $('iMat') ? $('iMat').value : 0,
      lab: $('iLab') ? $('iLab').value : 0,
      src: $('iSrc') ? $('iSrc').value : 'custom'
    };
  }
  ACT.tradeInline = function () { var b = $('tradeNew'); if (b) { b.hidden = false; if ($('ntFr')) $('ntFr').focus(); } };
  ACT.catInline = function () { var b = $('catNew'); if (b) { b.hidden = false; if ($('ncFr')) $('ncFr').focus(); } };
  ACT.saveTradeInline = function () {
    var fr = ($('ntFr').value || '').trim();
    if (!fr) return toast(t('lib.errName'));
    var draft = itemDraft();
    S.trades = S.trades || [];
    var id = uid('tr');
    S.trades.push({ id: id, fr: fr, ar: ($('ntAr').value || '').trim(), en: ($('ntEn').value || '').trim() });
    draft.trade = id;
    save(); itemSheet(draft); toast(t('lib.tradeAdded'));
  };
  ACT.saveCatInline = function () {
    var fr = ($('ncFr').value || '').trim();
    if (!fr) return toast(t('lib.errName'));
    var draft = itemDraft();
    S.cats = S.cats || [];
    var id = uid('cat');
    S.cats.push({ id: id, fr: fr, ar: ($('ncAr').value || '').trim(), en: ($('ncEn').value || '').trim() });
    draft.cat = id;
    save(); itemSheet(draft); toast(t('lib.catAdded'));
  };
  ACT.newItem = function () { itemSheet(null); };
  ACT.editItem = function (b) {
    var it = (S.prices || []).filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
    if (it) itemSheet(it);
  };
  ACT.saveItem = function (b) {
    var id = b.getAttribute('data-id');
    var fr = ($('iFr').value || '').trim();
    if (!fr) return toast(t('lib.errName'));
    var it = (S.prices || []).filter(function (x) { return x.id === id; })[0];
    var rec = {
      id: id, trade: $('iTrade').value, cat: $('iCat').value, unit: $('iUnit').value,
      name: { fr: fr, ar: ($('iAr').value || '').trim(), en: ($('iEn').value || '').trim() },
      mat: Number($('iMat').value) || 0, lab: Number($('iLab').value) || 0,
      src: ($('iSrc') && $('iSrc').value) || 'custom'
    };
    S.prices = S.prices || [];
    if (it && it.trades && it.trades.length && it.trade === rec.trade) rec.trades = it.trades.slice();
    if (it) { var i = S.prices.indexOf(it); S.prices[i] = rec; } else S.prices.unshift(rec);
    save(); closeSheet(); viewPrices(); toast(t('toast.saved'));
  };
  ACT.moveItem = function (b) {
    var id = b.getAttribute('data-id');
    var dir = Number(b.getAttribute('data-dir')) || 0;
    var arr = S.prices || [];
    var i = arr.map(function (x) { return x.id; }).indexOf(id);
    if (i < 0) return;
    var trade = arr[i].trade;
    var j = i + dir;
    while (j >= 0 && j < arr.length && arr[j].trade !== trade) j += dir;
    if (j < 0 || j >= arr.length) return toast(t('trade.edge'));
    var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    save(); itemSheet(arr[j]);
  };
  ACT.delItem = function (b) {
    if (!confirm(t('common.confirmDelete'))) return;
    var id = b.getAttribute('data-id');
    S.prices = (S.prices || []).filter(function (x) { return x.id !== id; });
    save(); closeSheet(); viewPrices(); toast(t('toast.deleted'));
  };
  ACT.newTrade = function () {
    sheet('<div class="row between" style="margin-bottom:12px"><h3 style="margin:0">' + esc(t('lib.newTrade')) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      '<label class="field"><span>' + esc(t('lib.nameFr')) + '</span><input class="inp" id="tFr"></label>' +
      '<label class="field"><span>' + esc(t('lib.nameAr')) + '</span><input class="inp" id="tAr" dir="rtl"></label>' +
      '<label class="field"><span>' + esc(t('lib.nameEn')) + '</span><input class="inp" id="tEn" dir="ltr"></label>' +
      '<button class="btn full" data-act="saveTrade">' + esc(t('common.save')) + '</button>');
  };
  ACT.saveTrade = function () {
    var fr = ($('tFr').value || '').trim();
    if (!fr) return toast(t('lib.errName'));
    S.trades = S.trades || [];
    S.trades.push({ id: uid('tr'), fr: fr, ar: ($('tAr').value || '').trim(), en: ($('tEn').value || '').trim() });
    save(); closeSheet(); viewPrices(); toast(t('toast.saved'));
  };

  /* choix d'articles depuis le devis */
  ACT.libSheet = function (b) {
    var secId = b.getAttribute('data-sec');
    var pick = (S.prices || []).slice().sort(function (a, b2) {
      return (itemInMyTrades(a) ? 0 : 1) - (itemInMyTrades(b2) ? 0 : 1);
    });
    var rows = pick.map(function (it) {
      return '<div class="item" data-act="addLib" data-id="' + it.id + '" data-sec="' + secId + '" data-n="' + esc((itemName(it) + ' ' + it.name.fr + ' ' + it.name.ar + ' ' + it.name.en + ' ' + tradeName(it.trade)).toLowerCase()) + '">' +
        '<div class="av">' + esc(itemName(it).slice(0, 1).toUpperCase()) + '</div>' +
        '<div class="grow"><div class="t" dir="auto">' + esc(itemName(it)) + '</div>' +
        '<div class="s">' + esc(tradeName(it.trade)) + ' · ' + esc(t('unit.' + it.unit)) + '</div></div>' +
        '<div class="amt">' + money((Number(it.mat) || 0) + (Number(it.lab) || 0)) + '</div></div>';
    }).join('');
    sheet('<div class="row between" style="margin-bottom:12px"><h3 style="margin:0">' + esc(t('lib.pick')) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      '<input class="inp" id="libQ" placeholder="' + esc(t('lib.search')) + '" style="margin-bottom:12px">' +
      '<div id="libList">' + (rows || '<div class="empty">' + esc(t('lib.empty')) + '</div>') + '</div>');
    var qi = $('libQ');
    if (qi) qi.addEventListener('input', function () {
      var v = qi.value.toLowerCase();
      view.querySelectorAll('#libList .item').forEach(function () {});
      document.querySelectorAll('#libList .item').forEach(function (el) {
        var n = el.getAttribute('data-n') || '';
        el.style.display = (!v || n.indexOf(v) >= 0) ? '' : 'none';
      });
    });
  };
  ACT.addLib = function (b) {
    var q = currentQuote(); if (!q) return;
    var sec = q.sections.filter(function (x) { return x.id === b.getAttribute('data-sec'); })[0];
    var it = (S.prices || []).filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
    if (!sec || !it) return;
    var line = emptyLine();
    line.descByLang = { fr: it.name.fr || '', ar: it.name.ar || it.name.fr || '', en: it.name.en || it.name.fr || '' };
    line.desc = line.descByLang[q.lang || 'fr'] || line.descByLang.fr;
    line.cat = it.cat; line.unit = it.unit;
    line.matUnit = Number(it.mat) || 0; line.labUnit = Number(it.lab) || 0;
    var idx = sec.items.map(function (x) { return !x.desc && !x.matUnit && !x.labUnit; }).indexOf(true);
    if (idx >= 0) sec.items[idx] = line; else sec.items.push(line);
    logVersion(q, 'lines'); save(); closeSheet(); viewQuote(q.id); toast(t('lib.added'));
  };

  /* ================= CONSTRUCTEUR DE DEVIS ================= */
  function newQuote(customerId) {
    var co = S.company || {};
    var q = {
      id: uid('q'), number: nextNumber(), date: iso(), validUntil: addDays(iso(), Number(co.validityDays) || 30),
      status: 'draft', customerId: customerId || (S.customers[0] ? S.customers[0].id : ''),
      lang: lang(), template: 'modern', projectRef: '', projectTitle: '', customerRef: '',
      marginPct: 30, transport: 0, otherExpenses: 0, overheadPct: 8,
      discountType: 'amount', discountValue: 0, vatPct: Number(co.vat) || 0,
      depositPct: Number(co.depositPct) || 0, notes: '', terms: '',
      sections: [{ id: uid('s'), title: t('quotes.section') + ' 1', items: [emptyLine()] }]
    };
    S.quotes.unshift(q); logVersion(q, 'created'); save();
    go('#/quote/' + q.id);
  }
  function emptyLine() {
    return { id: uid('l'), desc: '', cat: 'other', unit: 'u', qty: 1, matUnit: 0, labUnit: 0, equipUnit: 0, extraUnit: 0, marginPct: '', sellUnit: '' };
  }
  ACT.newQuote = function () {
    if (!S.customers.length) { toast(t('clients.emptyHint')); return clientSheet(null); }
    newQuote();
  };
  ACT.newQuoteFor = function (b) { closeSheet(); newQuote(b.getAttribute('data-id')); };

  function findLine(q, id) {
    var out = null;
    q.sections.forEach(function (s) { s.items.forEach(function (it) { if (it.id === id) out = { s: s, it: it }; }); });
    return out;
  }

  function unitOptions(sel) {
    return D.units.map(function (u) { return '<option value="' + u + '"' + (sel === u ? ' selected' : '') + '>' + esc(t('unit.' + u)) + '</option>'; }).join('');
  }
  function catsAll() { return D.cats.concat((S.cats || []).map(function (c) { return c.id; })); }
  function catName(id) {
    var c = (S.cats || []).filter(function (x) { return x.id === id; })[0];
    if (c) return c[lang()] || c.fr;
    return t('cat.' + id);
  }
  function catOptions(sel) {
    return catsAll().map(function (c) { return '<option value="' + c + '"' + (sel === c ? ' selected' : '') + '>' + esc(catName(c)) + '</option>'; }).join('');
  }

  function lineHTML(line, n, secId, count, quoteMargin) {
    var lt = C.lineTotals(line, quoteMargin);
    return '<div class="line" data-line="' + line.id + '">' +
      '<div class="lhead"><span class="ln">' + n + '</span>' +
        '<div class="grow" style="position:relative">' +
          '<input class="inp" data-l="' + line.id + '" data-f="desc" data-sugg="1" value="' + esc(line.desc) + '" placeholder="' + esc(t('quotes.desc')) + '" autocomplete="off" autocapitalize="none" style="width:100%;min-height:42px;padding:8px 10px">' +
          '<div class="sugg" id="sugg-' + line.id + '" hidden></div>' +
        '</div>' +
        '<button class="iconbtn ghost" data-act="lineMenu" data-id="' + line.id + '" data-sec="' + secId + '">' + ic('chev', 18) + '</button></div>' +
      '<div class="grid3" style="margin-bottom:8px">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.qty')) + '</span><input class="inp" inputmode="decimal" data-l="' + line.id + '" data-f="qty" value="' + esc(line.qty) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.unit')) + '</span><select class="inp" data-l="' + line.id + '" data-f="unit">' + unitOptions(line.unit) + '</select></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.margin')) + '</span><input class="inp" inputmode="decimal" data-l="' + line.id + '" data-f="marginPct" value="' + esc(line.marginPct) + '" placeholder="30"></label>' +
      '</div>' +
      '<div class="grid2" style="margin-bottom:8px">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.matUnit')) + '</span><input class="inp" inputmode="decimal" data-l="' + line.id + '" data-f="matUnit" value="' + esc(line.matUnit) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.labUnit')) + '</span><input class="inp" inputmode="decimal" data-l="' + line.id + '" data-f="labUnit" value="' + esc(line.labUnit) + '"></label>' +
      '</div>' +
      '<div class="grid3" style="margin-bottom:4px">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.equipUnit')) + '</span><input class="inp" inputmode="decimal" data-l="' + line.id + '" data-f="equipUnit" value="' + esc(line.equipUnit) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.extraUnit')) + '</span><input class="inp" inputmode="decimal" data-l="' + line.id + '" data-f="extraUnit" value="' + esc(line.extraUnit) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.sellUnit')) + '</span><input class="inp" inputmode="decimal" data-l="' + line.id + '" data-f="sellUnit" value="' + esc(line.sellUnit) + '" placeholder="' + esc(C.money(lt.sellUnit, lang(), (S.company && S.company.currency) || 'MAD')) + '"></label>' +
      '</div>' +
      '<div class="lsum"><span>' + esc(t('quotes.unitCost')) + ' <b data-out="cost">' + money(lt.unitCost) + '</b></span>' +
        '<span>' + esc(t('quotes.lineTotal')) + ' <b data-out="total">' + money(lt.total) + '</b></span>' +
        '<span class="p">' + esc(t('totals.profit')) + ' <b data-out="profit">' + money(lt.profit) + '</b></span></div>' +
      '</div>';
  }

  function totalsHTML(q) {
    var x = quoteTotal(q);
    function tr(label, val, cls) { return '<div class="tr ' + (cls || '') + '"><span>' + esc(label) + '</span><span>' + val + '</span></div>'; }
    var h = '<div class="totals" id="totalsCard"><div class="sechead" style="margin:0 0 6px"><span class="st">' + esc(t('quotes.calc')) + '</span></div>';
    h += tr(t('totals.material'), money(x.material), 'mut');
    h += tr(t('totals.labour'), money(x.labour), 'mut');
    if (x.equipment) h += tr(t('totals.equipment'), money(x.equipment), 'mut');
    if (x.additional) h += tr(t('totals.additional'), money(x.additional), 'mut');
    if (x.transport) h += tr(t('totals.transport'), money(x.transport), 'mut');
    if (x.other) h += tr(t('totals.other'), money(x.other), 'mut');
    h += tr(t('totals.direct'), money(x.directCost));
    h += tr(t('totals.overhead') + ' (' + num(x.overheadPct) + '%)', money(x.overhead));
    h += tr(t('totals.cost'), '<b>' + money(x.totalCost) + '</b>');
    h += '<div class="hr"></div>';
    h += tr(t('totals.sell'), '<b>' + money(x.sellSubtotal) + '</b>');
    if (x.discount) h += tr(t('totals.discount') + (x.discountType === 'pct' ? ' (' + num(x.discountValue) + '%)' : ''), '− ' + money(x.discount));
    h += tr(t('totals.taxable'), money(x.taxable), 'mut');
    h += tr(t('totals.vat') + ' (' + num(x.vatPct) + '%)', money(x.vat), 'mut');
    h += tr(t('totals.ttc'), money(x.totalInclTax), 'big');
    h += tr(t('totals.deposit') + ' (' + num(x.depositPct) + '%)', money(x.deposit), 'mut');
    h += tr(t('totals.balance'), money(x.balance), 'mut');
    h += '<div class="band' + (x.profit < 0 ? ' warn' : '') + '"><span>' + esc(t('totals.profit')) + ' <b>' + money(x.profit) + '</b></span>' +
      '<span>' + esc(t('totals.markup')) + ' ' + num(x.markupPct, 1) + '% · ' + esc(t('totals.marginOnSell')) + ' ' + num(x.marginOnSellPct, 1) + '%</span></div>';
    if (x.profit < 0) h += '<div class="band warn" style="margin-top:6px">' + esc(t('totals.warnLoss')) + '</div>';
    if (!Number(q.vatPct)) h += '<div class="band warn" style="margin-top:6px">' + esc(t('totals.vatUnset')) + '</div>';
    return h + '</div>';
  }

  function viewQuote(id) {
    var q = quote(id);
    if (!q) return go('#/quotes');
    setTabs('quotes');
    setTop({
      title: q.number, sub: (customer(q.customerId) ? (customer(q.customerId).company || customer(q.customerId).name) : '—'),
      back: true,
      right: '<button class="iconbtn" data-act="pdf" data-id="' + q.id + '">' + ic('print', 19) + '</button>'
    });
    var custOpts = S.customers.map(function (c) { return '<option value="' + c.id + '"' + (q.customerId === c.id ? ' selected' : '') + '>' + esc(c.company ? c.company + ' — ' + c.name : c.name) + '</option>'; }).join('');
    var h = '';
    h += '<div class="card tight"><div class="row between" style="margin-bottom:8px"><b class="small">' + esc(t('quotes.title')) + '</b>' + statusBadge(q.status) + '</div>' +
      '<div class="grid2">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.date')) + '</span><input class="inp" type="date" data-q="date" value="' + esc(q.date) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.validUntil')) + '</span><input class="inp" type="date" data-q="validUntil" value="' + esc(q.validUntil) + '"></label>' +
      '</div>' +
      '<div class="grid2">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.status')) + '</span><select class="inp" data-q="status">' +
          ['draft', 'sent', 'accepted', 'invoiced', 'rejected'].map(function (s) { return '<option value="' + s + '"' + (q.status === s ? ' selected' : '') + '>' + esc(t('status.' + s)) + '</option>'; }).join('') + '</select></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.docLang')) + '</span><select class="inp" data-q="lang">' +
          D.langs.map(function (l) { return '<option value="' + l + '"' + (q.lang === l ? ' selected' : '') + '>' + l.toUpperCase() + '</option>'; }).join('') + '</select></label>' +
      '</div></div>';

    h += '<div class="card tight"><div class="row between" style="margin-bottom:8px"><b class="small">' + esc(t('quotes.customer')) + '</b>' +
      '<button class="small" style="color:var(--blue);font-weight:600" data-act="newClient">+ ' + esc(t('clients.new')) + '</button></div>' +
      '<select class="inp" data-q="customerId" style="margin-bottom:9px"><option value="">— ' + esc(t('quotes.pick')) + ' —</option>' + custOpts + '</select>' +
      '<label class="field"><span>' + esc(t('quotes.projectTitle')) + '</span><input class="inp" data-q="projectTitle" value="' + esc(q.projectTitle) + '" placeholder="Rénovation salle de bain 8 m²"></label>' +
      '<div class="grid2">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.projectRef')) + '</span><input class="inp" data-q="projectRef" value="' + esc(q.projectRef) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.customerRef')) + '</span><input class="inp" data-q="customerRef" value="' + esc(q.customerRef) + '"></label>' +
      '</div></div>';

    q.sections.forEach(function (sec) {
      h += '<div class="sechead"><input class="inp secinp" data-sec-title="' + sec.id + '" value="' + esc(sec.title) + '" placeholder="' + esc(t('quotes.sectionTitle')) + '">' +
        '<button class="iconbtn ghost" data-act="delSection" data-sec="' + sec.id + '">' + ic('trash', 17) + '</button></div>';
      sec.items.forEach(function (line, i) { h += lineHTML(line, i + 1, sec.id, sec.items.length, q.marginPct); });
      h += '<div class="btnrow" style="margin-bottom:6px">' +
        '<button class="btn sm ghost grow" data-act="addLine" data-sec="' + sec.id + '">' + ic('plus', 16) + ' ' + esc(t('quotes.addLine')) + '</button>' +
        '<button class="btn sm ghost grow" data-act="libSheet" data-sec="' + sec.id + '">' + ic('doc', 16) + ' ' + esc(t('lib.pick')) + '</button></div>';
    });
    h += '<button class="btn sm ghost full" data-act="addSection">' + ic('plus', 16) + ' ' + esc(t('quotes.addSection')) + '</button>';

    h += '<div class="card tight" style="margin-top:14px"><b class="small">' + esc(t('quotes.more')) + '</b>' +
      '<div class="grid2" style="margin-top:9px">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.transport')) + '</span><input class="inp" inputmode="decimal" data-q="transport" value="' + esc(q.transport) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.other')) + '</span><input class="inp" inputmode="decimal" data-q="otherExpenses" value="' + esc(q.otherExpenses) + '"></label>' +
      '</div>' +
      '<div class="grid2">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.overhead')) + '</span><input class="inp" inputmode="decimal" data-q="overheadPct" value="' + esc(q.overheadPct) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.margin')) + '</span><input class="inp" inputmode="decimal" data-q="marginPct" value="' + esc(q.marginPct) + '"></label>' +
      '</div>' +
      '<div class="grid3">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.discount')) + '</span><select class="inp" data-q="discountType">' +
          '<option value="amount"' + (q.discountType === 'amount' ? ' selected' : '') + '>DH</option>' +
          '<option value="pct"' + (q.discountType === 'pct' ? ' selected' : '') + '>%</option></select></label>' +
        '<label class="field" style="margin:0"><span>&nbsp;</span><input class="inp" inputmode="decimal" data-q="discountValue" value="' + esc(q.discountValue) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.vat')) + '</span><input class="inp" inputmode="decimal" data-q="vatPct" value="' + esc(q.vatPct) + '"></label>' +
      '</div>' +
      '<div class="grid2">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.deposit')) + '</span><input class="inp" inputmode="decimal" data-q="depositPct" value="' + esc(q.depositPct) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.template')) + '</span><select class="inp" data-q="template">' +
          D.templates.map(function (tp) { return '<option value="' + tp + '"' + (q.template === tp ? ' selected' : '') + '>' + esc(t('tpl.' + tp)) + '</option>'; }).join('') + '</select></label>' +
      '</div>' +
      '<div class="grid2">' +
        '<label class="field" style="margin:0"><span>' + esc(t('tpl.prof')) + '</span><select class="inp" data-act="applyTemplate">' +
          '<option value="">' + esc(t('tpl.none')) + '</option>' +
          D.profTemplates.map(function (pt) { return '<option value="' + pt.id + '"' + (q.profTemplate === pt.id ? ' selected' : '') + '>' + esc(pt.name[lang()] || pt.name.fr) + '</option>'; }).join('') +
        '</select></label>' +
        '<label class="field" style="margin:0"><span>&nbsp;</span><button class="btn ghost full" data-act="quoteHistory" data-id="' + q.id + '">' + ic('doc', 17) + ' ' + esc(t('hist.title')) + ' (' + ((q.history || []).length) + ')</button></label>' +
      '</div>' +
      '<div class="btnrow">' +
        '<button class="btn sm ghost grow" data-go="#/calc/' + q.id + '">' + ic('gear', 16) + ' ' + esc(t('calc.title')) + '</button>' +
        '<button class="btn sm ghost grow" data-go="#/assist/' + q.id + '">' + ic('doc', 16) + ' ' + esc(t('asst.title')) + '</button>' +
      '</div>' +
      '<div class="btnrow">' +
        '<button class="btn sm ghost grow" data-act="newInvoice" data-id="' + q.id + '">' + ic('print', 16) + ' ' + esc(t('inv.create')) + '</button>' +
        '<button class="btn sm ghost grow" data-act="waQuote" data-id="' + q.id + '">' + ic('share', 16) + ' WhatsApp</button>' +
      '</div>' +
      '<div class="btnrow">' +
        '<button class="btn sm ghost grow" data-act="approveQuote" data-id="' + q.id + '">' + ic('doc', 16) + ' ' + esc(t('appr.title')) + '</button>' +
        (q.approved ? '<button class="btn sm ghost grow" data-act="approvalSlip" data-id="' + q.id + '">' + ic('print', 16) + ' ' + esc(t('appr.slip')) + '</button>' : '') +
      '</div>' +
      '</div>' +
      '</div>' +
      '<label class="field" style="margin:0"><span>' + esc(t('quotes.notes')) + '</span><textarea class="inp" data-q="notes" rows="2">' + esc((q.notesByLang && q.notesByLang[q.lang || 'fr']) || q.notes) + '</textarea></label>' +
      '</div>';

    h += totalsHTML(q);

    h += '<div class="btnrow" style="margin-bottom:20px">' +
      '<button class="btn" data-act="pdf" data-id="' + q.id + '">' + ic('print', 18) + ' PDF</button>' +
      '<button class="btn ghost grow" data-act="pdfDownload" data-id="' + q.id + '">' + ic('print', 18) + ' ' + esc(t('pdf.download')) + '</button>' +
      '<button class="btn ghost" data-act="share" data-id="' + q.id + '">' + ic('share', 18) + '</button>' +
      '<button class="btn ghost" data-act="dupQuote" data-id="' + q.id + '">' + ic('copy', 18) + '</button>' +
      '<button class="btn danger" data-act="delQuote" data-id="' + q.id + '">' + ic('trash', 18) + '</button>' +
      '</div>';
    view.innerHTML = h;

    view.querySelectorAll('[data-q]').forEach(function (inp) {
      var handler = function () {
        var k = inp.getAttribute('data-q'), v = inp.value;
        if (['transport', 'otherExpenses', 'overheadPct', 'marginPct', 'discountValue', 'vatPct', 'depositPct'].indexOf(k) >= 0) q[k] = moneyIn(v);
        else q[k] = v;
        if (k === 'lang' && q.notesByLang) q.notes = q.notesByLang[v] || q.notes;
        if (k === 'lang') q.sections.forEach(function (sec) { sec.items.forEach(function (it) { if (it.descByLang && it.descByLang[v]) it.desc = it.descByLang[v]; }); });
        logVersion(q, k === 'status' ? 'status' : (k === 'lang' ? 'lang' : 'edit'));
        save(); refresh(q);
      };
      inp.addEventListener('input', handler);
      inp.addEventListener('change', handler);
    });
    view.querySelectorAll('[data-sec-title]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var s = q.sections.filter(function (x) { return x.id === inp.getAttribute('data-sec-title'); })[0];
        if (s) { s.title = inp.value; save(); }
      });
    });
    view.querySelectorAll('[data-l]').forEach(function (inp) {
      var handler = function () {
        var f = findLine(q, inp.getAttribute('data-l')); if (!f) return;
        var k = inp.getAttribute('data-f'), v = inp.value;
        if (k === 'desc' || k === 'cat' || k === 'unit') f.it[k] = v;
        else if (k === 'marginPct' || k === 'sellUnit') f.it[k] = moneyIn(v);
        else { var mv = moneyIn(v); f.it[k] = (mv === '' ? 0 : mv); }
        logVersion(q, 'edit');
        save(); refresh(q);
      };
      inp.addEventListener('input', handler);
      inp.addEventListener('change', handler);
      if (inp.getAttribute('data-f') === 'desc') {
        inp.addEventListener('input', function () { showSugg(inp); });
        inp.addEventListener('focus', function () { setTimeout(function () { try { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} showSugg(inp); }, 120); });
        inp.addEventListener('blur', function () { setTimeout(function () { hideSugg(inp); }, 200); });
        inp.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') hideSugg(inp); });
      }
    });
  }

  /* ---------- suggestions d'articles pris dans la bibliothèque ---------- */
  function normTxt(v) {
    var x = String(v == null ? '' : v);
    if (x.normalize) x = x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return x.replace(/\u0640/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function suggPool() {
    var mine = myTrades();
    return (S.prices || []).filter(function (it) { return !mine.length || itemInMyTrades(it); });
  }
  function hideSugg(inp) {
    var box = inp.parentNode ? inp.parentNode.querySelector('.sugg') : null;
    if (box) { box.hidden = true; box.innerHTML = ''; }
  }
  function showSugg(inp) {
    if (!inp.parentNode) return;
    var box = inp.parentNode.querySelector('.sugg');
    if (!box) return;
    var query = normTxt(inp.value);
    if (!query) { hideSugg(inp); return; }
    var starts = [], inner = [];
    suggPool().forEach(function (it) {
      var nm = it.name || {};
      var names = [normTxt(nm.fr), normTxt(nm.ar), normTxt(nm.en)];
      var rank = -1;
      for (var a = 0; a < names.length; a++) { if (names[a] && names[a].indexOf(query) === 0) { rank = 0; break; } }
      if (rank < 0) { for (var b = 0; b < names.length; b++) { if (names[b] && names[b].indexOf(query) > 0) { rank = 1; break; } } }
      if (rank === 0) starts.push(it); else if (rank === 1) inner.push(it);
    });
    var list = starts.concat(inner).slice(0, 6);
    if (!list.length) {
      box.innerHTML = '<div class="sugg-empty">' + esc(t('quotes.suggNone')) + '</div>';
      box.hidden = false;
      placeSugg(inp, box);
      return;
    }
    var cur = (S.company && S.company.currency) || 'MAD';
    box.innerHTML = list.map(function (it) {
      var tr = tradesAll().filter(function (x) { return x.id === it.trade; })[0];
      var price = C.money((Number(it.mat) || 0) + (Number(it.lab) || 0), lang(), cur);
      return '<button type="button" class="sugg-row" data-act="pickSugg" data-id="' + it.id + '" data-line="' + inp.getAttribute('data-l') + '">' +
        '<span class="sugg-t" dir="auto">' + esc(itemName(it)) + '</span>' +
        '<span class="sugg-s">' + esc(t('unit.' + it.unit)) + ' · ' + price + (tr ? ' · ' + esc(tr[lang()] || tr.fr) : '') + '</span>' +
        '</button>';
    }).join('');
    box.hidden = false;
    placeSugg(inp, box);
  }
  function placeSugg(inp, box) {
    box.style.top = ''; box.style.bottom = ''; box.style.maxHeight = '';
    var r = inp.getBoundingClientRect();
    var below = Math.max(0, window.innerHeight - r.bottom - 10);
    var above = Math.max(0, r.top - 10);
    var natural = Math.min(box.scrollHeight || 232, 232);
    if (above > below) { box.style.top = 'auto'; box.style.bottom = 'calc(100% + 4px)'; }
    box.style.maxHeight = Math.max(100, Math.min(natural, Math.max(above, below))) + 'px';
  }
  ACT.pickSugg = function (b) {
    var q = currentQuote(); if (!q) return;
    var it = (S.prices || []).filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
    if (!it) return;
    var f = findLine(q, b.getAttribute('data-line'));
    if (!f) return;
    f.it.desc = itemName(it);
    if (it.cat) f.it.cat = it.cat;
    if (it.unit) {
      /* changer d'unité (m² -> unité) remet la quantité à 1 : 24 m² ne veut rien dire pour 24 caméras */
      if (f.it.unit && it.unit !== f.it.unit) f.it.qty = 1;
      f.it.unit = it.unit;
    }
    f.it.matUnit = Number(it.mat) || 0;
    f.it.labUnit = Number(it.lab) || 0;
    if (it.equip != null) f.it.equipUnit = Number(it.equip) || 0;
    if (it.extra != null) f.it.extraUnit = Number(it.extra) || 0;
    logVersion(q, 'lines'); save();
    viewQuote(q.id);
  };

  function refresh(q) {
    var x = quoteTotal(q);
    view.querySelectorAll('[data-line]').forEach(function (el) {
      var f = findLine(q, el.getAttribute('data-line')); if (!f) return;
      var lt = C.lineTotals(f.it, q.marginPct);
      el.querySelector('[data-out="cost"]').innerHTML = money(lt.unitCost);
      el.querySelector('[data-out="total"]').innerHTML = money(lt.total);
      el.querySelector('[data-out="profit"]').innerHTML = money(lt.profit);
    });
    var card = $('totalsCard');
    if (card) card.outerHTML = totalsHTML(q);
  }

  ACT.addSection = function () {
    var q = currentQuote(); if (!q) return;
    q.sections.push({ id: uid('s'), title: t('quotes.section') + ' ' + (q.sections.length + 1), items: [emptyLine()] });
    logVersion(q, 'lines'); save(); viewQuote(q.id);
  };
  ACT.addLine = function (b) {
    var q = currentQuote(); if (!q) return;
    var sec = q.sections.filter(function (s) { return s.id === b.getAttribute('data-sec'); })[0];
    if (!sec) return;
    sec.items.push(emptyLine()); logVersion(q, 'lines'); save(); viewQuote(q.id);
  };
  ACT.delSection = function (b) {
    var q = currentQuote(); if (!q) return;
    q.sections = q.sections.filter(function (s) { return s.id !== b.getAttribute('data-sec'); });
    if (!q.sections.length) q.sections.push({ id: uid('s'), title: t('quotes.section') + ' 1', items: [emptyLine()] });
    logVersion(q, 'lines'); save(); viewQuote(q.id);
  };
  ACT.lineMenu = function (b) {
    var q = currentQuote(); if (!q) return;
    var id = b.getAttribute('data-id');
    sheet('<div class="row between" style="margin-bottom:12px"><h3 style="margin:0">' + esc(t('quotes.section')) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      '<button class="btn full ghost" style="margin-bottom:8px" data-act="dupLine" data-id="' + id + '">' + ic('copy', 18) + ' ' + esc(t('quotes.dup')) + '</button>' +
      '<div class="btnrow" style="margin-bottom:8px">' +
        '<button class="btn ghost grow" data-act="moveLine" data-id="' + id + '" data-dir="-1">' + ic('up', 18) + ' ' + esc(t('quotes.up')) + '</button>' +
        '<button class="btn ghost grow" data-act="moveLine" data-id="' + id + '" data-dir="1">' + ic('down', 18) + ' ' + esc(t('quotes.down')) + '</button>' +
      '</div>' +
      '<button class="btn full danger" data-act="delLine" data-id="' + id + '">' + ic('trash', 18) + ' ' + esc(t('quotes.del')) + '</button>');
  };
  ACT.dupLine = function (b) {
    var q = currentQuote(); if (!q) return;
    var f = findLine(q, b.getAttribute('data-id')); if (!f) return;
    var copy = JSON.parse(JSON.stringify(f.it)); copy.id = uid('l');
    f.s.items.splice(f.s.items.indexOf(f.it) + 1, 0, copy);
    logVersion(q, 'lines'); save(); closeSheet(); viewQuote(q.id);
  };
  ACT.delLine = function (b) {
    var q = currentQuote(); if (!q) return;
    var f = findLine(q, b.getAttribute('data-id')); if (!f) return;
    f.s.items = f.s.items.filter(function (x) { return x.id !== f.it.id; });
    if (!f.s.items.length) f.s.items.push(emptyLine());
    logVersion(q, 'lines'); save(); closeSheet(); viewQuote(q.id);
  };
  ACT.moveLine = function (b) {
    var q = currentQuote(); if (!q) return;
    var f = findLine(q, b.getAttribute('data-id')); if (!f) return;
    var dir = Number(b.getAttribute('data-dir')), i = f.s.items.indexOf(f.it), j = i + dir;
    if (j < 0 || j >= f.s.items.length) return closeSheet();
    f.s.items.splice(i, 1); f.s.items.splice(j, 0, f.it);
    logVersion(q, 'lines'); save(); closeSheet(); viewQuote(q.id);
  };
  ACT.dupQuote = function (b) {
    var q = quote(b.getAttribute('data-id')); if (!q) return;
    var copy = JSON.parse(JSON.stringify(q));
    copy.id = uid('q'); copy.number = nextNumber(); copy.status = 'draft'; copy.date = iso();
    copy.validUntil = addDays(iso(), Number(S.company && S.company.validityDays) || 30);
    copy.history = []; S.quotes.unshift(copy); logVersion(copy, 'created'); save(); toast(t('toast.saved')); go('#/quote/' + copy.id);
  };
  ACT.delQuote = function (b) {
    if (!confirm(t('quotes.deleteQ'))) return;
    S.quotes = S.quotes.filter(function (q) { return q.id !== b.getAttribute('data-id'); });
    save(); toast(t('toast.deleted')); go('#/quotes');
  };
  function currentQuote() {
    var m = location.hash.match(/#\/quote\/(.+)$/);
    return m ? quote(m[1]) : null;
  }
  /* ================= TABLEAU DE BORD ================= */
  function monthKey(d) { return String(d || '').slice(0, 7); }
  function viewDash() {
    setTabs('home');
    setTop({ title: t('dash.title'), sub: t('dash.sub'), back: true });
    var all = (S.quotes || []).slice();
    var agg = { quoted: 0, accepted: 0, invoiced: 0, waiting: 0, rejected: 0, count: all.length, profit: 0, cashed: 0, due: 0 };
    (S.invoices || []).forEach(function (v) {
      var t2 = invTotals(v);
      agg.invoiced += t2.x.totalInclTax;
      agg.cashed += t2.paid;
      agg.due += t2.due > 0 ? t2.due : 0;
    });
    all.forEach(function (q) {
      var x = quoteTotal(q);
      agg.quoted += x.totalInclTax;
      if (q.status === 'accepted') { agg.accepted += x.totalInclTax; agg.profit += x.profit; }
      else if (q.status === 'invoiced') { agg.profit += x.profit; }
      else if (q.status === 'sent' || q.status === 'draft') agg.waiting += x.totalInclTax;
      else if (q.status === 'rejected') agg.rejected += x.totalInclTax;
    });
    var months = [];
    var now = new Date();
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), label: d.toLocaleDateString(lang() === 'ar' ? 'ar-MA' : (lang() === 'en' ? 'en-GB' : 'fr-FR'), { month: 'short' }), quoted: 0, won: 0, count: 0 });
    }
    all.forEach(function (q) {
      var k = monthKey(q.date);
      var m = months.filter(function (x) { return x.key === k; })[0];
      if (!m) return;
      var x = quoteTotal(q);
      m.quoted += x.totalInclTax; m.count++;
      if (q.status === 'accepted' || q.status === 'invoiced') m.won += x.totalInclTax;
    });
    var maxM = Math.max.apply(null, months.map(function (m) { return m.quoted; }).concat([1]));
    var byClient = {};
    all.forEach(function (q) {
      var c = customer(q.customerId);
      var id = q.customerId || 'none';
      byClient[id] = byClient[id] || { name: c ? (c.company || c.name) : t('dash.noClient'), quoted: 0, won: 0, count: 0 };
      var x = quoteTotal(q);
      byClient[id].quoted += x.totalInclTax; byClient[id].count++;
      if (q.status === 'accepted' || q.status === 'invoiced') byClient[id].won += x.totalInclTax;
    });
    var clients = Object.keys(byClient).map(function (k) { return byClient[k]; }).sort(function (a, b) { return b.quoted - a.quoted; }).slice(0, 6);
    var maxC = Math.max.apply(null, clients.map(function (c) { return c.quoted; }).concat([1]));
    function bar(pct, cls) { return '<div class="bar"><span class="' + (cls || '') + '" style="width:' + Math.max(2, Math.round(pct * 100)) + '%"></span></div>'; }
    var h = '<div class="card tight"><b class="small">' + esc(t('dash.pipeline')) + '</b>' +
      '<div class="grid2" style="margin-top:10px">' +
        '<div class="kpi"><div class="lbl">' + esc(t('dash.quoted')) + '</div><div class="val">' + money(agg.quoted) + '</div></div>' +
        '<div class="kpi"><div class="lbl">' + esc(t('status.accepted')) + '</div><div class="val">' + money(agg.accepted) + '</div></div>' +
        '<div class="kpi"><div class="lbl">' + esc(t('inv.billed')) + '</div><div class="val">' + money(agg.invoiced) + '</div></div>' +
        '<div class="kpi"><div class="lbl">' + esc(t('inv.cashed')) + '</div><div class="val">' + money(agg.cashed) + '</div></div>' +
        '<div class="kpi"><div class="lbl">' + esc(t('inv.due')) + '</div><div class="val">' + money(agg.due) + '</div></div>' +
        '<div class="kpi"><div class="lbl">' + esc(t('dash.waiting')) + '</div><div class="val">' + money(agg.waiting) + '</div></div>' +
      '</div>' +
      '<div class="small" style="margin-top:10px;color:#2fb37a;font-weight:650">' + esc(t('dash.profit') + ' ') + money(agg.profit) + '</div></div>' +
      '<div class="card tight"><b class="small">' + esc(t('dash.byMonth')) + '</b>' +
      months.map(function (m) {
        return '<div style="margin-top:10px"><div class="row between"><span class="tiny muted">' + esc(m.label) + ' · ' + m.count + '</span><span class="tiny"><b>' + money(m.quoted) + '</b></span></div>' +
          bar(m.quoted / maxM, '') + '<div class="tiny muted" style="margin-top:2px">' + esc(t('status.accepted') + ' + ' + t('status.invoiced') + ' : ') + money(m.won) + '</div></div>';
      }).join('') + '</div>' +
      '<div class="card tight"><b class="small">' + esc(t('dash.byClient')) + '</b>' +
      (clients.length ? clients.map(function (c) {
        return '<div style="margin-top:10px"><div class="row between"><span class="tiny">' + esc(c.name) + '</span><span class="tiny"><b>' + money(c.quoted) + '</b></span></div>' +
          bar(c.quoted / maxC, 'won') + '<div class="tiny muted" style="margin-top:2px">' + c.count + ' ' + esc(t('nav.quotes').toLowerCase()) + ' · ' + esc(t('status.accepted') + ' : ') + money(c.won) + '</div></div>';
      }).join('') : '<div class="empty">' + esc(t('dash.empty')) + '</div>') + '</div>' +
      '<div class="tiny muted" style="text-align:center;padding:6px 0 26px">' + esc(t('dash.note')) + '</div>';
    view.innerHTML = h;
  }

  /* ================= ASSISTANT DE DEVIS (règles locales) ================= */
  var ASSIST_RULES = [
    { t: ['salle de bain', 'salle de bains', 'حمام', 'bathroom', 'douche', 'دوش'], trades: ['waterproof', 'tiling', 'plumbing', 'kitchen'] },
    { t: ['carrelage', 'carreaux', 'زليج', 'tiling', 'faïence', 'faience'], trades: ['tiling'] },
    { t: ['étanchéité', 'etancheite', 'عزل', 'waterproof'], trades: ['waterproof'] },
    { t: ['peinture', 'peindre', 'صباغة', 'painting', 'enduit'], trades: ['painting'] },
    { t: ['plomberie', 'tuyau', 'robinet', 'صنبور', 'plumbing', 'chauffe-eau', 'wc', 'lavabo'], trades: ['plumbing'] },
    { t: ['électricité', 'electricite', 'prise', 'كهرباء', 'electrical', 'tableau', 'lumière'], trades: ['electrical'] },
    { t: ['plafond', 'جيبس', 'placo', 'plaster', 'faux plafond'], trades: ['plaster'] },
    { t: ['cuisine', 'مطبخ', 'kitchen', 'plan de travail'], trades: ['kitchen'] },
    { t: ['toiture', 'سقف', 'couverture', 'roofing', 'tuiles'], trades: ['roofing'] },
    { t: ['clim', 'تكييف', 'climatisation', 'chauffage', 'hvac'], trades: ['hvac'] },
    { t: ['menuiserie', 'bois', 'باب', 'carpentry', 'placard', 'parquet'], trades: ['carpentry'] },
    { t: ['aluminium', 'alu', 'fenêtre', 'fenetre', 'نافذة', 'baie'], trades: ['alu'] },
    { t: ['nettoyage', 'تنظيف', 'cleaning'], trades: ['cleaning'] },
    { t: ['jardin', 'حديقة', 'gazon', 'landscaping'], trades: ['landscaping'] },
    { t: ['soudure', 'حديد', 'fer', 'welding', 'portail', 'garde-corps'], trades: ['welding'] },
    { t: ['démolition', 'demolition', 'هدم', 'rénovation', 'renovation'], trades: ['renovation', 'masonry'] }
  ];
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[éèêë]/g, 'e').replace(/[àâä]/g, 'a').replace(/[îï]/g, 'i').replace(/[ôö]/g, 'o').replace(/[ùûü]/g, 'u').replace(/ç/g, 'c');
  }
  function assistantPropose(text) {
    var t0 = norm(text);
    if (!t0.trim()) return { lines: [], trades: [], area: 0 };
    var area = 0;
    var am = t0.match(/(\d+(?:[.,]\d+)?)\s*(m2|m²|م2|م²)/);
    if (am) area = Number(String(am[1]).replace(',', '.'));
    var trades = [];
    ASSIST_RULES.forEach(function (r) {
      var hit = r.t.some(function (w) { return t0.indexOf(norm(w)) >= 0; });
      if (hit) r.trades.forEach(function (tr) { if (trades.indexOf(tr) < 0) trades.push(tr); });
    });
    var lines = [];
    trades.forEach(function (tr) {
      var items = (S.prices || []).filter(function (it) { return it.trade === tr; });
      if (!items.length) return;
      var scored = items.map(function (it) {
        var nm = norm(itemName(it, 'fr') + ' ' + (it.name && it.name.ar || ''));
        var score = 0;
        var words = nm.split(/[^a-z0-9\u0600-\u06FF]+/).filter(function (w) { return w.length > 3; });
        words.forEach(function (w) { if (t0.indexOf(w) >= 0) score += 2; });
        return { it: it, score: score };
      }).sort(function (a, b) { return b.score - a.score; });
      var best = scored.filter(function (x) { return x.score > 0; });
      var keep = best.length ? best : scored;
      keep.slice(0, 2).forEach(function (x) {
        var it = x.it;
        var qty = 1;
        if (area > 0 && (it.unit === 'm2')) qty = area;
        else if (area > 0 && it.unit === 'ml') qty = Math.max(1, Math.round(Math.sqrt(area) * 4));
        lines.push({ itemId: it.id, desc: itemName(it, 'fr'), ar: it.name && it.name.ar || '', unit: it.unit, qty: qty, mat: it.mat, lab: it.lab, trade: tr, why: tradeName(tr) });
      });
    });
    return { lines: lines.slice(0, 10), trades: trades, area: area };
  }
  var assistState = { text: '', lines: [] };
  function viewAssist() {
    setTabs('settings');
    var target = calcTarget();
    setTop({ title: t('asst.title'), sub: target ? target.number : '', back: true });
    var h = '<div class="card"><div class="small muted" style="margin-bottom:8px">' + esc(t('asst.lead')) + '</div>' +
      '<textarea class="inp" id="asstText" rows="3" placeholder="' + esc(t('asst.ph')) + '">' + esc(assistState.text) + '</textarea>' +
      '<button class="btn full" style="margin-top:10px" data-act="asstRun">' + esc(t('asst.run')) + '</button>' +
      '<div class="tiny muted" style="margin-top:8px">' + esc(t('asst.local')) + '</div></div>';
    if (assistState.lines.length) {
      h += '<div class="card tight"><b class="small">' + esc(t('asst.proposed')) + '</b>' +
        (assistState.area ? '<div class="tiny muted" style="margin-top:4px">' + esc(t('asst.areaFound') + ' ' + num(assistState.area) + ' m²') + '</div>' : '') + '</div>';
      assistState.lines.forEach(function (l, i) {
        h += '<div class="item" style="align-items:flex-start"><div class="av">' + (i + 1) + '</div><div class="grow">' +
          '<div class="t" dir="auto" style="white-space:normal">' + esc(l.desc) + '</div>' +
          '<div class="s">' + esc(l.why + ' · ' + t('unit.' + l.unit) + ' · ' + t('lib.mat') + ' ' + C.money(l.mat, lang(), 'MAD') + ' · ' + t('lib.lab') + ' ' + C.money(l.lab, lang(), 'MAD')) + '</div>' +
          '<div class="row" style="margin-top:7px;gap:8px;align-items:center">' +
            '<input class="inp" style="width:84px" inputmode="decimal" data-asst-qty="' + i + '" value="' + esc(l.qty) + '">' +
            '<span class="tiny muted">' + esc(t('quotes.qty')) + '</span><span class="grow"></span>' +
            '<button class="iconbtn ghost" data-act="asstDrop" data-i="' + i + '" aria-label="' + esc(t('common.delete')) + '">' + ic('x', 17) + '</button>' +
          '</div></div></div>';
      });
      h += '<button class="btn full" data-act="asstAdd" style="margin-top:10px">' + ic('plus', 17) + ' ' + esc(t('asst.add') + (target ? ' ' + target.number : '')) + '</button>' +
        '<div class="tiny muted" style="text-align:center;padding:8px 0 4px">' + esc(t('asst.youDecide')) + '</div>';
    } else {
      h += '<div class="empty">' + esc(t('asst.empty')) + '</div>';
    }
    h += '<div class="tiny muted" style="text-align:center;padding:6px 0 26px">' + esc(t('asst.note')) + '</div>';
    view.innerHTML = h;
    view.querySelectorAll('[data-asst-qty]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var i = Number(inp.getAttribute('data-asst-qty'));
        if (assistState.lines[i]) assistState.lines[i].qty = inp.value === '' ? '' : Number(inp.value);
      });
    });
  }
  ACT.asstRun = function () {
    var el = $('asstText');
    assistState.text = el ? el.value : '';
    var r = assistantPropose(assistState.text);
    assistState.lines = r.lines;
    assistState.area = r.area;
    viewAssist();
    if (!r.lines.length) toast(t('asst.none'));
  };
  ACT.asstDrop = function (b) {
    var i = Number(b.getAttribute('data-i'));
    assistState.lines.splice(i, 1);
    viewAssist();
  };
  ACT.asstAdd = function () {
    var target = calcTarget();
    if (!target) return toast(t('calc.noQuote'));
    var sec = target.sections[0];
    assistState.lines.forEach(function (l) {
      var line = emptyLine();
      line.desc = l.desc; line.unit = l.unit; line.qty = Number(l.qty) || 0;
      line.matUnit = Number(l.mat) || 0; line.labUnit = Number(l.lab) || 0;
      line.descByLang = { fr: l.desc, ar: l.ar || l.desc, en: l.desc };
      var idx = sec.items.map(function (x) { return !x.desc && !x.matUnit && !x.labUnit; }).indexOf(true);
      if (idx >= 0) sec.items[idx] = line; else sec.items.push(line);
    });
    logVersion(target, 'lines'); save();
    assistState.lines = [];
    toast(t('asst.added'));
    go('#/quote/' + target.id);
  };

  /* ================= WHATSAPP & APPROBATION ================= */
  function waNumber(phone) {
    var d = String(phone || '').replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.indexOf('212') === 0) return d;
    if (d.charAt(0) === '0') return '212' + d.slice(1);
    if (d.length === 9) return '212' + d;
    return d;
  }
  function waMessage(doc, kind) {
    var L = doc.lang || 'fr';
    var cu = customer(doc.customerId) || {};
    var co = S.company || {};
    var x = quoteTotal(doc);
    var cur = co.currency || 'MAD';
    var amount = C.money(x.totalInclTax, L, cur);
    var who = cu.company || cu.name || '';
    if (L === 'ar') {
      if (kind === 'invoice') return 'السلام عليكم ' + who + '،\nهاد الفاتورة ' + doc.number + ' بمبلغ ' + amount + '.\n' + (co.name || '') + (co.phone ? ' · ' + co.phone : '');
      return 'السلام عليكم ' + who + '،\nها الديفي ' + doc.number + ' بمبلغ ' + amount + '.\nإلا كان موافق، جاوبني بـ «موافق» و نبداو.\n' + (co.name || '') + (co.phone ? ' · ' + co.phone : '');
    }
    if (L === 'en') {
      if (kind === 'invoice') return 'Hello ' + who + ',\nHere is invoice ' + doc.number + ' for ' + amount + '.\n' + (co.name || '') + (co.phone ? ' · ' + co.phone : '');
      return 'Hello ' + who + ',\nHere is quote ' + doc.number + ' for ' + amount + '.\nIf you agree, just reply "ok" and we start.\n' + (co.name || '') + (co.phone ? ' · ' + co.phone : '');
    }
    if (kind === 'invoice') return 'Bonjour ' + who + ',\nVoici la facture ' + doc.number + ' d\'un montant de ' + amount + '.\n' + (co.name || '') + (co.phone ? ' · ' + co.phone : '');
    return 'Bonjour ' + who + ',\nVoici le devis ' + doc.number + ' d\'un montant de ' + amount + '.\nSi vous êtes d\'accord, répondez « ok » et nous planifions le chantier.\n' + (co.name || '') + (co.phone ? ' · ' + co.phone : '');
  }
  function openWhatsApp(doc, kind) {
    var cu = customer(doc.customerId) || {};
    var num = waNumber(cu.phone);
    if (!num) return toast(t('wa.noPhone'));
    var url = 'https://wa.me/' + num + '?text=' + encodeURIComponent(waMessage(doc, kind));
    window.open(url, '_blank');
  }
  ACT.waQuote = function (b) { var q = quote(b.getAttribute('data-id')); if (q) openWhatsApp(q, 'quote'); };
  ACT.waInvoice = function (b) { var v = invoice(b.getAttribute('data-id')); if (v) openWhatsApp(v, 'invoice'); };

  /* approbation du client */
  ACT.approveQuote = function (b) {
    var q = quote(b.getAttribute('data-id')); if (!q) return;
    sheet('<div class="row between" style="margin-bottom:12px"><h3 style="margin:0">' + esc(t('appr.title')) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      '<label class="field"><span>' + esc(t('appr.date')) + '</span><input class="inp" type="date" id="apprDate" value="' + iso() + '"></label>' +
      '<label class="field"><span>' + esc(t('appr.note')) + '</span><input class="inp" id="apprNote" placeholder="' + esc(t('appr.notePh')) + '"></label>' +
      '<button class="btn full" data-act="saveApproval" data-id="' + q.id + '">' + esc(t('appr.save')) + '</button>' +
      '<div class="tiny muted" style="margin-top:8px">' + esc(t('appr.note2')) + '</div>');
  };
  ACT.saveApproval = function (b) {
    var q = quote(b.getAttribute('data-id')); if (!q) return;
    q.approved = { at: $('apprDate').value || iso(), note: ($('apprNote').value || '').trim(), by: (S.account && S.account.name) || '' };
    if (q.status === 'draft' || q.status === 'sent') q.status = 'accepted';
    logVersion(q, 'approve');
    save(); closeSheet(); viewQuote(q.id); toast(t('appr.saved'));
  };
  function buildSlip(q) {
    var co = S.company || {}, cu = customer(q.customerId) || {};
    var L = q.lang || 'fr';
    var T_ = function (k) { return (I[L] || I.fr)[k] || k; };
    var x = quoteTotal(q);
    var cur = co.currency || 'MAD';
    function m(v) { return '<bdi dir="ltr">' + C.money(v, L, cur) + '</bdi>'; }
    var rows = '';
    q.sections.forEach(function (sec) {
      sec.items.forEach(function (it) {
        if (!String(it.desc || '').trim()) return;
        var lt = C.lineTotals(it, q.marginPct);
        rows += '<tr><td class="des">' + esc(it.desc) + '</td><td class="c">' + num(it.qty) + '</td><td class="r">' + m(lt.total) + '</td></tr>';
      });
    });
    return '<div class="docpaper" dir="' + (L === 'ar' ? 'rtl' : 'ltr') + '">' +
      '<div class="dtop"><div class="dbrand"><div><div class="dco">' + esc(co.name || '') + '</div>' +
        '<div class="dmeta">' + [co.phone, co.email, co.city].filter(Boolean).map(esc).join(' · ') + '</div></div></div>' +
        '<div class="dtitle"><div class="dt">' + esc(T_('appr.slipTitle')) + '</div><div class="dn">N° ' + esc(q.number) + '</div>' +
        '<div class="dmeta">' + esc(T_('pdf.date')) + ' : ' + dLabel((q.approved && q.approved.at) || q.date) + '</div></div></div>' +
      '<div class="dparties"><div class="dbox"><div class="dlbl">' + esc(T_('pdf.client')) + '</div><div class="dnm">' + esc(cu.company || cu.name || '—') + '</div>' +
        '<div class="dmeta">' + [cu.phone, cu.city].filter(Boolean).map(esc).join(' · ') + '</div></div>' +
        '<div class="dbox"><div class="dlbl">' + esc(T_('quotes.projectTitle')) + '</div><div class="dnm">' + esc(q.projectTitle || '—') + '</div></div></div>' +
      '<table class="dtab"><thead><tr><th class="des">' + esc(T_('pdf.desc')) + '</th><th class="c">' + esc(T_('pdf.qty')) + '</th><th class="r">' + esc(T_('pdf.total')) + '</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="dsum"><table>' +
        '<tr class="dttc"><td>' + esc(T_('totals.ttc')) + '</td><td class="r">' + m(x.totalInclTax) + '</td></tr>' +
        (Number(q.depositPct) ? '<tr><td>' + esc(T_('totals.deposit')) + ' (' + num(q.depositPct) + '%)</td><td class="r">' + m(x.deposit) + '</td></tr>' : '') +
        '</table></div>' +
      (q.approved && q.approved.note ? '<div class="dterms"><div class="dlbl">' + esc(T_('appr.note')) + '</div><div class="dmeta">' + esc(q.approved.note) + '</div></div>' : '') +
      '<div class="dsign"><div class="dsignbox"><div class="dlbl">' + esc(T_('appr.clientSign')) + '</div><div class="dline"></div><div class="dmeta">' + esc(T_('appr.dateSign')) + ' : ____________________</div></div>' +
        '<div class="dsignbox"><div class="dlbl">' + esc(T_('appr.companySign')) + '</div><div class="dline"></div><div class="dmeta">' + esc(co.name || '') + '</div></div></div>' +
      '</div>';
  }
  ACT.approvalSlip = function (b) {
    var q = quote(b.getAttribute('data-id')); if (!q) return;
    var host = $('docview');
    if (!host) { host = document.createElement('div'); host.id = 'docview'; host.className = 'docview'; document.body.appendChild(host); }
    host.innerHTML = '<div class="docbar"><button class="btn sm" data-act="doPrint">' + ic('print', 17) + ' ' + esc(t('pdf.print')) + '</button>' +
      '<button class="btn sm ghost" data-act="pdfDownload" data-id="' + q.id + '">' + esc(t('pdf.download')) + '</button>' +
      '<button class="btn sm ghost" data-act="shareSlip" data-id="' + q.id + '">' + ic('share', 17) + '</button>' +
      '<button class="btn sm ghost" data-act="closeDoc">' + ic('x', 17) + '</button></div>' +
      '<div class="doccwrap">' + buildSlip(q) + '</div>';
    host.classList.add('on');
    document.body.style.overflow = 'hidden';
  };

  /* ================= FACTURES & PAIEMENTS ================= */
  function invoices() { return S.invoices || (S.invoices = []); }
  function invoice(id) { return invoices().filter(function (x) { return x.id === id; })[0] || null; }
  function nextInvoiceNumber() {
    var y = String(new Date().getFullYear()).slice(2), m = String(new Date().getMonth() + 1).padStart(2, '0');
    var pre = 'FAC-' + y + m + '-', n = 0;
    invoices().forEach(function (v) { if (v.number && v.number.indexOf(pre) === 0) n = Math.max(n, Number(v.number.split('-')[2]) || 0); });
    return pre + String(n + 1).padStart(3, '0');
  }
  function paidOf(inv) { return (inv.payments || []).reduce(function (a, p) { return a + (Number(p.amount) || 0); }, 0); }
  function creditsOf(invId) {
    return invoices().reduce(function (a, v) { return (v.kind === 'credit' && v.creditOf === invId) ? a + quoteTotal(v).totalInclTax : a; }, 0);
  }
  function invTotals(inv) {
    var x = quoteTotal(inv), paid = paidOf(inv);
    var cr = inv.kind === 'credit' ? 0 : creditsOf(inv.id);
    return { x: x, paid: paid, credit: cr, due: Math.round((x.totalInclTax - paid - cr) * 100) / 100 };
  }
  function invStatus(inv) {
    var t = invTotals(inv);
    if (t.paid <= 0.009) return inv.status === 'sent' ? 'sent' : 'draft';
    if (t.due <= 0.009) return 'paid';
    return 'partial';
  }
  /* ---------- التحصيل : التأخر، التذكير، كشف الحساب ---------- */
  function daysLate(v) {
    if (!v || !v.dueDate) return 0;
    var tv; try { tv = invTotals(v); } catch (e) { return 0; }
    if (!(tv.due > 0.009)) return 0;
    var d = Math.floor((Date.parse(iso()) - Date.parse(v.dueDate)) / 86400000);
    return d > 0 ? d : 0;
  }
  function lateBadge(v) {
    if (v && v.kind === 'credit') return '';
    var n = daysLate(v);
    if (!n) return '';
    return '<span class="badge red" style="margin-inline-start:6px">' + esc(t('inv.late') + ' ' + n + ' ' + (n === 1 ? t('inv.day') : t('inv.days'))) + '</span>';
  }
  function remindBody(v, lg) {
    var cu = customer(v.customerId) || {}, co = S.company || {};
    var tv = invTotals(v), cur = co.currency || 'MAD';
    var amt = C.money(tv.due, lg, cur);
    var who = cu.company || cu.name || '';
    var n = daysLate(v);
    if (lg === 'ar') {
      return 'السلام عليكم ' + who + '،\n' +
        'تذكير بخصوص الفاتورة ' + v.number + ' بمبلغ ' + amt + '، المستحق بتاريخ ' + dLabel(v.dueDate) +
        (n ? ' (متأخرة بـ ' + n + ' ' + (n === 1 ? 'يوم' : (n >= 3 && n <= 10 ? 'أيام' : 'يوماً')) + ')' : '') + '.\n' +
        'شكرا على تفهمكم.\n' + (co.name || '') + (co.phone ? ' · ' + co.phone : '');
    }
    if (lg === 'en') {
      return 'Hello ' + who + ',\n' +
        'A reminder about invoice ' + v.number + ' for ' + amt + ', due on ' + dLabel(v.dueDate) +
        (n ? ' (overdue by ' + n + ' ' + (n === 1 ? 'day' : 'days') + ')' : '') + '.\n' +
        'Thank you.\n' + (co.name || '') + (co.phone ? ' · ' + co.phone : '');
    }
    return 'Bonjour ' + who + ',\n' +
      'Sauf erreur de notre part, la facture ' + v.number + ' d\'un montant de ' + amt + ', échue le ' + dLabel(v.dueDate) +
      (n ? ' (en retard de ' + n + ' ' + (n === 1 ? 'jour' : 'jours') + ')' : '') + ', reste à régler.\n' +
      'Merci de votre attention.\n' + (co.name || '') + (co.phone ? ' · ' + co.phone : '');
  }
  ACT.remind = function (b) {
    var v = invoice(b.getAttribute('data-id')); if (!v) return;
    var cu = customer(v.customerId) || {};
    var fr = remindBody(v, 'fr'), ar = remindBody(v, 'ar');
    sheet('<div class="row between" style="margin-bottom:10px"><h3 style="margin:0">' + esc(t('inv.remindTitle')) + ' · ' + esc(v.number) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      '<div class="tiny muted" style="margin-bottom:10px">' + esc(t('inv.remindHint')) + '</div>' +
      '<label class="field"><span>FR</span><textarea class="inp" id="remFr" rows="5" dir="ltr">' + esc(fr) + '</textarea></label>' +
      '<label class="field"><span>AR</span><textarea class="inp" id="remAr" rows="5" dir="rtl">' + esc(ar) + '</textarea></label>' +
      '<div class="row" style="gap:8px;margin-top:6px">' +
        '<button class="btn grow" data-act="remindWa" data-id="' + v.id + '">WhatsApp</button>' +
        '<button class="btn ghost grow" data-act="remindMail" data-id="' + v.id + '">' + esc(t('inv.email')) + '</button>' +
        '<button class="btn ghost grow" data-act="remindCopy">' + esc(t('inv.copy')) + '</button>' +
      '</div>');
  };
  ACT.remindWa = function (b) {
    var v = invoice(b.getAttribute('data-id')); if (!v) return;
    var cu = customer(v.customerId) || {};
    var num = waNumber(cu.phone);
    if (!num) return toast(t('wa.noPhone'));
    var txt = remindBody(v, lang() === 'ar' ? 'ar' : (lang() === 'en' ? 'en' : 'fr'));
    window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(txt), '_blank');
  };
  ACT.remindMail = function (b) {
    var v = invoice(b.getAttribute('data-id')); if (!v) return;
    var cu = customer(v.customerId) || {};
    if (!cu.email) return toast(t('wa.noPhone'));
    var txt = remindBody(v, lang() === 'ar' ? 'ar' : (lang() === 'en' ? 'en' : 'fr'));
    var subj = (S.company && S.company.name ? S.company.name + ' · ' : '') + t('inv.remindTitle') + ' ' + v.number;
    location.href = 'mailto:' + encodeURIComponent(cu.email) + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(txt);
  };
  ACT.remindCopy = function () {
    var el = document.getElementById('remFr'), el2 = document.getElementById('remAr');
    var txt = (el ? el.value : '') + '\n\n' + (el2 ? el2.value : '');
    try { navigator.clipboard.writeText(txt); toast(t('inv.copied')); } catch (e) { toast(t('inv.copied')); }
  };
  ACT.credit = function (b) {
    var inv = invoice(b.getAttribute('data-id'));
    if (!inv) return;
    if (inv.kind === 'credit') { toast(t('inv.credit')); return; }
    creditSheet(inv);
  };
  function creditSheet(inv) {
    var rows = '';
    (inv.sections || []).forEach(function (sec) {
      (sec.items || []).forEach(function (it) {
        if (!String(it.desc || '').trim()) return;
        var lt = C.lineTotals(it, inv.marginPct);
        rows += '<div class="item"><input type="checkbox" class="chk" data-cr-line="' + it.id + '" checked style="margin:0 10px 0 0">' +
          '<div class="grow"><div class="t" dir="auto" style="white-space:normal">' + esc(it.desc) + '</div>' +
          '<div class="s">' + esc(num(it.qty) + ' ' + t('unit.' + (it.unit || 'u'))) + ' · ' + money(lt.total) + '</div></div>' +
          '<input class="inp qty" data-cr-qty="' + it.id + '" value="' + esc(num(it.qty)) + '" inputmode="decimal" style="width:72px;text-align:end">' +
          '</div>';
      });
    });
    sheet('<div class="row between" style="margin-bottom:12px"><h3 style="margin:0">' + esc(t('inv.credit')) + ' · ' + esc(inv.number) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      '<div class="small muted" style="margin-bottom:10px">' + esc(t('inv.creditHint')) + '</div>' +
      rows +
      '<button class="btn full" style="margin-top:10px" data-act="makeCredit" data-id="' + inv.id + '">' + esc(t('inv.creditCreate')) + '</button>');
  }
  ACT.makeCredit = function (b) {
    var inv = invoice(b.getAttribute('data-id')); if (!inv) return;
    var picks = {};
    document.querySelectorAll('[data-cr-line]').forEach(function (c) { picks[c.getAttribute('data-cr-line')] = c.checked; });
    var qtys = {};
    document.querySelectorAll('[data-cr-qty]').forEach(function (i) { qtys[i.getAttribute('data-cr-qty')] = i.value; });
    var any = false, allSell = 0, pickSell = 0;
    (inv.sections || []).forEach(function (sec) {
      (sec.items || []).forEach(function (it) {
        if (!String(it.desc || '').trim()) return;
        allSell += C.lineTotals(it, inv.marginPct).total;
      });
    });
    var cr = JSON.parse(JSON.stringify(inv));
    cr.sections = (cr.sections || []).map(function (sec) {
      var items = (sec.items || []).filter(function (it) { return picks[it.id]; }).map(function (it) {
        var q = moneyIn ? moneyIn(qtys[it.id]) : Number(String(qtys[it.id]).replace(',', '.'));
        if (!isFinite(q) || q <= 0) q = num(it.qty);
        q = Math.min(q, num(it.qty));
        any = true;
        pickSell += C.lineTotals(Object.assign({}, it, { qty: q }), inv.marginPct).total;
        return Object.assign({}, it, { qty: q });
      });
      return { id: sec.id, title: sec.title, items: items };
    }).filter(function (sec) { return sec.items.length; });
    if (!any) return toast(t('inv.errNoLines'));
    cr.id = uid('inv'); cr.kind = 'credit'; cr.number = nextCreditNumber(inv);
    cr.date = iso(); cr.dueDate = ''; cr.status = 'credit'; cr.payments = []; cr.history = [];
    cr.creditOf = inv.id; cr.creditOfNumber = inv.number;
    cr.depositPct = 0;
    /* transport et frais divers du devis sont refacturés au prorata des lignes créditées */
    var share = allSell > 0 ? Math.min(1, pickSell / allSell) : 1;
    if (share < 1) {
      cr.transport = Math.round(num(inv.transport) * share * 100) / 100;
      cr.otherExpenses = Math.round(num(inv.otherExpenses) * share * 100) / 100;
    }
    invoices().push(cr);
    save();
    closeSheet();
    toast(t('inv.creditCreated'));
    go('#/invoice/' + cr.id);
  };

  ACT.statement = function (b) {
    var cid = b.getAttribute('data-id');
    var cu = customer(cid) || {};
    var list = invoices().filter(function (v) { return v.customerId === cid; }).sort(function (a, b2) { return (a.date || '').localeCompare(b2.date || ''); });
    var due = 0, paid = 0, tot = 0;
    var rows = list.map(function (v) {
      var tv = invTotals(v), sg = v.kind === 'credit' ? -1 : 1;
      var gross = Math.round((tv.x.totalInclTax - tv.paid) * 100) / 100;
      due += sg * gross; paid += tv.paid; tot += sg * tv.x.totalInclTax;
      var n = daysLate(v);
      return '<div class="item" style="padding:9px 0"><div class="grow"><div class="t">' + esc(v.number) + '</div>' +
        '<div class="s">' + dLabel(v.date) + (v.dueDate ? ' · ' + esc(t('inv.dueDate')) + ' ' + dLabel(v.dueDate) : '') + (n ? ' · ' + esc(t('inv.late') + ' ' + n + ' ' + (n === 1 ? t('inv.day') : t('inv.days'))) : '') + '</div></div>' +
        '<div style="text-align:end"><div class="amt">' + (sg < 0 ? '-' : '') + money(gross) + '</div><div class="s muted">' + (sg < 0 ? '-' : '') + money(tv.x.totalInclTax) + '</div></div></div>';
    }).join('');
    sheet('<div class="row between" style="margin-bottom:10px"><h3 style="margin:0">' + esc(t('inv.statement')) + ' · ' + esc(cu.company || cu.name || '') + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      (list.length ? rows +
        '<div class="row between" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><b>' + esc(t('inv.totalDue')) + '</b><b class="num">' + money(due) + '</b></div>' +
        '<div class="tiny muted" style="margin-top:4px">' + esc(t('inv.billed')) + ' ' + money(tot) + ' · ' + esc(t('inv.cashed')) + ' ' + money(paid) + '</div>'
        : '<div class="empty">' + esc(t('inv.statementEmpty')) + '</div>'));
  };

  function invStatusBadge(inv) {
    if (inv.kind === 'credit') return '<span class="badge amber">' + esc(t('inv.credit')) + '</span>';
    var st = invStatus(inv);
    var cls = { draft: '', sent: 'blue', partial: 'amber', paid: 'green' }[st] || '';
    return '<span class="badge ' + cls + '">' + esc(t('inv.' + st)) + '</span>';
  }
  function invBadge(inv) { return invStatusBadge(inv) + lateBadge(inv); }
  function makeInvoiceFromQuote(q, lineIds) {
    var copy = JSON.parse(JSON.stringify(q));
    copy.id = uid('inv'); copy.number = nextInvoiceNumber(); copy.kind = 'invoice';
    copy.quoteId = q.id; copy.quoteNumber = q.number;
    copy.date = iso(); copy.dueDate = addDays(iso(), 30);
    copy.status = 'draft'; copy.payments = []; copy.history = [];
    copy.validUntil = '';
    if (lineIds && lineIds.length) {
      copy.sections = copy.sections.map(function (sec) {
        var items = sec.items.filter(function (it) { return lineIds.indexOf(it.id) >= 0; });
        return { id: sec.id, title: sec.title, items: items };
      }).filter(function (sec) { return sec.items.length; });
    }
    copy.depositPct = 0; /* la facture facture le total, pas un acompte du devis */
    invoices().unshift(copy);
    q.status = 'invoiced'; q.invoiceId = copy.id;
    save();
    return copy;
  }
  ACT.newInvoice = function (b) {
    var q = quote(b.getAttribute('data-id')); if (!q) return;
    var ex = invoices().filter(function (v) { return v.quoteId === q.id; })[0];
    if (ex) {
      var L = lang();
      var msg = L === 'ar' ? 'هاد الديڤي عندو فاتورة ' + ex.number + '. واش بغيت تصنع فاتورة أخرى؟'
        : L === 'en' ? 'This quote already has invoice ' + ex.number + '. Create another one?'
        : 'Ce devis a déjà la facture ' + ex.number + '. En créer une autre ?';
      if (!confirm(msg)) return;
    }
    invoiceSheet(q);
  };
  function invoiceSheet(q) {
    var rows = '';
    q.sections.forEach(function (sec) {
      sec.items.forEach(function (it) {
        if (!String(it.desc || '').trim()) return;
        rows += '<label class="item" style="cursor:pointer"><input type="checkbox" class="chk" data-inv-line="' + it.id + '" checked style="margin:0 10px 0 0">' +
          '<div class="grow"><div class="t" dir="auto">' + esc(it.desc) + '</div>' +
          '<div class="s">' + esc(num(it.qty) + ' ' + t('unit.' + it.unit) + ' · ' + C.money(C.lineTotals(it, q.marginPct).total, lang(), (S.company && S.company.currency) || 'MAD')) + '</div></div></label>';
      });
    });
    sheet('<div class="row between" style="margin-bottom:12px"><h3 style="margin:0">' + esc(t('inv.new')) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      '<div class="small muted" style="margin-bottom:10px">' + esc(t('inv.pickLines')) + '</div>' +
      rows +
      '<button class="btn full" style="margin-top:10px" data-act="makeInvoice" data-id="' + q.id + '">' + esc(t('inv.create')) + '</button>');
  }
  ACT.makeInvoice = function (b) {
    var q = quote(b.getAttribute('data-id')); if (!q) return;
    var ids = [];
    document.querySelectorAll('[data-inv-line]').forEach(function (c) { if (c.checked) ids.push(c.getAttribute('data-inv-line')); });
    if (!ids.length) return toast(t('inv.errNoLines'));
    var inv = makeInvoiceFromQuote(q, ids);
    closeSheet();
    toast(t('inv.created'));
    go('#/invoice/' + inv.id);
  };
  function vatRows(year) {
    var months = {};
    invoices().forEach(function (v) {
      var d = String(v.date || '').slice(0, 10);
      if (!/^\d{4}-\d{2}/.test(d)) return;
      if (year && d.slice(0, 4) !== String(year)) return;
      var x = C.quoteTotals(v), sg = v.kind === 'credit' ? -1 : 1;
      var k = d.slice(0, 7);
      var r = months[k] || (months[k] = { m: k, ht: 0, vat: 0, ttc: 0, n: 0 });
      r.ht += sg * x.sellSubtotal; r.vat += sg * x.vat; r.ttc += sg * x.totalInclTax; r.n++;
    });
    return Object.keys(months).sort().map(function (k) { return months[k]; });
  }
  function monthLabel(m) {
    try { return new Date(m + '-01T00:00:00').toLocaleDateString(lang() === 'ar' ? 'ar-MA' : lang(), { month: 'long', year: 'numeric' }); }
    catch (e) { return m; }
  }
  var vatYearSel = null;
  function vatYears() {
    var ys = {};
    invoices().forEach(function (v) { var d = String(v.date || '').slice(0, 4); if (/^\d{4}$/.test(d)) ys[d] = 1; });
    ys[String(new Date().getFullYear())] = 1;
    return Object.keys(ys).sort().reverse();
  }
  function vatYearNow() {
    var years = vatYears();
    return (vatYearSel && years.indexOf(vatYearSel) >= 0) ? vatYearSel : String(new Date().getFullYear());
  }
  ACT.vatYear = function (b) { vatYearSel = b.getAttribute('data-y'); viewVat(); };
  function viewVat() {
    setTabs('quotes');
    var years = vatYears(), year = vatYearNow();
    var rows = vatRows(year), tHt = 0, tVat = 0, tTtc = 0;
    rows.forEach(function (r) { tHt += r.ht; tVat += r.vat; tTtc += r.ttc; });
    setTop({ title: t('vat.title'), sub: year, back: true, right: '<button class="iconbtn" data-act="vatCsv">' + ic('doc', 19) + '</button>' });
    var h = '<div class="kpis">' +
      '<div class="kpi"><div class="lbl">' + esc(t('vat.ht')) + '</div><div class="val">' + money(tHt) + '</div></div>' +
      '<div class="kpi"><div class="lbl">' + esc(t('vat.vat')) + '</div><div class="val">' + money(tVat) + '</div></div>' +
      '</div>' +
      '<div class="card tight"><div class="row between"><b class="small">' + esc(t('vat.ttc')) + '</b><b>' + money(tTtc) + '</b></div></div>';
    if (years.length > 1) h += '<div class="chips" style="margin:6px 0 10px">' + years.map(function (y) {
      return '<button class="' + (y === year ? 'on' : '') + '" data-act="vatYear" data-y="' + y + '">' + y + '</button>';
    }).join('') + '</div>';
    if (!rows.length) h += '<div class="empty">' + esc(t('vat.empty')) + '</div>';
    rows.forEach(function (r) {
      h += '<div class="item"><div class="grow"><div class="t">' + esc(monthLabel(r.m)) + '</div>' +
        '<div class="s">' + esc(t('vat.ht')) + ' ' + money(r.ht) + ' · ' + esc(t('vat.vat')) + ' ' + money(r.vat) + '</div></div>' +
        '<div style="text-align:end"><div class="amt">' + money(r.ttc) + '</div><div class="s muted">' + r.n + '</div></div></div>';
    });
    h += '<div class="tiny muted" style="margin-top:10px">' + esc(t('vat.note')) + '</div>';
    view.innerHTML = h;
  }
  ACT.vatCsv = function () {
    var year = vatYearNow();
    var rows = vatRows(year);
    var sep = ';';
    var lines = [[t('vat.month'), t('vat.ht'), t('vat.vat'), t('vat.ttc'), t('vat.currency')].join(sep)];
    rows.forEach(function (r) {
      lines.push([monthLabel(r.m), C.money(r.ht, 'en', 'MAD').replace(/[^0-9.-]/g, ''), C.money(r.vat, 'en', 'MAD').replace(/[^0-9.-]/g, ''), C.money(r.ttc, 'en', 'MAD').replace(/[^0-9.-]/g, ''), (S.company && S.company.currency) || 'MAD'].join(sep));
    });
    var blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tva-' + year + '.csv';
    a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast(t('vat.exported'));
  };
  function viewInvoices() {
    setTabs('quotes');
    var list = invoices().slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    var total = 0, paid = 0;
    list.forEach(function (v) { var t = invTotals(v), sg = v.kind === 'credit' ? -1 : 1; total += sg * t.x.totalInclTax; paid += t.paid; });
    setTop({ title: t('inv.title'), sub: list.length + ' · ' + C.money(total, lang(), (S.company && S.company.currency) || 'MAD'), back: true, right: '<button class="iconbtn" data-act="goVat">' + ic('doc', 19) + '</button>' });
    ACT.goVat = ACT.goVat || function () { go('#/vat'); };
    var h = '<div class="kpis">' +
      '<div class="kpi"><div class="lbl">' + esc(t('inv.billed')) + '</div><div class="val">' + money(total) + '</div></div>' +
      '<div class="kpi"><div class="lbl">' + esc(t('inv.cashed')) + '</div><div class="val">' + money(paid) + '</div></div>' +
      '</div>';
    if (!list.length) h += '<div class="empty">' + esc(t('inv.empty')) + '</div>';
    list.forEach(function (v) {
      var tv = invTotals(v), c = customer(v.customerId), late = lateBadge(v);
      h += '<div class="item" data-go="#/invoice/' + v.id + '">' +
        '<div class="av">' + esc((c ? (c.name || '?') : '?').slice(0, 1).toUpperCase()) + '</div>' +
        '<div class="grow"><div class="t">' + esc(v.number) + '</div>' +
        '<div class="s" style="white-space:normal;overflow:visible;text-overflow:clip">' + esc(c ? (c.company || c.name) : '—') + ' · ' + dLabel(v.date) + (tv.due > 0.009 && !late && v.kind !== 'credit' ? ' · ' + esc(t('inv.due')) + ' ' + money(tv.due) : '') + '</div>' + (late ? '<div style="margin-top:5px">' + late + '</div>' : '') + '</div>' +
        '<div style="text-align:end"><div class="amt">' + (v.kind === 'credit' ? '-' : '') + money(tv.x.totalInclTax) + '</div><div style="margin-top:3px">' + invStatusBadge(v) + '</div></div></div>';
    });
    view.innerHTML = h;
  }
  function viewInvoice(id) {
    var v = invoice(id); if (!v) return go('#/quotes');
    setTabs('quotes');
    var tv = invTotals(v), c = customer(v.customerId);
    setTop({ title: v.number, sub: c ? (c.company || c.name) : '', back: true, right: '<button class="iconbtn" data-act="credit" data-id="' + v.id + '">' + ic('doc', 19) + '</button><button class="iconbtn" data-act="remind" data-id="' + v.id + '">' + ic('bell', 19) + '</button><button class="iconbtn" data-act="pdf" data-id="' + v.id + '">' + ic('print', 19) + '</button>' });
    var h = (v.kind === 'credit' && v.creditOfNumber ? '<div class="tiny muted" style="margin-bottom:6px">' + esc(t('inv.creditOf')) + ' ' + esc(v.creditOfNumber) + '</div>' : '') +
      '<div class="card tight"><div class="row between"><b class="small">' + esc(t('inv.title')) + '</b>' + invBadge(v) + '</div>' +
      '<div class="grid2" style="margin-top:9px">' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.date')) + '</span><input class="inp" type="date" data-inv="date" value="' + esc(v.date) + '"></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('inv.dueDate')) + '</span><input class="inp" type="date" data-inv="dueDate" value="' + esc(v.dueDate) + '"></label>' +
      '</div>' +
      '<div class="grid2">' +
        '<label class="field" style="margin:0"><span>' + esc(t('inv.state')) + '</span><select class="inp" data-inv="status">' +
          ['draft', 'sent'].map(function (x) { return '<option value="' + x + '"' + (v.status === x ? ' selected' : '') + '>' + esc(t('inv.' + x)) + '</option>'; }).join('') + '</select></label>' +
        '<label class="field" style="margin:0"><span>' + esc(t('quotes.docLang')) + '</span><select class="inp" data-inv="lang">' +
          D.langs.map(function (l) { return '<option value="' + l + '"' + (v.lang === l ? ' selected' : '') + '>' + l.toUpperCase() + '</option>'; }).join('') + '</select></label>' +
      '</div>' +
      (v.quoteId ? '<div class="tiny muted">' + esc(t('inv.fromQuote')) + ' <button class="small" style="color:var(--blue);font-weight:600" data-go="#/quote/' + v.quoteId + '">' + esc(v.quoteNumber || '') + '</button></div>' : '') +
      '</div>';
    // frozen lines
    h += '<div class="card tight"><b class="small">' + esc(t('inv.lines')) + '</b>';
    v.sections.forEach(function (sec) {
      h += '<div class="sechead" style="margin-top:8px"><span class="st">' + esc(sec.title) + '</span></div>';
      sec.items.forEach(function (it) {
        var lt = C.lineTotals(it, v.marginPct);
        h += '<div class="item" style="padding:10px"><div class="grow"><div class="t" dir="auto">' + esc(it.desc) + '</div>' +
          '<div class="s">' + esc(num(it.qty) + ' ' + t('unit.' + it.unit)) + '</div></div>' +
          '<div class="amt">' + money(lt.total) + '</div></div>';
      });
    });
    h += '</div>';
    h += totalsHTML(v);
    // payments
    h += '<div class="card tight"><div class="row between"><b class="small">' + esc(t('pay.title')) + '</b>' +
      '<button class="btn sm" data-act="addPayment" data-id="' + v.id + '">' + ic('plus', 16) + ' ' + esc(t('pay.add')) + '</button></div>' +
      '<div class="tr" style="margin-top:8px"><span>' + esc(t('pay.paid')) + '</span><span><b>' + money(tv.paid) + '</b></span></div>' +
      '<div class="tr"><span>' + esc(t('pay.due')) + '</span><span><b>' + money(tv.due) + '</b></span></div>' +
      ((v.payments || []).length ? (v.payments || []).map(function (p) {
        return '<div class="item" style="padding:9px"><div class="grow"><div class="t">' + esc(dLabel(p.date)) + '</div>' +
          '<div class="s">' + esc(t('pay.' + p.method)) + '</div></div>' +
          '<div class="amt">' + money(p.amount) + '</div>' +
          '<button class="iconbtn ghost" data-act="delPayment" data-id="' + v.id + '" data-p="' + p.id + '">' + ic('trash', 16) + '</button></div>';
      }).join('') : '<div class="tiny muted" style="margin-top:8px">' + esc(t('pay.none')) + '</div>') +
      '</div>';
    h += '<div class="btnrow" style="margin-bottom:20px">' +
      '<button class="btn grow" data-act="pdf" data-id="' + v.id + '">' + ic('print', 18) + ' ' + esc(t('pdf.btn')) + '</button>' +
      '<button class="btn ghost" data-act="waInvoice" data-id="' + v.id + '">' + ic('share', 18) + '</button>' +
      '<button class="btn danger" data-act="delInvoice" data-id="' + v.id + '">' + ic('trash', 18) + '</button></div>';
    view.innerHTML = h;
    view.querySelectorAll('[data-inv]').forEach(function (inp) {
      var h2 = function () {
        var k = inp.getAttribute('data-inv');
        v[k] = inp.value; save(); route();
      };
      inp.addEventListener('change', h2);
    });
  }
  ACT.addPayment = function (b) {
    var v = invoice(b.getAttribute('data-id')); if (!v) return;
    var tv = invTotals(v);
    sheet('<div class="row between" style="margin-bottom:12px"><h3 style="margin:0">' + esc(t('pay.add')) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      '<label class="field"><span>' + esc(t('pay.amount')) + '</span><input class="inp" inputmode="decimal" id="payAmt" value="' + esc(tv.due > 0 ? tv.due : '') + '"></label>' +
      '<label class="field"><span>' + esc(t('pay.date')) + '</span><input class="inp" type="date" id="payDate" value="' + iso() + '"></label>' +
      '<label class="field"><span>' + esc(t('pay.method')) + '</span><select class="inp" id="payMethod">' +
        ['cash', 'transfer', 'cheque', 'other'].map(function (m) { return '<option value="' + m + '">' + esc(t('pay.' + m)) + '</option>'; }).join('') + '</select></label>' +
      '<button class="btn full" data-act="savePayment" data-id="' + v.id + '">' + esc(t('common.save')) + '</button>');
  };
  ACT.savePayment = function (b) {
    var v = invoice(b.getAttribute('data-id')); if (!v) return;
    var amt = moneyIn($('payAmt').value); if (amt === '') amt = 0;
    if (!(amt > 0)) return toast(t('pay.errAmount'));
    v.payments = v.payments || [];
    v.payments.push({ id: uid('pay'), date: $('payDate').value || iso(), amount: amt, method: $('payMethod').value });
    save(); closeSheet(); viewInvoice(v.id); toast(t('pay.saved'));
  };
  ACT.delPayment = function (b) {
    var v = invoice(b.getAttribute('data-id')); if (!v) return;
    if (!confirm(t('common.confirmDelete'))) return;
    v.payments = (v.payments || []).filter(function (p) { return p.id !== b.getAttribute('data-p'); });
    save(); viewInvoice(v.id);
  };
  ACT.delInvoice = function (b) {
    if (!confirm(t('common.confirmDelete'))) return;
    var v = invoice(b.getAttribute('data-id'));
    S.invoices = invoices().filter(function (x) { return x.id !== b.getAttribute('data-id'); });
    if (v && v.quoteId) {
      var still = invoices().filter(function (x) { return x.quoteId === v.quoteId; })[0];
      var src = quote(v.quoteId);
      if (src && !still) { src.status = 'accepted'; src.invoiceId = null; }
    }
    save(); toast(t('toast.deleted')); go('#/invoices');
  };

  /* ================= CALCULATEURS DE CHANTIER ================= */
  var calcKind = 'surface';
  var calcState = {
    surface: { l: 4, w: 3, waste: 10 },
    paint: { area: 40, coats: 2, cov: 10, pot: 15 },
    tiles: { area: 12, cl: 60, cw: 60, waste: 10, box: 4 },
    concrete: { l: 4, w: 3, t: 12, dose: 350, steel: 80 },
    labour: { area: 40, perDay: 10, rate: 300 }
  };
  function calcTarget() {
    var m = (location.hash || '').match(/#\/calc\/(.+)$/);
    if (m) return quote(m[1]);
    return (S.quotes && S.quotes[0]) || null;
  }
  function calcResult(kind) {
    var c = calcState[kind];
    if (kind === 'surface') return window.DPTools.surface(c.l, c.w, c.waste);
    if (kind === 'paint') return window.DPTools.paint(c.area, c.coats, c.cov, c.pot);
    if (kind === 'tiles') return window.DPTools.tiles(c.area, c.cl, c.cw, c.waste, c.box);
    if (kind === 'concrete') return window.DPTools.concrete(c.l, c.w, c.t, c.dose, c.steel);
    return window.DPTools.labour(c.area, c.perDay, c.rate);
  }
  function calcFields(kind) {
    function f(k, label, ph, step) {
      return '<label class="field"><span>' + esc(label) + '</span><input class="inp" inputmode="decimal" data-calc="' + k + '" data-kind="' + kind + '" value="' + esc(calcState[kind][k]) + '" placeholder="' + esc(ph || '') + '"></label>';
    }
    if (kind === 'surface') return '<div class="grid2">' + f('l', t('calc.length'), '4') + f('w', t('calc.width'), '3') + '</div>' + f('waste', t('calc.waste'), '10');
    if (kind === 'paint') return '<div class="grid2">' + f('area', t('calc.area'), '40') + f('coats', t('calc.coats'), '2') + '</div>' + '<div class="grid2">' + f('cov', t('calc.coverage'), '10') + f('pot', t('calc.pot'), '15') + '</div>';
    if (kind === 'tiles') return '<div class="grid2">' + f('area', t('calc.area'), '12') + f('waste', t('calc.waste'), '10') + '</div>' +
      '<div class="grid2">' + f('cl', t('calc.tileL'), '60') + f('cw', t('calc.tileW'), '60') + '</div>' + f('box', t('calc.perBox'), '4');
    if (kind === 'concrete') return '<div class="grid2">' + f('l', t('calc.length'), '4') + f('w', t('calc.width'), '3') + '</div>' +
      '<div class="grid2">' + f('t', t('calc.thick'), '12') + f('dose', t('calc.dose'), '350') + '</div>' + f('steel', t('calc.steel'), '80');
    return '<div class="grid2">' + f('area', t('calc.area'), '40') + f('perDay', t('calc.perDay'), '10') + '</div>' + f('rate', t('calc.rate'), '300');
  }
  function calcRows(kind) {
    var r = calcResult(kind), out = [];
    var m2 = function (v) { return num(v) + ' m²'; };
    if (kind === 'surface') out = [[t('calc.net'), m2(r.net)], [t('calc.waste'), m2(r.waste)], [t('calc.gross'), m2(r.gross)]];
    else if (kind === 'paint') out = [[t('calc.litres'), num(r.litres, 1) + ' L'], [t('calc.pots'), r.pots + ' × ' + r.potLitres + ' L']];
    else if (kind === 'tiles') out = [[t('calc.tilesNet'), num(r.tilesNet)], [t('calc.tilesGross'), num(r.tilesGross)], [t('calc.boxes'), num(r.boxes)], [t('calc.gross'), m2(r.areaGross)]];
    else if (kind === 'concrete') out = [[t('calc.volume'), num(r.volume, 3) + ' m³'], [t('calc.cement'), r.cementBags + ' × 50 kg'], [t('calc.sand'), num(r.sandM3) + ' m³'], [t('calc.gravel'), num(r.gravelM3) + ' m³'], [t('calc.steelQty'), num(r.steelKg) + ' kg']];
    else out = [[t('calc.days'), num(r.days, 1) + ' ' + t('calc.daysU')], [t('calc.cost'), money(r.cost)]];
    return out;
  }
  function calcRowsHTML(kind) {
    return calcRows(kind).map(function (row) {
      return '<div class="tr"><span>' + esc(row[0]) + '</span><span><b>' + row[1] + '</b></span></div>';
    }).join('');
  }
  function viewCalc() {
    setTabs('settings');
    var target = calcTarget();
    setTop({ title: t('calc.title'), sub: target ? target.number : '', back: true });
    var kinds = [['surface', t('calc.surface')], ['paint', t('calc.paint')], ['tiles', t('calc.tiles')], ['concrete', t('calc.concrete')], ['labour', t('calc.labour')]];
    view.innerHTML =
      '<div class="chips">' + kinds.map(function (k) {
        return '<button data-act="calcKind" data-k="' + k[0] + '" class="' + (calcKind === k[0] ? 'on' : '') + '">' + esc(k[1]) + '</button>';
      }).join('') + '</div>' +
      '<div class="card">' + calcFields(calcKind) + '</div>' +
      '<div class="totals" id="calcOut">' + calcRowsHTML(calcKind) + '</div>' +
      '<button class="btn full" style="margin-top:12px" data-act="calcToQuote">' + ic('plus', 17) + ' ' + esc(target ? t('calc.toQuote') + ' ' + target.number : t('calc.noQuote')) + '</button>' +
      '<div class="tiny muted" style="text-align:center;padding:10px 0 26px">' + esc(t('calc.note')) + '</div>';
    view.querySelectorAll('[data-calc]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var k = inp.getAttribute('data-calc'), kind = inp.getAttribute('data-kind');
        calcState[kind][k] = inp.value === '' ? '' : Number(inp.value);
        var box = $('calcOut');
        if (box) box.innerHTML = calcRowsHTML(kind);
      });
    });
  }
  ACT.calcKind = function (b) { calcKind = b.getAttribute('data-k'); viewCalc(); };
  ACT.calcToQuote = function () {
    var target = calcTarget();
    if (!target) return toast(t('calc.noQuote'));
    var L = target.lang || 'fr';
    var r = calcResult(calcKind);
    var line = emptyLine();
    var desc = '';
    if (calcKind === 'surface') { line.qty = r.gross; line.unit = 'm2'; desc = t('calc.surface') + ' ' + num(calcState.surface.l) + '×' + num(calcState.surface.w) + ' m'; }
    else if (calcKind === 'paint') { line.qty = r.litres; line.unit = 'l'; desc = t('calc.paint') + ' ' + num(r.pots) + ' × ' + r.potLitres + ' L'; }
    else if (calcKind === 'tiles') { line.qty = r.boxes; line.unit = 'u'; desc = t('calc.tiles') + ' ' + calcState.tiles.cl + '×' + calcState.tiles.cw + ' cm — ' + num(r.tilesGross) + ' ' + t('calc.tilesU'); }
    else if (calcKind === 'concrete') { line.qty = r.volume; line.unit = 'm3'; desc = t('calc.concrete') + ' ' + num(r.volume, 2) + ' m³'; }
    else { line.qty = r.days; line.unit = 'day'; line.labUnit = Number(calcState.labour.rate) || 0; desc = t('calc.labour') + ' ' + num(calcState.labour.area) + ' m²'; }
    line.desc = desc;
    var sec = target.sections[0];
    var idx = sec.items.map(function (x) { return !x.desc && !x.matUnit && !x.labUnit; }).indexOf(true);
    if (idx >= 0) sec.items[idx] = line; else sec.items.push(line);
    logVersion(target, 'lines'); save();
    toast(t('calc.added'));
    go('#/quote/' + target.id);
  };

  /* ================= MODÈLES & HISTORIQUE ================= */
  function applyProfTemplate(q, ptId) {
    var pt = D.profTemplates.filter(function (x) { return x.id === ptId; })[0];
    if (!pt) return;
    q.profTemplate = pt.id;
    q.termsByLang = { fr: pt.terms.fr, ar: pt.terms.ar, en: pt.terms.en };
    q.notesByLang = { fr: pt.notes.fr, ar: pt.notes.ar, en: pt.notes.en };
    q.notes = q.notesByLang[q.lang || 'fr'] || q.notes;
    logVersion(q, 'template', { template: pt.name[lang()] || pt.name.fr });
    save(); viewQuote(q.id); toast(t('tpl.applied'));
  }
  ACT.applyTemplate = function (sel) {
    var q = currentQuote(); if (!q) return;
    var v = sel.value || '';
    if (!v) { q.profTemplate = ''; q.termsByLang = null; q.notesByLang = null; save(); logVersion(q, 'template', {}); return viewQuote(q.id); }
    applyProfTemplate(q, v);
  };

  function quoteSnap(q) {
    return JSON.parse(JSON.stringify({
      status: q.status, lang: q.lang, template: q.template, profTemplate: q.profTemplate || '',
      customerId: q.customerId, date: q.date, validUntil: q.validUntil,
      marginPct: q.marginPct, overheadPct: q.overheadPct, vatPct: q.vatPct,
      discountType: q.discountType, discountValue: q.discountValue,
      transport: q.transport, otherExpenses: q.otherExpenses, depositPct: q.depositPct,
      notes: q.notes, termsByLang: q.termsByLang || null, notesByLang: q.notesByLang || null,
      sections: q.sections, totals: (function () { var x = quoteTotal(q); return { cost: x.totalCost, sell: x.sellSubtotal, ttc: x.totalInclTax, profit: x.profit }; })()
    }));
  }
  function quoteFingerprint(q) {
    var s = quoteSnap(q);
    s.history = null;
    return JSON.stringify(s);
  }
  function diffSnap(a, b) {
    if (!a) return { first: true, ttc: b.totals.ttc };
    var fields = [];
    ['status', 'lang', 'template', 'profTemplate', 'date', 'validUntil', 'marginPct', 'overheadPct', 'vatPct', 'discountValue', 'discountType', 'transport', 'otherExpenses', 'depositPct', 'customerId'].forEach(function (k) {
      if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) fields.push(k);
    });
    var la = 0, lb = 0;
    (a.sections || []).forEach(function (s) { la += s.items.length; });
    (b.sections || []).forEach(function (s) { lb += s.items.length; });
    return {
      fields: fields,
      linesAdded: Math.max(0, lb - la),
      linesRemoved: Math.max(0, la - lb),
      ttcFrom: a.totals.ttc, ttcTo: b.totals.ttc
    };
  }
  function logVersion(q, action, extra) {
    q.history = q.history || [];
    var fp = quoteFingerprint(q);
    var last = q.history[q.history.length - 1];
    if (last && last.fp === fp) return;
    var snap = quoteSnap(q);
    var prev = last ? last.snap : null;
    var d = diffSnap(prev, snap);
    if (extra && extra.template) d.template = extra.template;
    if (extra && extra.restored) d.restored = true;
    var entry = { at: Date.now(), action: action, by: (S.account && (S.account.name || S.account.email)) || '', fp: fp, snap: snap, d: d };
    if (last && action === 'edit' && (Date.now() - last.at) < 60000) {
      entry.d = diffSnap(prev, snap);
      entry.at = last.at;
      q.history[q.history.length - 1] = entry;
    } else {
      q.history.push(entry);
    }
    if (q.history.length > 40) q.history = q.history.slice(-40);
  }
  function moneyTxt(n) { return C.money(n, lang(), (S.company && S.company.currency) || 'MAD'); }
  function histLine(e) {
    var d = e.d || {};
    var bits = [];
    if (d.first) bits.push(t('hist.created'));
    if (d.linesAdded) bits.push('+' + d.linesAdded + ' ' + t('hist.lines'));
    if (d.linesRemoved) bits.push('−' + d.linesRemoved + ' ' + t('hist.lines'));
    if (d.fields && d.fields.length) bits.push(d.fields.map(function (k) { return t('hist.f.' + k) || k; }).join(', '));
    if (d.template) bits.push(t('hist.template') + ' ' + d.template);
    if (d.restored) bits.push(t('hist.restored'));
    if (d.ttcFrom != null && Math.abs(d.ttcFrom - d.ttcTo) > 0.009) bits.push(t('totals.ttc') + ' ' + moneyTxt(d.ttcFrom) + ' → ' + moneyTxt(d.ttcTo));
    return bits.join(' · ') || t('hist.edit');
  }
  ACT.quoteHistory = function (b) {
    var q = quote(b.getAttribute('data-id')); if (!q) return;
    var list = (q.history || []).slice().reverse();
    sheet('<div class="row between" style="margin-bottom:12px"><h3 style="margin:0">' + esc(t('hist.title')) + '</h3>' +
      '<button class="iconbtn ghost" data-act="closeSheet">' + ic('x', 20) + '</button></div>' +
      (list.length ? list.map(function (e, i) {
        var idx = (q.history.length - 1 - i);
        var dt = new Date(e.at);
        return '<div class="item"><div class="av">' + (idx + 1) + '</div>' +
          '<div class="grow"><div class="t">' + esc(dt.toLocaleDateString() + ' ' + dt.toLocaleTimeString().slice(0, 5)) + '</div>' +
          '<div class="s" dir="auto">' + esc(histLine(e)) + '</div></div>' +
          '<button class="btn sm ghost" data-act="restoreVersion" data-id="' + q.id + '" data-i="' + idx + '">' + esc(t('hist.restore')) + '</button></div>';
      }).join('') : '<div class="empty">' + esc(t('hist.empty')) + '</div>') +
      '<div class="tiny muted" style="margin-top:8px">' + esc(t('hist.note')) + '</div>');
  };
  ACT.restoreVersion = function (b) {
    var q = quote(b.getAttribute('data-id')); if (!q) return;
    var i = Number(b.getAttribute('data-i'));
    var e = (q.history || [])[i]; if (!e) return;
    if (!confirm(t('hist.restoreQ'))) return;
    var s = e.snap;
    ['status', 'lang', 'template', 'profTemplate', 'customerId', 'date', 'validUntil', 'marginPct', 'overheadPct', 'vatPct', 'discountType', 'discountValue', 'transport', 'otherExpenses', 'depositPct', 'notes'].forEach(function (k) { q[k] = s[k]; });
    q.termsByLang = s.termsByLang || null;
    q.notesByLang = s.notesByLang || null;
    q.sections = JSON.parse(JSON.stringify(s.sections));
    save(); logVersion(q, 'restore', { restored: true });
    closeSheet(); viewQuote(q.id); toast(t('hist.restored'));
  };

  /* ================= DOCUMENT / PDF ================= */
  var THEMES = {
    modern: { ink: '#111a2b', soft: '#5b6678', line: '#e2e7ee', accent: '#2fb37a', head: '#111a2b', headInk: '#ffffff', serif: false },
    premium: { ink: '#24303f', soft: '#5b6678', line: '#e5e1d8', accent: '#b8862f', head: '#24303f', headInk: '#ffffff', serif: false },
    classic: { ink: '#1c1c1c', soft: '#5c5c5c', line: '#d8d8d8', accent: '#8a6d3b', head: '#ffffff', headInk: '#1c1c1c', serif: true },
    luxury: { ink: '#12352b', soft: '#4f6b60', line: '#dfe6e1', accent: '#b8862f', head: '#12352b', headInk: '#ffffff', serif: true },
    corporate: { ink: '#1c3f7a', soft: '#546a8c', line: '#dde4ef', accent: '#1c3f7a', head: '#1c3f7a', headInk: '#ffffff', serif: false }
  };

  function buildDoc(q) {
    var L = q.lang || 'fr';
    var T = THEMES[q.template] || THEMES.modern;
    var x = quoteTotal(q);
    var co = S.company || {};
    var cu = customer(q.customerId) || {};
    var cur = co.currency || 'MAD';
    var RTL = L === 'ar';
    function m(n) { return '<bdi dir="ltr">' + C.money(n, L, cur) + '</bdi>'; }
    function T_(k) { return (I[L] || I.fr)[k] || k; }
    var terms = (q.termsByLang && q.termsByLang[L]) || q.terms || (co.terms && co.terms[L]) || '';
    var rows = '', n = 0;
    q.sections.forEach(function (sec) {
      var items = sec.items.filter(function (it) { return String(it.desc || '').trim() !== ''; });
      if (!items.length) return;
      rows += '<tr class="sec"><td colspan="6">' + esc(sec.title) + '</td></tr>';
      items.forEach(function (it) {
        n++;
        var lt = C.lineTotals(it, q.marginPct);
        rows += '<tr><td class="ix">' + n + '</td><td class="des">' + esc((it.descByLang && it.descByLang[L]) || it.desc) + '</td>' +
          '<td class="c">' + num(lt.qty) + '</td>' +
          '<td class="c">' + esc(T_('unit.' + it.unit)) + '</td>' +
          '<td class="r">' + m(lt.sellUnit) + '</td>' +
          '<td class="r b">' + m(lt.total) + '</td></tr>';
      });
    });
    var pay = '';
    if (Number(q.depositPct)) {
      pay = '<tr><td>' + esc(T_('pdf.deposit')) + ' (' + num(q.depositPct) + '%)</td><td class="r">' + m(x.deposit) + '</td></tr>' +
        '<tr><td>' + esc(T_('pdf.balance')) + '</td><td class="r">' + m(x.balance) + '</td></tr>';
    }
    return '<div class="docpaper ' + (T.serif ? 'serif' : '') + '" dir="' + (RTL ? 'rtl' : 'ltr') + '" style="--dk:' + T.ink + ';--soft:' + T.soft + ';--ln:' + T.line + ';--acc:' + T.accent + ';--hd:' + T.head + ';--hdi:' + T.headInk + '">' +
      '<div class="dtop"><div class="dbrand">' +
        (co.logo ? '<img src="' + co.logo + '" alt="">' : '') +
        '<div><div class="dco">' + esc(co.name || '') + '</div>' +
          '<div class="dmeta" dir="auto">' + [co.legal, co.address, co.city].filter(Boolean).map(esc).join('<br>') + '</div>' +
          '<div class="dmeta">' + [co.phone ? 'Tél. ' + co.phone : '', co.email || ''].filter(Boolean).map(esc).join(' · ') + '</div>' +
        '</div></div>' +
        '<div class="dtitle"><div class="dt">' + esc(q.kind === 'invoice' ? T_('pdf.invTitle') : T_('pdf.docTitle')) + '</div>' +
          '<div class="dn">N° ' + esc(q.number) + '</div>' +
          '<div class="dmeta">' + esc(T_('pdf.date')) + ' : ' + dLabel(q.date) + '</div>' +
          '<div class="dmeta">' + esc(q.kind === 'invoice' ? T_('pdf.dueDate') : T_('pdf.validity')) + ' : ' + dLabel(q.kind === 'invoice' ? q.dueDate : q.validUntil) + '</div></div></div>' +
      '<div class="dparties">' +
        '<div class="dbox"><div class="dlbl">' + esc(T_('pdf.client')) + '</div>' +
          '<div class="dnm">' + esc(cu.company || cu.name || '—') + '</div>' +
          '<div class="dmeta" dir="auto">' + [cu.company ? cu.name : '', cu.billing, cu.city, cu.phone, cu.email, cu.ice ? 'ICE : ' + cu.ice : ''].filter(Boolean).map(esc).join('<br>') + '</div>' +
          (cu.projectAddr ? '<div class="dmeta" dir="auto"><b>' + esc(T_('clients.projectAddr')) + ' :</b> ' + esc(cu.projectAddr) + '</div>' : '') +
        '</div>' +
        '<div class="dbox"><div class="dlbl">' + esc(T_('pdf.project')) + '</div>' +
          '<div class="dnm">' + esc(q.projectTitle || '—') + '</div>' +
          '<div class="dmeta">' + [q.projectRef ? esc(T_('quotes.projectRef')) + ' : ' + esc(q.projectRef) : '', q.customerRef ? esc(T_('quotes.customerRef')) + ' : ' + esc(q.customerRef) : ''].filter(Boolean).join('<br>') + '</div>' +
        '</div></div>' +
      '<table class="dtab"><thead><tr><th class="ix"></th><th class="des">' + esc(T_('pdf.designation')) + '</th><th class="c">' + esc(T_('pdf.qty')) + '</th>' +
        '<th class="c">' + esc(T_('pdf.unit')) + '</th><th class="r">' + esc(T_('pdf.unitPrice')) + '</th><th class="r">' + esc(T_('pdf.total')) + '</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table>' +
      '<div class="dsum"><table>' +
        (x.transport ? '<tr><td>' + esc(T_('totals.transport')) + '</td><td class="r">' + m(x.transport) + '</td></tr>' : '') +
        (x.other ? '<tr><td>' + esc(T_('totals.other')) + '</td><td class="r">' + m(x.other) + '</td></tr>' : '') +
        '<tr><td>' + esc(T_('totals.sell')) + '</td><td class="r">' + m(x.sellSubtotal) + '</td></tr>' +
        (x.discount ? '<tr><td>' + esc(T_('totals.discount')) + '</td><td class="r">− ' + m(x.discount) + '</td></tr>' : '') +
        '<tr><td>' + esc(T_('totals.taxable')) + '</td><td class="r">' + m(x.taxable) + '</td></tr>' +
        '<tr><td>' + esc(T_('totals.vat')) + ' ' + num(q.vatPct) + '%</td><td class="r">' + m(x.vat) + '</td></tr>' +
        '<tr class="dttc"><td>' + esc(T_('totals.ttc')) + '</td><td class="r">' + m(x.totalInclTax) + '</td></tr>' +
        pay + '</table></div>' +
      ((function () {
        if (q.kind !== 'invoice' || !(q.payments || []).length) return '';
        var paid = (q.payments || []).reduce(function (a, p) { return a + (Number(p.amount) || 0); }, 0);
        var due = Math.round((x.totalInclTax - paid) * 100) / 100;
        return '<div class="dterms"><div class="dlbl">' + esc(T_('pdf.payments')) + '</div>' +
          '<div class="dmeta">' + esc(T_('pdf.paid')) + ' : ' + m(paid) + ' · ' + esc(T_('pdf.remaining')) + ' : ' + m(due) + '</div></div>';
      })()) +
      '<div class="dwords"><b>' + esc(T_('pdf.words')) + ' :</b> ' + esc(C.amountInWords(x.totalInclTax, L, cur)) + '</div>' +
      (terms ? '<div class="dterms"><div class="dlbl">' + esc(T_('pdf.terms')) + '</div><div class="dmeta">' + esc(terms).replace(/\n/g, '<br>') + '</div></div>' : '') +
      ((function () {
        var nt = (q.notesByLang && q.notesByLang[L]) || q.notes || '';
        return nt ? '<div class="dterms"><div class="dlbl">' + esc(T_('pdf.notes')) + '</div><div class="dmeta">' + esc(nt).replace(/\n/g, '<br>') + '</div></div>' : '';
      })()) +
      '<div class="dsign"><div class="dsignbox"><div class="dlbl">' + esc(T_('pdf.sign')) + '</div><div class="dline"></div></div>' +
        '<div class="dsignbox">' + (co.stamp ? '<img class="dstamp" src="' + co.stamp + '" alt="">' : '<div class="dlbl">' + esc(T_('pdf.stamp')) + '</div>') +
        (co.signature ? '<img class="dsig" src="' + co.signature + '" alt="">' : '') + '</div></div>' +
      '<div class="dfoot">' + [co.legal || co.name, co.ice ? 'ICE ' + co.ice : '', co.if ? 'IF ' + co.if : '', co.rc ? 'RC ' + co.rc : '', co.bank || ''].filter(Boolean).map(esc).join(' · ') + '</div>' +
      '</div>';
  }

  ACT.pdf = function (b) {
    var q = quote(b.getAttribute('data-id')) || invoice(b.getAttribute('data-id')); if (!q) return;
    var host = $('docview');
    if (!host) {
      host = document.createElement('div');
      host.id = 'docview'; host.className = 'docview';
      document.body.appendChild(host);
    }
    host.innerHTML = '<div class="docbar"><button class="btn sm" data-act="doPrint">' + ic('print', 17) + ' ' + esc(t('pdf.print')) + '</button>' +
      '<button class="btn sm ghost" data-act="pdfDownload" data-id="' + q.id + '">' + esc(t('pdf.download')) + '</button>' +
      '<button class="btn sm ghost" data-act="shareDoc" data-id="' + q.id + '">' + ic('share', 17) + '</button>' +
      '<button class="btn sm ghost" data-act="closeDoc">' + ic('x', 17) + '</button></div>' +
      '<div class="doccwrap">' + buildDoc(q) + '</div>';
    host.classList.add('on');
    document.body.style.overflow = 'hidden';
  };
  ACT.closeDoc = function () { var h = $('docview'); if (h) h.classList.remove('on'); document.body.style.overflow = ''; };
  ACT.doPrint = function () { window.print(); };
  var PDF_LABELS = {
    fr: { quote: 'DEVIS', date: 'Date', valid: "Valable jusqu'au", client: 'Client', designation: 'Désignation', qty: 'Qté', unit: 'Unité', unitPrice: 'P.U. HT', total: 'Total HT', subtotal: 'Sous-total HT', taxable: 'Total HT', discount: 'Remise', vat: 'TVA', totalTTC: 'TOTAL TTC', deposit: 'Acompte', balance: 'Solde', conditions: 'Conditions', bank: 'Banque', project: 'Projet', transport: 'Transport', other: 'Frais divers' },
    en: { quote: 'QUOTE', date: 'Date', valid: 'Valid until', client: 'Client', designation: 'Description', qty: 'Qty', unit: 'Unit', unitPrice: 'Unit price', total: 'Total', subtotal: 'Subtotal', taxable: 'Total excl. tax', discount: 'Discount', vat: 'VAT', totalTTC: 'TOTAL', deposit: 'Deposit', balance: 'Balance', conditions: 'Terms', bank: 'Bank', project: 'Project', transport: 'Transport', other: 'Other expenses' },
    ar: { quote: 'عرض سعر', date: 'التاريخ', valid: 'صالح حتى', client: 'العميل', designation: 'البيان', qty: 'الكمية', unit: 'الوحدة', unitPrice: 'الثمن ف.ض', total: 'المجموع ف.ض', subtotal: 'المجموع الفرعي ف.ض', taxable: 'المجموع ف.ض', discount: 'تخفيض', vat: 'الضريبة', totalTTC: 'المجموع مع الضريبة', deposit: 'تسبيق', balance: 'الباقي', conditions: 'الشروط', bank: 'البنك', project: 'المشروع', transport: 'النقل', other: 'مصاريف متنوعة' }
  };
  function frDate(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso || ''); }
  /* jamais de « Date : » vide : date du devis, sinon date de création, sinon aujourd'hui */
  function pdfDate(q) {
    var c = String((q && (q.date || q.createdAt || q.created)) || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(c)) return frDate(c);
    var d = new Date();
    return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
  }
  function addDays(iso, days) {
    var p = String(iso || '').split('-'); if (p.length !== 3) return '';
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + (Number(days) || 30));
    return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
  }
  function creditTerms(q, lg) {
    var n = q.creditOfNumber || '';
    /* en arabe le numéro latin au milieu de la phrase casse l'ordre bidi : il figure déjà dans la ligne de référence */
    if (lg === 'ar') return 'إشعار دائن صادر عن إلغاء كلي أو جزئي للفاتورة المذكورة أعلاه. المبلغ يُخصم من الأداء الموالي أو يُرجع للعميل.';
    if (lg === 'en') return 'Credit note issued for the full or partial cancellation of invoice ' + n + '. The amount is deducted from the next payment or refunded to the client.';
    return 'Avoir émis en annulation totale ou partielle de la facture ' + n + '. Montant à déduire du prochain règlement ou à rembourser au client.';
  }
  ACT.pdfDownload = function (b) {
    var q = quote(b.getAttribute('data-id')) || invoice(b.getAttribute('data-id')); if (!q) return;
    if (!window.DP_PDF) { toast(t('pdf.errModule') || 'PDF'); return; }
    if (window.DP_PDF.hasArabic && !DP_PDF.hasArabic() && !b.__pdfTried) {
      b.__pdfTried = 1;
      DP_PDF.loadArabic('js/NotoSansArabic-Regular.ttf', 'js/NotoSansArabic-SemiBold.ttf').then(function () { ACT.pdfDownload(b); }, function () { ACT.pdfDownload(b); });
      return;
    }
    var lg0 = q.lang || lang();
    var lg = lg0 === 'en' ? 'en' : (lg0 === 'ar' ? 'ar' : 'fr');
    var co = S.company || {}, cu = customer(q.customerId) || {}, x = C.quoteTotals(q);
    var sections = (q.sections || []).map(function (s) {
      return {
        title: s.title || '',
        items: (s.items || []).map(function (it) {
          var lt = C.lineTotals(it, q.marginPct);
          return { desc: it.desc || '', qty: lt.qty, unit: t('unit.' + (it.unit || 'u')), unitPrice: lt.sellUnit, total: lt.total };
        })
      };
    });
    var data = {
      company: { name: co.name || '', legal: co.rc || '', ice: co.ice || '', if: co.if || '', patente: co.patente || '', cnss: co.cnss || '', address: co.address || '', city: co.city || '', phone: co.phone || '', email: co.email || '', bank: co.bank || '' },
      client: cu,
      number: q.number || '', date: pdfDate(q), validUntil: q.kind === 'credit' ? '' : (q.validUntil ? frDate(q.validUntil) : addDays(q.date || iso(), co.validityDays || 30)),
      status: ((window.DPI18N && DPI18N[lg] && DPI18N[lg]['status.' + (q.status || 'draft')]) || t('status.' + (q.status || 'draft'))),
      project: q.title || '',
      sections: sections, totals: x,
      terms: q.kind === 'credit' ? creditTerms(q, lg) : ((co.terms && (co.terms[lg] || co.terms.fr)) || ''),
      labels: q.kind === 'credit' ? Object.assign({}, PDF_LABELS[lg], { quote: lg === 'en' ? 'CREDIT NOTE' : (lg === 'ar' ? 'إشعار دائن' : 'AVOIR') }) : PDF_LABELS[lg],
      ref: (q.kind === 'credit' && q.creditOfNumber) ? ((lg === 'en' ? 'Credit note for ' : (lg === 'ar' ? 'إشعار دائن على ' : 'Avoir sur ')) + q.creditOfNumber) : '',
      negate: q.kind === 'credit',
      currency: 'DH', lang: lg
    };
    try {
      var bytes = DP_PDF.quotePdf(data);
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var a2 = document.createElement('a');
      a2.href = URL.createObjectURL(blob);
      a2.download = (q.number || 'devis') + '.pdf';
      document.body.appendChild(a2); a2.click(); a2.remove();
      toast(t('pdf.download'));
    } catch (e) { toast(t('pdf.err') || 'PDF'); }
  };
  function quoteText(q) {
    var x = quoteTotal(q), cu = customer(q.customerId) || {}, co = S.company || {};
    var L = q.lang || 'fr', T_ = function (k) { return (I[L] || I.fr)[k] || k; };
    var lines = [];
    lines.push(T_('pdf.docTitle') + ' N° ' + q.number);
    lines.push((co.name || '') + (co.phone ? ' · ' + co.phone : ''));
    if (cu.name) lines.push(T_('pdf.client') + ' : ' + (cu.company || cu.name));
    if (q.projectTitle) lines.push(T_('pdf.project') + ' : ' + q.projectTitle);
    lines.push('');
    q.sections.forEach(function (s) {
      s.items.forEach(function (it) {
        if (!it.desc) return;
        var lt = C.lineTotals(it, q.marginPct);
        lines.push('• ' + it.desc + ' — ' + num(lt.qty) + ' ' + T_('unit.' + it.unit) + ' × ' + C.money(lt.sellUnit, L, co.currency) + ' = ' + C.money(lt.total, L, co.currency));
      });
    });
    lines.push('');
    lines.push(T_('totals.ttc') + ' : ' + C.money(x.totalInclTax, L, co.currency));
    if (Number(q.depositPct)) lines.push(T_('totals.deposit') + ' : ' + C.money(x.deposit, L, co.currency));
    lines.push(C.amountInWords(x.totalInclTax, L, co.currency));
    return lines.join('\n');
  }
  ACT.share = function (b) { shareQuote(quote(b.getAttribute('data-id'))); };
  ACT.shareDoc = function (b) { shareQuote(quote(b.getAttribute('data-id'))); };
  function shareQuote(q) {
    if (!q) return;
    var txt = quoteText(q), cu = customer(q.customerId) || {};
    if (navigator.share) {
      navigator.share({ title: q.number, text: txt }).catch(function () {});
      return;
    }
    var phone = String(cu.phone || '').replace(/\D/g, '').replace(/^0/, '212');
    if (confirm(t('pdf.share') + ' WhatsApp ?')) window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(txt), '_blank');
    else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast(t('toast.copied')); });
  }

  /* ================= RÉGLAGES ================= */
  function viewSettings() {
    setTabs('settings');
    setTop({ title: t('settings.title'), sub: S.account ? S.account.email : '' });
    var co = S.company || {};
    view.innerHTML =
      '<div class="card tight"><b class="small">' + esc(t('settings.lang')) + '</b>' +
        '<div class="langpick" style="margin:10px 0 0">' + ['fr', 'ar', 'en'].map(function (l) {
          return '<button data-act="setLang" data-lang="' + l + '" class="' + (lang() === l ? 'on' : '') + '">' + (l === 'fr' ? 'Français' : l === 'ar' ? 'العربية' : 'English') + '</button>';
        }).join('') + '</div></div>' +
      '<div class="card tight"><b class="small">' + esc(t('settings.defaults')) + '</b>' +
        '<div class="grid2" style="margin-top:9px">' +
          '<label class="field" style="margin:0"><span>' + esc(t('settings.tax')) + '</span><input class="inp" inputmode="decimal" data-st="vat" value="' + esc(co.vat) + '"></label>' +
          '<label class="field" style="margin:0"><span>' + esc(t('company.depositDefault')) + '</span><input class="inp" inputmode="decimal" data-st="depositPct" value="' + esc(co.depositPct) + '"></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label class="field" style="margin:0"><span>' + esc(t('company.validityDays')) + '</span><input class="inp" inputmode="numeric" data-st="validityDays" value="' + esc(co.validityDays) + '"></label>' +
          '<label class="field" style="margin:0"><span>' + esc(t('settings.currency')) + '</span><select class="inp" data-st="currency">' +
            D.currencies.map(function (x) { return '<option value="' + x + '"' + (co.currency === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>' +
        '</div></div>' +
      '<div class="card tight"><div class="row between"><b class="small">' + esc(t('trade.mine')) + '</b>' +
        '<button class="small" style="color:var(--blue);font-weight:600" data-go="#/trade">' + esc(t('trade.change')) + '</button></div>' +
        '<div class="small muted" style="margin-top:6px">' + esc(hasTrades() ? myTrades().map(tradeName).join(' · ') : t('trade.none')) + '</div></div>' +
      '<div class="card tight"><div class="row between"><b class="small">' + esc(t('calc.title')) + '</b>' +
        '<button class="small" style="color:var(--blue);font-weight:600" data-go="#/calc">' + esc(t('calc.open')) + '</button></div>' +
        '<div class="small muted" style="margin-top:6px">' + esc(t('calc.sub')) + '</div></div>' +
      '<div class="card tight"><div class="row between"><b class="small">' + esc(t('lib.title')) + '</b>' +
        '<button class="small" style="color:var(--blue);font-weight:600" data-go="#/prices">' + esc(t('common.edit')) + '</button></div>' +
        '<div class="small muted" style="margin-top:6px">' + esc((S.prices || []).length + ' ' + t('lib.items') + ' · ' + tradesAll().length + ' ' + t('lib.trades')) + '</div></div>' +
      '<div class="card tight"><div class="row between"><b class="small">' + esc(t('company.title')) + '</b>' +
        '<button class="small" style="color:var(--blue);font-weight:600" data-go="#/company">' + esc(t('common.edit')) + '</button></div>' +
        '<div class="small muted" style="margin-top:6px">' + esc([co.name, co.city, co.phone].filter(Boolean).join(' · ')) + '</div></div>' +
      '<div class="card tight"><b class="small">' + esc(t('settings.data')) + '</b>' +
        '<div class="note info" style="margin:9px 0"><b>' + esc(t('settings.storage')) + '</b><br>' + esc(t('settings.storageNote')) + '</div>' +
        '<div class="grid2" style="margin-top:4px">' +
          '<button class="btn ghost" data-act="backup">' + esc(t('settings.backup')) + '</button>' +
          '<button class="btn ghost" data-act="restoreBtn">' + esc(t('settings.restore')) + '</button>' +
          '<button class="btn ghost" data-act="reloadSamples">' + esc(t('settings.sample')) + '</button>' +
          '<button class="btn danger" data-act="wipe">' + esc(t('settings.wipe')) + '</button>' +
        '</div>' +
        '<input type="file" id="restoreFile" accept="application/json,.json" hidden></div>' +
      '<div class="card tight"><div class="row between"><b class="small">' + esc(t('sync.title')) + '</b>' +
        (window.DPSync && window.DPSync.signedIn()
          ? '<button class="btn sm ghost" data-act="cloudSignOut">' + esc(t('sync.signOut')) + '</button>'
          : '<button class="small" style="color:var(--blue);font-weight:600" data-act="openCloud">' + esc(t('sync.account')) + '</button>') + '</div>' +
        '<div class="small muted" style="margin-top:6px">' + esc(syncLine()) + '</div>' +
        '<div class="tiny" style="margin-top:4px;color:#66738a">' + esc(t('sync.note')) + '</div>' +
        (window.DPSync && window.DPSync.signedIn()
          ? '<button class="btn ghost" style="margin-top:9px" data-act="syncNow">' + esc(t('sync.now')) + '</button>' : '') +
      '</div>' +
      '<div class="card tight"><div class="row between"><b class="small">' + esc(t('settings.account')) + '</b>' +
        '<button class="btn sm ghost" data-act="logout">' + ic('logout', 17) + ' ' + esc(t('auth.logout')) + '</button></div>' +
        '<div class="small muted" style="margin-top:6px">' + esc((S.account && S.account.name) || '') + ' · ' + esc((S.account && S.account.email) || '') + '</div>' +
        (S.account && S.account.demo ? '<div class="tiny" style="color:var(--amber);margin-top:4px">' + esc(t('settings.demoHint')) + '</div>' : '') + '</div>' +
      '<div class="tiny muted" style="text-align:center;padding:10px 0 24px">DEVIS PRO · phase 2 · ' + esc(S.quotes.length + ' ' + t('nav.quotes').toLowerCase() + ' · ' + S.customers.length + ' ' + t('nav.clients').toLowerCase()) + '</div>';
    view.querySelectorAll('[data-st]').forEach(function (inp) {
      var h = function () {
        var k = inp.getAttribute('data-st');
        S.company = S.company || {};
        S.company[k] = (inp.tagName === 'SELECT') ? inp.value : (inp.value === '' ? '' : Number(inp.value));
        save();
      };
      inp.addEventListener('input', h); inp.addEventListener('change', h);
    });
  }
  ACT.backup = function () {
    var blob = new Blob([JSON.stringify(syncState(), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'devis-pro-sauvegarde-' + iso() + '.json';
    a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  };
  ACT.restoreBtn = function () {
    var f = $('restoreFile');
    f.onchange = function () {
      var file = f.files && f.files[0]; if (!file) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var data = JSON.parse(fr.result);
          if (!data || data.v !== 1 || !Array.isArray(data.customers) || !Array.isArray(data.quotes)) throw new Error('bad');
          var base = blank();
          if (!confirm(t('settings.restoreQ') + ' — ' + data.customers.length + ' / ' + data.quotes.length)) return;
          S = {
            v: 1,
            account: data.account || null,
            company: data.company || null,
            customers: data.customers,
            quotes: data.quotes,
            invoices: Array.isArray(data.invoices) ? data.invoices : [],
            cats: Array.isArray(data.cats) ? data.cats : [],
            gone: (data.gone && typeof data.gone === 'object' && !Array.isArray(data.gone)) ? data.gone : {},
            settings: Object.assign({}, base.settings, (data.settings && typeof data.settings === 'object') ? data.settings : {})
          };
          save(); applyLang(); toast(t('toast.restored')); go('#/home');
        } catch (e) { toast(t('toast.badBackup')); }
      };
      fr.readAsText(file); f.value = '';
    };
    f.click();
  };
  ACT.clearDemo = function () {
    ['customers', 'quotes', 'invoices'].forEach(function (k) {
      S[k] = (S[k] || []).filter(function (x) { return !x.demo; });
    });
    if (S.account && S.account.demo) S.account.demo = false;
    save(); toast(t('demo.cleared')); route();
  };
  ACT.reloadSamples = function () {
    if (!confirm(t('settings.sample') + ' ?')) return;
    seedSamples(true); toast(t('toast.sample')); go('#/home');
  };
  ACT.wipe = function () {
    if (!confirm(t('settings.wipeQ'))) return;
    localStorage.removeItem(KEY); S = blank(); save(); toast(t('toast.wiped')); go('#/auth');
  };
  ACT.logout = function () { S.locked = true; save(); authTab = 'login'; authMode = (S.account && S.account.hash) ? 'local' : 'cloud'; go('#/auth'); };

  /* ---------- phase 2 : compte et synchronisation ---------- */
  function syncLine() {
    if (!window.DPSync) return '';
    var st = window.DPSync.status();
    if (!window.DPSync.signedIn()) return st.expired ? t('sync.expired') : (S.account ? t('sync.offAccount') : t('sync.off'));
    var map = { off: t('sync.off'), idle: t('sync.idle'), syncing: t('sync.syncing'), ok: t('sync.ok'), error: t('sync.error'), offline: t('sync.offline') };
    var s = (window.DPSync.email() || '') + ' · ' + (map[st.status] || '');
    if (st.at && st.status === 'ok') s += ' · ' + t('sync.last') + ' ' + new Date(st.at).toLocaleTimeString();
    if (st.status === 'error' && st.error) s += ' (' + st.error + ')';
    return s;
  }
  ACT.openCloud = function () { authMode = 'cloud'; authTab = 'register'; S.locked = true; go('#/auth'); };
  ACT.syncNow = function () {
    if (!window.DPSync || !window.DPSync.signedIn()) return toast(t('sync.off'));
    toast(t('sync.syncing'));
    window.DPSync.sync(S).then(function (r) {
      if (r) { route(); toast(t('sync.ok')); } else { route(); toast(t('sync.error')); }
    });
  };
  ACT.cloudSignOut = function () {
    if (!window.DPSync) return;
    window.DPSync.signOut();
    if (S.account) S.account.cloud = false;
    save(); route(); toast(t('sync.off'));
  };

  /* ================= MOT DE PASSE OUBLIÉ ================= */
  var recoveryMode = false;
  function viewForgot() {
    setTabs(null); tabbar.hidden = true;
    setTop({ title: '' });
    view.innerHTML =
      '<div class="authwrap">' +
        '<h1>' + esc(t('auth.forgotTitle')) + '</h1>' +
        '<div class="lead">' + esc(t('auth.forgotLead')) + '</div>' +
        '<label class="field"><span>' + esc(t('auth.email')) + '</span><input class="inp" id="fEmail" type="email" inputmode="email" autocomplete="email" value="' + esc((S.account && S.account.email) || '') + '"></label>' +
        '<button class="btn full" data-act="sendReset">' + esc(t('auth.forgotSend')) + '</button>' +
        '<div style="text-align:center;margin-top:14px"><button class="small" style="color:var(--blue);font-weight:600" data-go="#/auth">' + esc(t('auth.backToLogin')) + '</button></div>' +
      '</div>';
  }
  ACT.sendReset = function () {
    var email = ($('fEmail').value || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast(t('auth.errEmail'));
    if (!window.DPSync) return toast(t('sync.errNet'));
    var back = location.origin + location.pathname;
    toast(t('sync.working'));
    window.DPSync.recover(email, back).then(function (r) {
      if (!r.ok && r.code === 'limit') return toast(t('sync.errLimit'));
      if (!r.ok && r.code === 'net') return toast(t('sync.errNet'));
      toast(t('auth.forgotSent'));
      go('#/auth');
    });
  };
  function viewNewPass() {
    setTabs(null); tabbar.hidden = true;
    setTop({ title: '' });
    view.innerHTML =
      '<div class="authwrap">' +
        '<h1>' + esc(t('auth.newPassTitle')) + '</h1>' +
        '<div class="lead">' + esc(t('auth.newPassLead')) + '</div>' +
        '<label class="field"><span>' + esc(t('auth.newPass')) + '</span><input class="inp" id="nPass" type="password" autocomplete="new-password"></label>' +
        '<label class="field"><span>' + esc(t('auth.newPass2')) + '</span><input class="inp" id="nPass2" type="password" autocomplete="new-password"></label>' +
        '<button class="btn full" data-act="savePass">' + esc(t('auth.newPassSave')) + '</button>' +
      '</div>';
  }
  ACT.savePass = function () {
    var p1 = $('nPass').value || '', p2 = $('nPass2').value || '';
    if (p1.length < 6) return toast(t('auth.errPass6'));
    if (p1 !== p2) return toast(t('auth.errPassMatch'));
    window.DPSync.setPassword(p1).then(function (r) {
      if (!r.ok) return toast(r.code === 'bad' ? t('auth.linkBad') : t('sync.errNet'));
      var em = window.DPSync.email();
      S.account = S.account || {};
      S.account.email = em || S.account.email;
      S.account.cloud = true;
      S.account.name = S.account.name || window.DPSync.name() || em;
      S.locked = false;
      recoveryMode = false;
      save();
      toast(t('auth.newPassDone'));
      return window.DPSync.sync(S).then(function () { go(S.company ? '#/home' : '#/company'); });
    });
  };

  /* ================= ROUTEUR ================= */
  function route() {
    applyLang();
    var h = location.hash || '';
    if (recoveryMode) { viewNewPass(); return; }
    if (h === '#/forgot') return viewForgot();
    if (!S.account || S.locked) { viewAuth(); return; }
    if (h === '#/trade') return viewTrade();
    if (h === '#/prices') return viewPrices();
    if (h.indexOf('#/calc') === 0) return viewCalc();
    if (h.indexOf('#/assist') === 0) return viewAssist();
    if (h === '#/dash') return viewDash();
    if (h === '#/vat') return viewVat();
    if (h === '#/invoices') return viewInvoices();
    if (h.indexOf('#/invoice/') === 0) return viewInvoice(h.slice(10));
    if (!S.company && h.indexOf('#/company') !== 0) { viewCompany(); return; }
    if (!hasTrades() && (h === '' || h === '#/' || h === '#/home')) { viewTrade(); return; }
    if (h.indexOf('#/quote/') === 0) { viewQuote(h.slice(8)); return; }
    if (h === '#/quotes') return viewQuotes();
    if (h === '#/clients') return viewClients();
    if (h === '#/settings') return viewSettings();
    if (h === '#/company') return viewCompany();
    if (h === '#/auth') return viewAuth();
    return viewHome();
  }

  function applyLang() {
    document.documentElement.lang = lang();
    document.documentElement.dir = lang() === 'ar' ? 'rtl' : 'ltr';
  }

  applyLang();
  try { seedPrices(); } catch (e) { if (window.console) console.error('seedPrices', e); }
  if (S.account && !S.account.hash && !S.locked) { S.locked = false; }
  var recTok = null;
  try { recTok = window.DPSync ? window.DPSync.readRecovery() : null; } catch (e) {}
  if (!recTok && /error=access_denied|error_code=otp_expired/.test(location.hash || '')) {
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    setTimeout(function () { toast(t('auth.linkBad')); }, 60);
  }
  if (recTok) {
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    recoveryMode = true;
    window.DPSync.adoptRecovery(recTok).then(function (ok) {
      if (!ok) { recoveryMode = false; toast(t('auth.linkBad')); }
      route();
    });
  } else {
    route();
  }

  /* phase 2 : au démarrage, si un compte est connecté, on synchronise en arrière-plan */
  if (window.DPSync) {
    window.DPSync.applyHook(function (next, changed) {
      S = next;
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
      var el = document.activeElement;
      var typing = el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName || '');
      if (changed && !typing) route();
      try { conflictOverlay(); } catch (e) {}
    });
    if (window.DPSync.signedIn() && S.account) window.DPSync.boot(S);
    setTimeout(function () { try { conflictOverlay(); } catch (e) {} }, 900);
  }

  /* ?doc=<id> ouvre directement le document (impression / lien local) */
  try {
    var m = (location.search || '').match(/[?&]doc=([^&]+)/);
    if (m) setTimeout(function () { ACT.pdf({ getAttribute: function () { return decodeURIComponent(m[1]); } }); }, 80);
  } catch (e) {}
})();
