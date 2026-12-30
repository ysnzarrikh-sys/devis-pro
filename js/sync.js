/* DEVIS PRO — phase 2 : comptes et synchronisation entre appareils (Supabase)
   Aucune dépendance. Le local reste la source de vérité quand on est hors ligne :
   l'application écrit toujours dans le stockage du téléphone, et pousse au serveur
   quand un compte est connecté et le réseau disponible. */
(function (root) {
  'use strict';

  var CFG = {
    url: 'https://rhwxkkilxdopjmvwyhaf.supabase.co',
    key: 'sb_publishable_ARD5mfY6Uv5Kc6i3fnnthg_gxqJcmbK'
  };
  var SESS = 'devispro.session.v1';
  var META = 'devispro.syncmeta.v1';
  var COLL = ['customers', 'quotes', 'invoices', 'prices', 'trades', 'templates', 'cats'];
  var DOC_KEY = 'state';
  var DEV = 'devispro.device.v1';

  /* identité stable de cet appareil : un push venu de moi n'est jamais un conflit */
  function deviceId() {
    var d = read(DEV);
    if (!d || typeof d !== 'string') {
      d = 'dev-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      write(DEV, d);
    }
    return d;
  }

  var st = { status: 'off', at: 0, error: '', busy: false, expired: false };
  var subs = [];
  var onApply = null;
  var timer = null;

  /* ---------- petit stockage ---------- */
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) {
    try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) {}
  }

  /* ---------- état observable par l'interface ---------- */
  function setStatus(s, err) {
    st.status = s;
    st.error = err ? String(err.message || err) : '';
    if (s === 'ok') st.at = Date.now();
    subs.forEach(function (f) { try { f(st); } catch (e) {} });
  }
  function status() { return st; }
  function subscribe(fn) { subs.push(fn); }
  function applyHook(fn) { onApply = fn; }

  /* ---------- session ---------- */
  function session() { return read(SESS); }
  function signedIn() { var s = session(); return !!(s && s.access_token && s.user); }
  function email() { var s = session(); return (s && s.user && s.user.email) || ''; }
  function userId() { var s = session(); return (s && s.user && s.user.id) || ''; }
  function name() { var s = session(); return (s && s.user && s.user.user_metadata && s.user.user_metadata.name) || ''; }

  function storeSession(b) {
    st.expired = false;
    write(SESS, {
      access_token: b.access_token,
      refresh_token: b.refresh_token,
      expires_at: Date.now() + ((b.expires_in || 3600) * 1000),
      user: b.user
    });
  }
  function signOut() {
    var s = session();
    write(SESS, null);
    write(META, null);
    st.expired = false;
    setStatus('off');
    if (s && s.access_token) {
      fetch(CFG.url + '/auth/v1/logout', {
        method: 'POST',
        headers: { 'apikey': CFG.key, 'Authorization': 'Bearer ' + s.access_token }
      }).catch(function () {});
    }
  }

  function post(path, body) {
    return fetch(CFG.url + path, {
      method: 'POST',
      headers: { 'apikey': CFG.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = {};
        try { j = t ? JSON.parse(t) : {}; } catch (e) {}
        return { ok: r.ok, status: r.status, body: j };
      });
    });
  }

  function errText(res) {
    var b = res.body || {};
    var m = b.msg || b.error_description || b.message || b.error || '';
    if (res.status === 400 && /already|exists/i.test(String(m))) return 'exists';
    if (res.status === 400 || res.status === 401) return 'bad';
    if (res.status === 429) return 'limit';
    return m ? String(m) : 'net';
  }

  function signUp(mail, pass, who) {
    return post('/auth/v1/signup', { email: mail, password: pass, data: { name: who || '' } })
      .then(function (res) {
        if (!res.ok) return { ok: false, code: errText(res) };
        var b = res.body || {};
        if (!b.access_token) return { ok: false, code: 'confirm' };
        storeSession(b);
        return { ok: true };
      });
  }

  function signIn(mail, pass) {
    return post('/auth/v1/token?grant_type=password', { email: mail, password: pass })
      .then(function (res) {
        if (!res.ok) return { ok: false, code: errText(res) };
        storeSession(res.body);
        return { ok: true };
      });
  }

  /* jeton valide, rafraîchi si besoin */
  function token() {
    var s = session();
    if (!s || !s.access_token) return Promise.resolve(null);
    if (s.expires_at && s.expires_at - 60000 > Date.now()) return Promise.resolve(s.access_token);
    if (!s.refresh_token) { write(SESS, null); return Promise.resolve(null); }
    return post('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token })
      .then(function (res) {
        if (!res.ok) { write(SESS, null); setStatus('off'); return null; }
        storeSession(res.body);
        return res.body.access_token;
      });
  }

  function rest(path, opts) {
    opts = opts || {};
    return token().then(function (tok) {
      if (!tok) { var e = new Error('no-session'); e.code = 'no-session'; throw e; }
      var h = { 'apikey': CFG.key, 'Authorization': 'Bearer ' + tok };
      if (opts.body) h['Content-Type'] = 'application/json';
      if (opts.prefer) h['Prefer'] = opts.prefer;
      return fetch(CFG.url + '/rest/v1/' + path, {
        method: opts.method || 'GET',
        headers: h,
        body: opts.body ? JSON.stringify(opts.body) : undefined
      }).then(function (r) {
        return r.text().then(function (t) {
          if (!r.ok) {
            var e = new Error('rest-' + r.status);
            e.code = r.status;
            e.detail = t;
            if (r.status === 401) deadSession();
            throw e;
          }
          return t ? JSON.parse(t) : null;
        });
      });
    });
  }

  function pull() {
    return rest('docs?select=data&key=eq.' + DOC_KEY).then(function (rows) {
      return (rows && rows[0] && rows[0].data) || null;
    });
  }
  function push(payload) {
    return rest('docs?on_conflict=user_id,key', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: [{ key: DOC_KEY, data: payload, updated_at: new Date().toISOString() }]
    });
  }

  /* ---------- mot de passe oublié ---------- */
  function recover(mail, redirectTo) {
    var q = redirectTo ? '?redirect_to=' + encodeURIComponent(redirectTo) : '';
    return post('/auth/v1/recover' + q, { email: mail }).then(function (res) {
      return res.ok ? { ok: true } : { ok: false, code: errText(res) };
    });
  }

  /* le lien de réinitialisation revient avec le jeton dans le fragment de l'URL */
  function readRecovery() {
    var src = '';
    if (location.hash && location.hash.indexOf('access_token=') >= 0) src = location.hash.slice(1);
    else if (location.search && location.search.indexOf('access_token=') >= 0) src = location.search.slice(1);
    if (!src) return null;
    var o = {};
    src.split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i < 0) return;
      o[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1));
    });
    if (o.type !== 'recovery' || !o.access_token) return null;
    return o;
  }

  function adoptRecovery(tok) {
    return fetch(CFG.url + '/auth/v1/user', { headers: { 'apikey': CFG.key, 'Authorization': 'Bearer ' + tok.access_token } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (u) {
        if (!u || !u.id) return false;
        st.expired = false;
        write(SESS, {
          access_token: tok.access_token,
          refresh_token: tok.refresh_token || '',
          expires_at: Date.now() + (Number(tok.expires_in || 3600) * 1000),
          user: u
        });
        setStatus('idle');
        return true;
      })
      .catch(function () { return false; });
  }

  function setPassword(pass) {
    return token().then(function (tok) {
      if (!tok) return { ok: false, code: 'no-session' };
      return fetch(CFG.url + '/auth/v1/user', {
        method: 'PUT',
        headers: { 'apikey': CFG.key, 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pass })
      }).then(function (r) {
        return r.text().then(function (t) {
          if (r.ok) return { ok: true };
          var b = {};
          try { b = JSON.parse(t); } catch (e) {}
          return { ok: false, code: errText({ status: r.status, body: b }) };
        });
      });
    });
  }

  /* ---------- horodatage local (détecte ce qui a changé depuis la dernière synchro) ---------- */
  function meta() { return read(META) || { recs: {}, ids: {}, at: {} }; }

  function stamp(state) {
    var m = meta();
    var now = Date.now();
    COLL.forEach(function (c) {
      m.recs[c] = m.recs[c] || {};
      var seen = {};
      (state[c] || []).forEach(function (rec) {
        if (!rec || !rec.id) return;
        seen[rec.id] = 1;
        var sig = JSON.stringify(rec, function (k, v) { return k === 'u' ? undefined : v; });
        if (!rec.u || m.recs[c][rec.id] !== sig) { rec.u = now; m.recs[c][rec.id] = sig; }
      });
      state.del = state.del || {};
      state.del[c] = state.del[c] || {};
      ((m.ids && m.ids[c]) || []).forEach(function (id) {
        if (!seen[id] && !state.del[c][id]) state.del[c][id] = now;
      });
      m.ids[c] = Object.keys(seen);
      Object.keys(state.del[c]).forEach(function (id) { if (seen[id]) delete state.del[c][id]; });
    });
    var coSig = JSON.stringify(state.company || null);
    if (!state.company) { m.at.company = 0; m.at.companySig = coSig; }
    else if (!m.at.company || m.at.companySig !== coSig) { m.at.company = now; m.at.companySig = coSig; }
    write(META, m);
    var payload = {
      company: state.company || null,
      companyAt: m.at.company || 0,
      device: deviceId(),
      deviceAt: Date.now(),
      del: state.del || {}
    };
    COLL.forEach(function (c) { payload[c] = state[c] || []; });
    return payload;
  }

  /* ---------- fusion ---------- */
  function contentSig(rec) { return JSON.stringify(rec, function (k, v) { return k === 'u' ? undefined : v; }); }
  function deviceLabel() {
    try {
      var ua = navigator.userAgent || '';
      if (/iPhone|Android|Mobile/i.test(ua)) return 'الهاتف';
      return 'الحاسوب';
    } catch (e) { return 'جهاز'; }
  }

  function mergeColl(coll, localItems, localDel, remoteItems, remoteDel, conflicts, baseAll, remoteDevice) {
    var base = ((baseAll || {})[coll]) || {};
    var byId = {}, order = [];
    (localItems || []).forEach(function (x) { if (x && x.id) { byId[x.id] = x; order.push(x.id); } });
    (remoteItems || []).forEach(function (x) {
      if (!x || !x.id) return;
      var o = byId[x.id];
      if (!o) { byId[x.id] = x; order.push(x.id); return; }
      /* conflit : les deux côtés ont changé depuis la dernière synchro, et différemment */
      var b = base[x.id], sl = contentSig(o), sr = contentSig(x);
      if (b && sl !== b && sr !== b && sl !== sr && remoteDevice && remoteDevice !== deviceId()) {
        conflicts.push({ id: x.id, coll: coll, at: Date.now(), device: deviceLabel(), local: o, remote: x });
      }
      if ((x.u || 0) > (o.u || 0)) byId[x.id] = x;
    });
    var dels = {};
    [localDel || {}, remoteDel || {}].forEach(function (d) {
      Object.keys(d || {}).forEach(function (k) { dels[k] = Math.max(dels[k] || 0, d[k] || 0); });
    });
    Object.keys(dels).forEach(function (k) {
      var rec = byId[k];
      if (!rec) return;
      if ((rec.u || 0) > dels[k]) delete dels[k];
      else { delete byId[k]; order = order.filter(function (x) { return x !== k; }); }
    });
    return {
      items: order.filter(function (id, i) { return order.indexOf(id) === i; }).map(function (id) { return byId[id]; }),
      del: dels
    };
  }

  function merge(local, remote, baseAll, remoteDevice) {
    remote = remote || {};
    var out = {
      company: local.company,
      companyAt: local.companyAt,
      del: local.del || {}
    };
    COLL.forEach(function (c) { out[c] = local[c] || []; });
    if (remote.companyAt && remote.companyAt > (local.companyAt || 0)) {
      out.company = remote.company || null;
      out.companyAt = remote.companyAt;
    }
    var conflicts = (local.conflicts || []).slice();
    COLL.forEach(function (c) {
      var m = mergeColl(c, local[c], (local.del || {})[c], remote[c], (remote.del || {})[c], conflicts, baseAll, remoteDevice);
      out[c] = m.items;
      out.del = out.del || {};
      out.del[c] = m.del;
    });
    /* on ne garde qu'un conflit par enregistrement, le plus récent */
    var seen = {};
    out.conflicts = conflicts.filter(function (k) {
      if (!k || !k.id) return false;
      if (seen[k.id]) return false;
      seen[k.id] = 1;
      return true;
    });
    return out;
  }

  /* après une fusion : mémoriser l'état reçu pour ne pas le dater à tort au prochain envoi */
  function absorb(p) {
    var m = meta();
    m.recs = m.recs || {}; m.ids = m.ids || {}; m.at = m.at || {};
    COLL.forEach(function (c) {
      m.recs[c] = m.recs[c] || {};
      var seen = [];
      (p[c] || []).forEach(function (rec) {
        if (!rec || !rec.id) return;
        seen.push(rec.id);
        m.recs[c][rec.id] = JSON.stringify(rec, function (k, v) { return k === 'u' ? undefined : v; });
      });
      m.ids[c] = seen;
    });
    m.at.companySig = JSON.stringify(p.company || null);
    m.at.company = p.companyAt || 0;
    write(META, m);
  }

  function applyPayload(state, p) {
    var out = state;
    out.company = p.company || null;
    COLL.forEach(function (c) { out[c] = p[c] || []; });
    out.del = p.del || {};
    if (p.conflicts) out.conflicts = p.conflicts;
    return out;
  }

  /* résolution : on garde la version choisie à l'id d'origine, l'autre devient une copie étiquetée */
  function resolveConflict(state, id, keep) {
    var list = state.conflicts || [];
    var c = null, i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) c = list[i];
    if (!c) return state;
    var chosen = keep === 'remote' ? c.remote : c.local;
    var other = keep === 'remote' ? c.local : c.remote;
    var coll = c.coll;
    var items = (state[coll] || []).slice();
    var idx = -1;
    for (i = 0; i < items.length; i++) if (items[i] && items[i].id === id) idx = i;
    chosen = JSON.parse(JSON.stringify(chosen));
    chosen.u = Date.now();
    if (idx >= 0) items[idx] = chosen; else items.push(chosen);
    /* l'autre version n'est jamais jetée : copie clairement étiquetée */
    var copy = JSON.parse(JSON.stringify(other));
    var stamp = new Date();
    var d = ('0' + stamp.getDate()).slice(-2) + '/' + ('0' + (stamp.getMonth() + 1)).slice(-2) + '/' + stamp.getFullYear();
    var tag = ' (نسخة متعارضة · ' + d + ' · ' + (c.device || 'جهاز') + ')';
    copy.id = id + '-conf-' + Date.now();
    copy.conflictOf = id;
    copy.u = Date.now() - 1;
    if (coll === 'quotes') {
      copy.number = (copy.number || '') + tag;
      copy.status = copy.status || 'draft';
    } else if (copy.name) copy.name = copy.name + tag;
    items.push(copy);
    state[coll] = items;
    state.conflicts = list.filter(function (x) { return x.id !== id; });
    return state;
  }

  /* session morte : jeton refusé, ou compte supprimé côté serveur (clé étrangère 23503) */
  function deadSession() {
    write(SESS, null);
    write(META, null);
    st.expired = true;
    st.busy = false;
    setStatus('off');
  }

  /* ---------- synchronisation ---------- */
  function sync(state) {
    if (!signedIn()) { setStatus('off'); return Promise.resolve(null); }
    if (st.busy) return Promise.resolve(null);
    if (root.navigator && root.navigator.onLine === false) { setStatus('offline'); return Promise.resolve(null); }
    st.busy = true;
    setStatus('syncing');
    var before = JSON.stringify([state.company, state.customers, state.quotes]);
    /* la base = ce qui était synchronisé avant cette passe ; stamp() réécrit META, donc on la copie avant */
    var baseSnap = JSON.parse(JSON.stringify(meta().recs || {}));
    var local = stamp(state);
    return pull().then(function (remote) {
      var merged = merge(local, remote, baseSnap, remote && remote.device);
      var out = applyPayload(state, merged);
      var same = JSON.stringify(merged) === JSON.stringify(remote);
      absorb(merged);
      return (same ? Promise.resolve(null) : push(merged)).then(function () {
        st.busy = false;
        st.expired = false;
        setStatus('ok');
        if (onApply) onApply(out, JSON.stringify([out.company, out.customers, out.quotes]) !== before);
        return out;
      });
    }).catch(function (e) {
      st.busy = false;
      if (e && (e.code === 401 || (e.code === 409 && /23503/.test(String(e.detail || ''))))) { deadSession(); return null; }
      if (e && e.code === 'no-session') setStatus('off');
      else setStatus('error', e);
      return null;
    });
  }

  /* pousse après chaque écriture locale, groupé */
  function schedule(state) {
    if (!signedIn()) return;
    clearTimeout(timer);
    timer = setTimeout(function () { sync(state); }, 1200);
  }

  function boot(state) {
    if (!signedIn()) { setStatus('off'); return; }
    setStatus('idle');
    sync(state);
  }

  root.DPSync = {
    cfg: CFG,
    signIn: signIn,
    signUp: signUp,
    signOut: signOut,
    signedIn: signedIn,
    email: email,
    userId: userId,
    name: name,
    status: status,
    subscribe: subscribe,
    applyHook: applyHook,
    sync: sync,
    schedule: schedule,
    boot: boot,
    recover: recover,
    readRecovery: readRecovery,
    adoptRecovery: adoptRecovery,
    setPassword: setPassword,
    merge: merge,
    resolveConflict: resolveConflict,
    deviceLabel: deviceLabel,
    deviceId: deviceId
  };
})(typeof window !== 'undefined' ? window : this);
