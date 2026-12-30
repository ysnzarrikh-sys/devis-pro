/* DEVIS PRO — génération PDF sans dépendance (fr / en, WinAnsi).
   Arabe : on garde l'impression du navigateur, un PDF arabe demanderait une police intégrée. */
(function (root) {
  'use strict';

  var A4 = { w: 595.28, h: 841.89 };

  /* largeurs Helvetica (unités/1000) pour les caractères ASCII utiles */
  var W = {};
  (function () {
    var i;
    for (i = 32; i < 127; i++) W[String.fromCharCode(i)] = 556;
    var narrow = ' !,.:;\'|ijlI[]()';
    for (i = 0; i < narrow.length; i++) W[narrow.charAt(i)] = 278;
    var wide = 'ABCDEFGHKLMNOPQRSTUVWXYZmw';
    for (i = 0; i < wide.length; i++) W[wide.charAt(i)] = 667;
    W[' '] = 278; W['.'] = 278; W[','] = 278; W['-'] = 333; W['/'] = 278; W['%'] = 889; W['€'] = 556;
    W['é'] = 556; W['è'] = 556; W['ê'] = 556; W['à'] = 556; W['ç'] = 500; W['ù'] = 556; W['ô'] = 556; W['î'] = 222;
  })();
  function tw(s, size) { var t = 0, i, c; for (i = 0; i < s.length; i++) { c = W[s.charAt(i)]; t += (c == null ? 556 : c); } return t * size / 1000; }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
      .replace(/[^\x00-\xFF]/g, '?');
  }
  function num(n) { return (Math.round((Number(n) || 0) * 100) / 100).toFixed(2); }
  function money(n, cur) {
    var v = Math.round((Number(n) || 0) * 100) / 100;
    var s = (Math.abs(v) >= 1000 ? v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : v.toFixed(2));
    return s + ' ' + (cur || 'DH');
  }
  function clip(s, size, maxW) {
    s = String(s == null ? '' : s);
    if (tw(s, size) <= maxW) return s;
    var out = s;
    while (out.length > 1 && tw(out + '...', size) > maxW) out = out.slice(0, -1);
    return out + '...';
  }
  function wrap(s, size, maxW) {
    var words = String(s == null ? '' : s).split(/\s+/), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var tryLine = cur ? cur + ' ' + words[i] : words[i];
      if (tw(tryLine, size) > maxW && cur) { lines.push(cur); cur = words[i]; }
      else cur = tryLine;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  /* ---- construction du document ---- */
  function Doc() { this.pages = []; this.cur = null; }
  Doc.prototype.newPage = function () {
    this.cur = { ops: [], y: 0 };
    this.pages.push(this.cur);
    this.cur.y = A4.h - 46;
  };
  Doc.prototype.text = function (s, x, y, size, bold) {
    this.cur.ops.push('BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' Td (' + esc(s) + ') Tj ET');
  };
  Doc.prototype.textRight = function (s, xRight, y, size, bold) {
    this.text(s, xRight - tw(s, size), y, size, bold);
  };
  Doc.prototype.line = function (x1, y1, x2, y2, w) {
    this.cur.ops.push((w || 0.6) + ' w ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' m ' + x2.toFixed(2) + ' ' + y2.toFixed(2) + ' l S');
  };
  Doc.prototype.rect = function (x, y, w, h, gray) {
    this.cur.ops.push((gray == null ? 0.94 : gray) + ' g ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re f 0 g');
  };

  Doc.prototype.build = function () {
    var out = [], offsets = [], objCount = 0;
    function push(s) { out.push(s); }
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    var objects = [];
    var pageIds = [], contentIds = [];
    var pagesId = 3 + this.pages.length * 2; /* calculé après */
    /* ids : 1 catalogue, 2 pages, 3.. fonts, puis paires (page, contenu) */
    var font1 = 3, font2 = 4;
    var first = 5;
    for (var i = 0; i < this.pages.length; i++) { pageIds.push(first + i * 2); contentIds.push(first + i * 2 + 1); }
    var kids = pageIds.map(function (id) { return id + ' 0 R'; }).join(' ');

    objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objects[2] = '<< /Type /Pages /Count ' + this.pages.length + ' /Kids [' + kids + '] >>';
    objects[font1] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objects[font2] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    for (i = 0; i < this.pages.length; i++) {
      var stream = this.pages[i].ops.join('\n');
      objects[pageIds[i]] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + A4.w + ' ' + A4.h + '] /Resources << /Font << /F1 ' + font1 + ' 0 R /F2 ' + font2 + ' 0 R >> >> /Contents ' + contentIds[i] + ' 0 R >>';
      objects[contentIds[i]] = '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream';
    }

    var maxId = objects.length - 1;
    for (var id = 1; id <= maxId; id++) { if (objects[id] == null) objects[id] = '<< >>'; }
    /* écriture réelle */
    out = ['%PDF-1.4\n'];
    var pos = out[0].length;
    for (id = 1; id <= maxId; id++) {
      offsets[id] = pos;
      var chunk = id + ' 0 obj\n' + objects[id] + '\nendobj\n';
      out.push(chunk); pos += chunk.length;
    }
    var xrefPos = pos;
    var xref = 'xref\n0 ' + (maxId + 1) + '\n0000000000 65535 f \n';
    for (id = 1; id <= maxId; id++) {
      xref += ('0000000000' + offsets[id]).slice(-10) + ' 00000 n \n';
    }
    var trailer = 'trailer\n<< /Size ' + (maxId + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';
    var text = out.join('') + xref + trailer;
    var bytes = new Uint8Array(text.length);
    for (var k = 0; k < text.length; k++) bytes[k] = text.charCodeAt(k) & 0xFF;
    return bytes;
  };

  /* ---- mise en page d'un devis ---- */
  function quotePdf(d) {
    var L = d.labels || {};
    var cur = d.currency || 'DH';
    var doc = new Doc();
    doc.newPage();
    var m = 42, right = A4.w - m, y = A4.h - 46;
    var co = d.company || {};

    /* en-tête société */
    doc.text(clip(co.name || '', 15, 250), m, y, 15, true);
    var y2 = y - 16;
    var idLine = [
      co.legal ? 'RC ' + co.legal : '', co.ice ? 'ICE ' + co.ice : '', co.if ? 'IF ' + co.if : '',
      co.patente ? 'Patente ' + co.patente : '', co.cnss ? 'CNSS ' + co.cnss : ''
    ].filter(Boolean).join('  ·  ');
    var addr = [co.address, co.city].filter(Boolean).join(', ');
    var contact = [co.phone, co.email].filter(Boolean).join('  ·  ');
    [[addr, 8.5], [contact, 8.5], [idLine, 7.5]].forEach(function (pair) {
      var s = pair[0], sz = pair[1];
      if (!s) return;
      var maxW = (right - m) - 175;
      if (sz === 7.5) maxW = right - m;
      doc.text(clip(s, sz, maxW), m, y2, sz);
      y2 -= 11;
    });

    /* bloc document */
    doc.text(clip((L.quote || 'DEVIS') + ' ' + (d.number || ''), 13, 190), right - 190, y, 13, true);
    doc.textRight((L.date || 'Date') + ' : ' + (d.date || ''), right, y - 15, 8.5);
    if (d.validUntil) doc.textRight((L.valid || 'Valable jusqu\'au') + ' : ' + d.validUntil, right, y - 27, 8.5);
    if (d.status) doc.textRight(d.status, right, y - 39, 8.5);

    y = Math.min(y2, y - 58) - 10;
    doc.line(m, y + 8, right, y + 8, 0.8);
    y -= 6;

    /* client */
    var cl = d.client || {};
    doc.text(clip(L.client || 'Client', 8, 200), m, y, 8);
    y -= 13;
    doc.text(clip(cl.company || cl.name || '', 10.5, 260), m, y, 10.5, true);
    if (cl.company && cl.name) { y -= 12; doc.text(clip(cl.name, 9, 260), m, y, 9); }
    [cl.address || cl.billing, cl.city, cl.phone, cl.email].forEach(function (s) {
      if (!s) return;
      y -= 11; doc.text(clip(s, 9, 260), m, y, 9);
    });
    if (d.project) { y -= 13; doc.text(clip((L.project || 'Projet') + ' : ' + d.project, 9, 400), m, y, 9); }

    /* tableau */
    y -= 22;
    var cols = { des: m, qty: 360, unit: 395, pu: 450, tot: right };
    function header() {
      doc.rect(m, y - 6, right - m, 17, 0.92);
      doc.text(L.designation || 'Désignation', cols.des + 4, y, 8.5, true);
      doc.textRight(L.qty || 'Qté', cols.qty + 26, y, 8.5, true);
      doc.text(L.unit || 'Unité', cols.unit, y, 8.5, true);
      doc.textRight(L.unitPrice || 'P.U. HT', cols.pu + 38, y, 8.5, true);
      doc.textRight(L.total || 'Total HT', cols.tot, y, 8.5, true);
      y -= 18;
    }
    header();
    var sections = d.sections || [];
    sections.forEach(function (sec) {
      if (sec.title) {
        if (y < 110) { doc.newPage(); y = A4.h - 60; header(); }
        doc.text(clip(sec.title, 9.5, 300), m, y, 9.5, true);
        y -= 14;
      }
      (sec.items || []).forEach(function (it) {
        if (y < 90) { doc.newPage(); y = A4.h - 60; header(); }
        var desc = wrap(it.desc || '', 9, cols.qty - cols.des - 8);
        doc.text(clip(desc[0] || '', 9, cols.qty - cols.des - 8), cols.des + 4, y, 9);
        doc.textRight(String(it.qty == null ? '' : it.qty), cols.qty + 26, y, 9);
        doc.text(String(it.unit || ''), cols.unit, y, 9);
        doc.textRight(money(it.unitPrice, cur), cols.pu + 38, y, 9);
        doc.textRight(money(it.total, cur), cols.tot, y, 9);
        y -= 12;
        for (var i = 1; i < desc.length; i++) { doc.text(clip(desc[i], 8.5, cols.qty - cols.des - 8), cols.des + 4, y, 8.5); y -= 11; }
      });
    });
    doc.line(m, y + 4, right, y + 4, 0.6);

    /* totaux */
    y -= 8;
    var rows = [
      [L.subtotal || 'Sous-total HT', money(d.totals.sellSubtotal, cur)],
      d.totals.discount > 0 ? [L.discount || 'Remise', '-' + money(d.totals.discount, cur)] : null,
      d.totals.discount > 0 ? [L.taxable || 'Total HT', money(d.totals.taxable, cur)] : null,
      d.totals.vatPct ? [(L.vat || 'TVA') + ' ' + d.totals.vatPct + ' %', money(d.totals.vat, cur)] : null,
      [L.totalTTC || 'TOTAL TTC', money(d.totals.totalInclTax, cur)],
      d.totals.depositPct ? [(L.deposit || 'Acompte') + ' ' + d.totals.depositPct + ' %', money(d.totals.deposit, cur)] : null,
      d.totals.depositPct ? [L.balance || 'Solde', money(d.totals.balance, cur)] : null
    ].filter(Boolean);
    rows.forEach(function (r) {
      var strong = (r[0] === (L.totalTTC || 'TOTAL TTC'));
      doc.text(clip(r[0], strong ? 11 : 9.5, 240), right - 260, y, strong ? 11 : 9.5, strong);
      doc.textRight(r[1], right, y, strong ? 11 : 9.5, strong);
      y -= strong ? 17 : 13;
    });

    /* conditions */
    if (d.terms) {
      y -= 10;
      if (y < 120) { doc.newPage(); y = A4.h - 60; }
      doc.text(L.conditions || 'Conditions', m, y, 9, true);
      y -= 13;
      wrap(d.terms, 8, right - m).forEach(function (ln) {
        if (y < 70) { doc.newPage(); y = A4.h - 60; }
        doc.text(clip(ln, 8, right - m), m, y, 8);
        y -= 10;
      });
    }
    /* pied : banque + page */
    var foot = [co.bank ? (L.bank || 'Banque') + ' : ' + co.bank : '', co.name || ''].filter(Boolean).join('  ·  ');
    doc.pages.forEach(function (p, i) {
      if (foot) { /* écrit sur la dernière page seulement */ }
    });
    if (foot) {
      doc.line(m, 56, right, 56, 0.5);
      doc.text(clip(foot, 7.5, right - m), m, 46, 7.5);
    }
    doc.textRight('1 / ' + doc.pages.length, right, 30, 7.5);

    return doc.build();
  }

  root.DP_PDF = { quotePdf: quotePdf, money: money, tw: tw, wrap: wrap };
})(typeof self !== 'undefined' ? self : this);
