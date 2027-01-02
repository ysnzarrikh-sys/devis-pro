/* DEVIS PRO — génération PDF sans dépendance.
   fr / en : Helvetica WinAnsi. Arabe : police Noto Sans Arabic intégrée (Type0 / Identity-H)
   + façonnage (formes contextuelles + ligatures lam-alef) fait ici, sans HarfBuzz. */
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

  /* ---------- arabe : table de façonnage (Unicode ArabicShaping + Presentation Forms-B) ---------- */
var AR_FORMS={1600:['C',0,0,0,65151],1569:['U',65152,0,0,0],1570:['R',65153,65154,0,0],1571:['R',65155,65156,0,0],1572:['R',65157,65158,0,0],1573:['R',65159,65160,0,0],1574:['D',65161,65162,65163,65164],1575:['R',65165,65166,0,0],1576:['D',65167,65168,65169,65170],1577:['R',65171,65172,0,0],1578:['D',65173,65174,65175,65176],1579:['D',65177,65178,65179,65180],1580:['D',65181,65182,65183,65184],1581:['D',65185,65186,65187,65188],1582:['D',65189,65190,65191,65192],1583:['R',65193,65194,0,0],1584:['R',65195,65196,0,0],1585:['R',65197,65198,0,0],1586:['R',65199,65200,0,0],1587:['D',65201,65202,65203,65204],1588:['D',65205,65206,65207,65208],1589:['D',65209,65210,65211,65212],1590:['D',65213,65214,65215,65216],1591:['D',65217,65218,65219,65220],1592:['D',65221,65222,65223,65224],1593:['D',65225,65226,65227,65228],1594:['D',65229,65230,65231,65232],1601:['D',65233,65234,65235,65236],1602:['D',65237,65238,65239,65240],1603:['D',65241,65242,65243,65244],1604:['D',65245,65246,65247,65248],1605:['D',65249,65250,65251,65252],1606:['D',65253,65254,65255,65256],1607:['D',65257,65258,65259,65260],1608:['R',65261,65262,0,0],1609:['D',65263,65264,0,0],1610:['D',65265,65266,65267,65268],};
var AR_LAM_ALEF={1570:65270,1571:65272,1573:65274,1575:65276};

  /* table inverse : forme de presentation -> lettre(s) de base (CMap ToUnicode) */
  var FORM_TO_BASE = (function () {
    var m = {}, k, e, i, f, a;
    for (k in AR_FORMS) {
      e = AR_FORMS[k];
      for (i = 1; i < 5; i++) { f = e[i]; if (f && f !== Number(k)) m[f] = [Number(k)]; }
    }
    for (a in AR_LAM_ALEF) m[AR_LAM_ALEF[a]] = [Number(a), 0x644]; /* ordre visuel : les extracteurs inversent le run */
    return m;
  })();
  function uniFor(cp) { return FORM_TO_BASE[cp] || [cp]; }


  var AR = null; /* police chargée : { cmap, width, unitsPerEm, ... } */
  var AR_FF = null; /* FontFace enregistrée pour la mesure navigateur */
  var ARB = null, ARB_FF = null; /* graisse semibold pour les titres */
  var AR_SIZE = 1.12; /* le Noto Sans Arabic lit un peu petit : on le remonte ~10pt pour du 9 */

  function isAr(cp) {
    return (cp >= 0x600 && cp <= 0x6FF) || (cp >= 0x750 && cp <= 0x77F) ||
      (cp >= 0x8A0 && cp <= 0x8FF) || (cp >= 0xFB50 && cp <= 0xFDFF) || (cp >= 0xFE70 && cp <= 0xFEFF);
  }
  function isDiacritic(cp) {
    return (cp >= 0x064B && cp <= 0x065F) || cp === 0x0670 || (cp >= 0x06D6 && cp <= 0x06ED) || cp === 0x0640;
  }
  function hasAr(s) {
    s = String(s == null ? '' : s);
    for (var i = 0; i < s.length; i++) if (isAr(s.charCodeAt(i))) return true;
    return false;
  }
  function joinType(cp) {
    if (cp === 0x200D) return 'C';            /* ZWJ : joint vers l'avant */
    if (cp === 0x200C) return 'U';            /* ZWNJ : coupe */
    var e = (cp >= 0x600 && cp <= 0x8FF) ? AR_FORMS[cp] : null;
    return e ? e[0] : 'U';
  }
  /* façonnage d'un run arabe (ordre logique) -> codepoints en ordre visuel */
  function shapeAr(str) {
    var cps = [], i;
    for (i = 0; i < str.length; i++) cps.push(str.charCodeAt(i));
    /* 1. ligatures lam-alef */
    var items = [];
    for (i = 0; i < cps.length; i++) {
      var c = cps[i];
      if (c === 0x200D || c === 0x200C) {
        items.push({ cp: 0, skip: true });
      } else {
        items.push({ cp: c });
      }
    }
    /* 2. formes contextuelles — calculées sur les codepoints de base, avant toute mutation */
    var letters = items.filter(function (it) { return !it.skip && !isDiacritic(it.cp); });
    var types = letters.map(function (it) { return it.lig ? 'L' : joinType(it.cp); });
    for (i = 0; i < letters.length; i++) {
      var it = letters[i];
      var pt = i > 0 ? types[i - 1] : null;
      var nt = i < letters.length - 1 ? types[i + 1] : null;
      var prevJoins = (pt === 'D' || pt === 'C');
      var nextJoins = (nt === 'D' || nt === 'R' || nt === 'C' || nt === 'L');
      if (it.lig) {
        /* lam-alef : forme finale si le lam se joint à la lettre précédente */
        it.cp = prevJoins ? it.cp : it.cp - 1;
        continue;
      }
      var e = (it.cp >= 0x600 && it.cp <= 0x8FF) ? AR_FORMS[it.cp] : null;
      if (!e) continue;
      var t = e[0];
      var canPrev = prevJoins && (t === 'D' || t === 'R' || t === 'C');
      var canNext = nextJoins && (t === 'D' || t === 'C');
      var fi = canPrev && canNext ? 3 : canPrev ? 1 : canNext ? 2 : 0;
      var f = e[1 + fi];
      if (f) it.cp = f;
    }
    /* 3. ordre visuel : on inverse, en gardant chaque base suivie de ses diacritiques */
    var clusters = [], cur = null;
    for (i = 0; i < items.length; i++) {
      var it2 = items[i];
      if (it2.skip) continue;
      if (isDiacritic(it2.cp) && cur) { cur.marks.push(it2.cp); continue; }
      cur = { base: it2.cp, marks: [] };
      clusters.push(cur);
    }
    clusters.reverse();
    var out = [];
    for (i = 0; i < clusters.length; i++) {
      out.push(clusters[i].base);
      for (var k = 0; k < clusters[i].marks.length; k++) out.push(clusters[i].marks[k]);
    }
    return out;
  }

  /* ---------- lecture d'une police TrueType ---------- */
  function parseTTF(buf) {
    var d = new DataView(buf), u8 = new Uint8Array(buf);
    var num = d.getUint16(4), tabs = {}, i;
    for (i = 0; i < num; i++) {
      var o = 12 + 16 * i;
      var tag = String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]);
      tabs[tag] = { o: d.getUint32(o + 8), l: d.getUint32(o + 12) };
    }
    var head = tabs['head'].o, hhea = tabs['hhea'].o, maxp = tabs['maxp'].o, hmtx = tabs['hmtx'].o;
    var unitsPerEm = d.getUint16(head + 18);
    var bbox = [d.getInt16(head + 36), d.getInt16(head + 38), d.getInt16(head + 40), d.getInt16(head + 42)];
    var numH = d.getUint16(hhea + 34);
    var ascent = d.getInt16(hhea + 4), descent = d.getInt16(hhea + 6);
    var numGlyphs = d.getUint16(maxp + 4);
    var capHeight = 0, os2 = tabs['OS/2'];
    if (os2) { capHeight = d.getInt16(os2.o + 88) || 0; }
    /* cmap : on prend la sous-table Unicode (3,1) format 4, sinon (3,10) format 12 */
    var co = tabs['cmap'].o, nsub = d.getUint16(co + 2), best = null, bestFmt = 0;
    for (i = 0; i < nsub; i++) {
      var pid = d.getUint16(co + 4 + 8 * i), eid = d.getUint16(co + 6 + 8 * i), off = d.getUint32(co + 8 + 8 * i);
      var fmt = d.getUint16(co + off);
      if ((pid === 3 && (eid === 1 || eid === 10)) || (pid === 0)) {
        if (fmt === 12 && bestFmt < 12) { best = co + off; bestFmt = 12; }
        else if (fmt === 4 && !best) { best = co + off; bestFmt = 4; }
      }
    }
    var cmap = {};
    if (best) {
      if (bestFmt === 4) {
        var segX2 = d.getUint16(best + 6), seg = segX2 / 2;
        var endO = best + 14, startO = endO + segX2 + 2, deltaO = startO + segX2, rangeO = deltaO + segX2;
        for (i = 0; i < seg; i++) {
          var end = d.getUint16(endO + 2 * i), start = d.getUint16(startO + 2 * i);
          var delta = d.getInt16(deltaO + 2 * i), ro = d.getUint16(rangeO + 2 * i);
          if (start === 0xFFFF) continue;
          for (var c = start; c <= end; c++) {
            var g;
            if (ro === 0) g = (c + delta) & 0xFFFF;
            else {
              var gi = rangeO + 2 * i + ro + 2 * (c - start);
              g = d.getUint16(gi);
              if (g) g = (g + delta) & 0xFFFF;
            }
            if (g) cmap[c] = g;
          }
        }
      } else {
        var nGroups = d.getUint32(best + 12);
        for (i = 0; i < nGroups; i++) {
          var go = best + 16 + 12 * i;
          var s0 = d.getUint32(go), e0 = d.getUint32(go + 4), g0 = d.getUint32(go + 8);
          for (var cc = s0; cc <= e0; cc++) cmap[cc] = g0 + (cc - s0);
        }
      }
    }
    return {
      bytes: u8, unitsPerEm: unitsPerEm, numGlyphs: numGlyphs, cmap: cmap,
      asc: ascent, desc: descent, bbox: bbox, capHeight: capHeight, numH: numH, hmtx: hmtx, dv: d,
      gid: function (cp) { return cmap[cp] || 0; },
      adv: function (g) {
        if (!g) return 0;
        var k = g < this.numH ? g : this.numH - 1;
        return d.getUint16(this.hmtx + 4 * k);
      },
      adv1000: function (g) { return this.adv(g) * 1000 / this.unitsPerEm; }
    };
  }

  /* ---------- largeur d'un texte ---------- */
  function tw(s, size) {
    s = String(s == null ? '' : s);
    if (hasAr(s) && AR) {
      /* mesure réelle par canvas (même taille que le rendu) quand c'est possible */
      try {
        var mm = measureChars(s, size * AR_SIZE, AFF);
        if (mm && mm.length) {
          var mn = Infinity, mx = -Infinity;
          for (var q = 0; q < mm.length; q++) { if (mm[q].x < mn) mn = mm[q].x; if (mm[q].x + mm[q].w > mx) mx = mm[q].x + mm[q].w; }
          if (isFinite(mn) && mx > mn) return mx - mn;
        }
      } catch (e) { }
      var t = 0, i, cp, shaped = shapeAr(s);
      for (i = 0; i < shaped.length; i++) {
        cp = shaped[i];
        t += isAr(cp) ? AR.adv1000(AR.gid(cp)) : (W[String.fromCharCode(cp)] == null ? 556 : W[String.fromCharCode(cp)]);
      }
      return t * size * AR_SIZE / 1000;
    }
    var t2 = 0, c;
    for (var j = 0; j < s.length; j++) { c = W[s.charAt(j)]; t2 += (c == null ? 556 : c); }
    return t2 * size / 1000;
  }

  /* ponctuation typographique : WinAnsi ne la connaît pas, on la ramène à un équivalent lisible */
  var PUNCT = { '\u2014': '-', '\u2013': '-', '\u2012': '-', '\u2011': '-', '\u2010': '-',
    '\u2019': "'", '\u2018': "'", '\u201B': "'", '\u201C': '"', '\u201D': '"', '\u00AB': '"', '\u00BB': '"',
    '\u2026': '...', '\u00A0': ' ', '\u202F': ' ', '\u2009': ' ', '\u200B': '',
    '\u00D7': 'x', '\u061F': '?', '\u060C': ',', '\u2212': '-' };
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/[\u2010-\u2015\u2018-\u201F\u00AB\u00BB\u2026\u00A0\u202F\u2009\u200B\u00D7\u061F\u060C\u2212]/g, function (c) { return PUNCT[c] != null ? PUNCT[c] : c; })
      .replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
      .replace(/[^\x00-\xFF]/g, '?');
  }
  function num(n) { return (Math.round((Number(n) || 0) * 100) / 100).toFixed(2); }
  /* لغة الوثيقة : الفاصلة العشرية كتتبع لغة الفاتورة (fr/ar: 1 234,56 — en: 1,234.56) */
  var DOC_LANG = 'fr';
  function dsep() { return DOC_LANG === 'en' ? { d: '.', g: ',' } : { d: ',', g: ' ' }; }
  function groupThousands(intPart) { return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, dsep().g); }
  function money(n, cur) {
    var v = Math.round((Number(n) || 0) * 100) / 100;
    var neg = v < 0;
    var parts = Math.abs(v).toFixed(2).split('.');
    var s = groupThousands(parts[0]) + dsep().d + parts[1];
    return (neg ? '-' : '') + s + ' ' + (cur || 'DH');
  }
  /* مبلغ طويل : كنصغرو حتى يدخل فالخانة بدل ما نتركو يتراكب */
  function fitSize(txt, maxW, base) {
    var s = base;
    while (s > 5.5 && tw(txt, s) > maxW) s -= 0.4;
    return s;
  }
  /* الكمية : نفس الفاصلة، بلا صفرين زايدين */
  function qtyFmt(q) {
    var n = Number(q);
    if (q === '' || q == null || !isFinite(n)) return String(q == null ? '' : q);
    var s = String(Math.round(n * 1000) / 1000);
    var parts = s.split('.');
    return groupThousands(parts[0]) + (parts.length > 1 ? dsep().d + parts[1] : '');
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

  /* ---------- segments bidi (arabe / latin) ---------- */
  function segments(s) {
    var out = [], i, cp, cls, cur = null;
    function kind(c) {
      if (isAr(c)) return 'ar';
      if ((c >= 0x30 && c <= 0x39) || (c >= 0x41 && c <= 0x5A) || (c >= 0x61 && c <= 0x7A) ||
        (c >= 0xC0 && c <= 0x24F)) return 'ltr';
      return 'n';
    }
    for (i = 0; i < s.length; i++) {
      cp = s.charCodeAt(i);
      cls = kind(cp);
      if (cls === 'n') cls = cur ? cur.k : 'ltr';
      if (cur && cur.k === cls) cur.t += s.charAt(i);
      else { cur = { k: cls, t: s.charAt(i) }; out.push(cur); }
    }
    /* premier caractère fort */
    var rtl = false;
    for (i = 0; i < out.length; i++) if (out[i].k === 'ar') { rtl = true; break; } else if (out[i].k === 'ltr') break;
    if (rtl) out.reverse();
    var res = [];
    for (i = 0; i < out.length; i++) {
      if (out[i].k === 'ar') res.push({ f: 'F3', t: out[i].t, cps: shapeAr(out[i].t) });
      else {
        var cps = [];
        for (var j = 0; j < out[i].t.length; j++) cps.push(out[i].t.charCodeAt(j));
        res.push({ f: 'F1', cps: cps });
      }
    }
    return res;
  }

  /* clusters logiques (base + diacritiques, ou ligature lam-alef) avec leur forme contextuelle */
  function arClusters(str) {
    var cps = [], i;
    for (i = 0; i < str.length; i++) cps.push(str.charCodeAt(i));
    var items = [];
    for (i = 0; i < cps.length; i++) {
      var c = cps[i];
      if (c === 0x200D || c === 0x200C) {
        items.push({ i0: i, i1: i, cp: 0, skip: true });
      } else {
        items.push({ i0: i, i1: i, cp: c });
      }
    }
    var letters = items.filter(function (it) { return !it.skip && !isDiacritic(it.cp); });
    var types = letters.map(function (it) { return it.lig ? 'L' : joinType(it.cp); });
    for (i = 0; i < letters.length; i++) {
      var it = letters[i];
      var pt = i > 0 ? types[i - 1] : null;
      var nt = i < letters.length - 1 ? types[i + 1] : null;
      var prevJoins = (pt === 'D' || pt === 'C');
      var nextJoins = (nt === 'D' || nt === 'R' || nt === 'C' || nt === 'L');
      if (it.lig) { it.cp = prevJoins ? it.cp : it.cp - 1; continue; }
      var e = (it.cp >= 0x600 && it.cp <= 0x8FF) ? AR_FORMS[it.cp] : null;
      if (!e) continue;
      var t = e[0];
      var canPrev = prevJoins && (t === 'D' || t === 'R' || t === 'C');
      var canNext = nextJoins && (t === 'D' || t === 'C');
      var fi = canPrev && canNext ? 3 : canPrev ? 1 : canNext ? 2 : 0;
      var f = e[1 + fi];
      if (f) it.cp = f;
    }
    return items.filter(function (it) { return !it.skip; });
  }

  /* positions réelles des caractères d'un run, mesurées par le navigateur (façonnage natif) */
  var M_SPAN = null;
  function measureChars(str, size, fam) {
    if (typeof document === 'undefined' || !document.body || !document.createRange) return null;
    if (!M_SPAN) {
      M_SPAN = document.createElement('span');
      M_SPAN.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;white-space:pre;';
      document.body.appendChild(M_SPAN);
    }
    var sp = M_SPAN;
    sp.style.font = size + 'px ' + (fam || 'DPArabic');
    sp.style.direction = 'rtl';
    sp.textContent = str;
    var node = sp.firstChild;
    if (!node) return null;
    var range = document.createRange(), out = [], i, r;
    for (i = 0; i < str.length; i++) {
      range.setStart(node, i); range.setEnd(node, i + 1);
      r = range.getBoundingClientRect();
      out.push({ x: r.left, w: r.width });
    }
    return out;
  }

  /* ---- construction du document ---- */
  function Doc() { this.pages = []; this.cur = null; this.arGids = {}; this.arGidsB = {}; this.arUni = {}; this.arUniB = {}; this.foot = null; }
  Doc.prototype.newPage = function () {
    this.cur = { ops: [], y: 0 };
    this.pages.push(this.cur);
    this.cur.y = A4.h - 46;
  };
  Doc.prototype.text = function (s, x, y, size, bold) {
    s = String(s == null ? '' : s);
    if (hasAr(s) && AR) {
      var useB = !!(bold && ARB);
      var AF = useB ? ARB : AR;
      var AFN = useB ? 'F4' : 'F3';
      var AFF = useB ? 'DPArabicB' : 'DPArabic';
      var asz = size * AR_SIZE;
      var gset = useB ? this.arGidsB : this.arGids;
      var uni = useB ? this.arUniB : this.arUni;
      var segs = segments(s), cx = x, i, j, hexs;
      for (i = 0; i < segs.length; i++) {
        var seg = segs[i];
        if (!seg.cps.length) continue;
        if (seg.f === 'F3') {
          var clusters = arClusters(seg.t);
          var meas = measureChars(seg.t, asz, AFF);
          var op, k, gid;
          var tr = (bold && !useB) ? '2 Tr 0.35 w ' : '0 Tr ';
          if (meas && clusters.length) {
            /* bornes visuelles du run */
            var minL = Infinity, maxR = -Infinity;
            for (k = 0; k < clusters.length; k++) {
              var cl = clusters[k];
              for (j = cl.i0; j <= cl.i1 && j < meas.length; j++) {
                if (meas[j].x < minL) minL = meas[j].x;
                if (meas[j].x + meas[j].w > maxR) maxR = meas[j].x + meas[j].w;
              }
            }
            for (k = 0; k < clusters.length; k++) {
              var c2 = clusters[k];
              gid = AF.gid(c2.cp);
              var px = cx + (meas[c2.i0].x - minL);
              if (!gid) {
                /* glyphe absent de la police arabe : repli Helvetica */
                this.cur.ops.push('BT /F1 ' + size + ' Tf 0 Tr ' + px.toFixed(2) + ' ' + y.toFixed(2) + ' Td (' + esc(String.fromCharCode(c2.cp)) + ') Tj ET');
                continue;
              }
              gset[gid] = 1;
              uni[gid] = uniFor(c2.cp);
              this.cur.ops.push('BT /' + AFN + ' ' + asz.toFixed(2) + ' Tf ' + tr + '1 0 0 1 ' + px.toFixed(2) + ' ' + y.toFixed(2) + ' Tm <' + ('0000' + gid.toString(16)).slice(-4) + '> Tj ET');
            }
            cx += (maxR - minL);
            x = cx;
          } else {
            /* repli (node) : avances de la police */
            hexs = '';
            for (j = 0; j < seg.cps.length; j++) {
              gid = AF.gid(seg.cps[j]);
              if (!gid) {
                this.cur.ops.push('BT /F1 ' + size + ' Tf 0 Tr ' + cx.toFixed(2) + ' ' + y.toFixed(2) + ' Td (' + esc(String.fromCharCode(seg.cps[j])) + ') Tj ET');
                cx += tw(String.fromCharCode(seg.cps[j]), size);
                continue;
              }
              gset[gid] = 1;
              uni[gid] = uniFor(seg.cps[j]);
              hexs += ('0000' + gid.toString(16)).slice(-4);
              cx += AF.adv1000(gid) * asz / 1000;
            }
            if (hexs) this.cur.ops.push('BT /' + AFN + ' ' + asz.toFixed(2) + ' Tf ' + tr + x.toFixed(2) + ' ' + y.toFixed(2) + ' Td <' + hexs + '> Tj ET');
            x = cx;
          }
        } else {
          var str = '';
          for (j = 0; j < seg.cps.length; j++) str += String.fromCharCode(seg.cps[j]);
          this.cur.ops.push('BT /F1 ' + size + ' Tf 0 Tr ' + cx.toFixed(2) + ' ' + y.toFixed(2) + ' Td (' + esc(str) + ') Tj ET');
          cx += tw(str, size);
          x = cx;
        }
      }
      this.lastX = x;
      return;
    }
    this.cur.ops.push('BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' Td (' + esc(s) + ') Tj ET');
    this.lastX = x + tw(s, size);
  };
  var _measDoc = null;
  function measureW(s, size, bold) {
    try {
      if (!_measDoc) { _measDoc = new Doc(); _measDoc.newPage(); }
      _measDoc.cur.ops.length = 0;
      _measDoc.lastX = null;
      _measDoc.text(s, 0, 100, size, bold);
      var w = _measDoc.lastX;
      if (isFinite(w) && w > 0) return w;
    } catch (e) { }
    return tw(s, size);
  }
  Doc.prototype.textRight = function (s, xRight, y, size, bold) {
    this.text(s, xRight - measureW(s, size, bold), y, size, bold);
  };
  Doc.prototype.line = function (x1, y1, x2, y2, w) {
    this.cur.ops.push((w || 0.6) + ' w ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' m ' + x2.toFixed(2) + ' ' + y2.toFixed(2) + ' l S');
  };
  Doc.prototype.rect = function (x, y, w, h, gray) {
    this.cur.ops.push((gray == null ? 0.94 : gray) + ' g ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re f 0 g');
  };

  Doc.prototype.build = function () {
    var self = this;
    function enc(s) {
      var b = new Uint8Array(s.length), i;
      for (i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xFF;
      return b;
    }
    var objs = {}, next = 1;
    var catId = next++, pagesId = next++, f1 = next++, f2 = next++;
    var arIds = null, arIdsB = null;
    if (AR && Object.keys(this.arGids).length) {
      arIds = { file: next++, desc: next++, cid: next++, type0: next++, uni: next++ };
    }
    if (ARB && Object.keys(this.arGidsB).length) {
      arIdsB = { file: next++, desc: next++, cid: next++, type0: next++, uni: next++ };
    }
    var pageIds = [], contentIds = [], i;
    for (i = 0; i < this.pages.length; i++) { pageIds.push(next++); contentIds.push(next++); }
    var fontRes = '/F1 ' + f1 + ' 0 R /F2 ' + f2 + ' 0 R' + (arIds ? ' /F3 ' + arIds.type0 + ' 0 R' : '') + (arIdsB ? ' /F4 ' + arIdsB.type0 + ' 0 R' : '');

    objs[catId] = enc('<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>');
    objs[pagesId] = enc('<< /Type /Pages /Count ' + this.pages.length + ' /Kids [' + pageIds.map(function (id) { return id + ' 0 R'; }).join(' ') + '] >>');
    objs[f1] = enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    objs[f2] = enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    function toUniCMap(uniMap, gids) {
      var entries = gids.filter(function (g) { return uniMap[g] && uniMap[g].length; });
      var out = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n' +
        '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n' +
        '/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n' +
        '1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
      var i, j;
      for (i = 0; i < entries.length; i += 100) {
        var part = entries.slice(i, i + 100);
        out += part.length + ' beginbfchar\n';
        for (j = 0; j < part.length; j++) {
          var g = part[j], hex = '', u = uniMap[g];
          for (var q = 0; q < u.length; q++) hex += ('0000' + u[q].toString(16)).slice(-4);
          out += '<' + ('0000' + g.toString(16)).slice(-4) + '> <' + hex + '>\n';
        }
        out += 'endbfchar\n';
      }
      out += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';
      return out;
    }
    function emitArabicFont(F, ids, gset, baseName, uniMap) {
      var gids = Object.keys(gset).map(Number).sort(function (a, b) { return a - b; });
      var cmapStr = toUniCMap(uniMap || {}, gids);
      objs[ids.uni] = enc('<< /Length ' + cmapStr.length + ' >>\nstream\n' + cmapStr + '\nendstream');
      var wparts = [], k = 0;
      while (k < gids.length) {
        var start = gids[k], run = [start];
        while (k + 1 < gids.length && gids[k + 1] === gids[k] + 1) { k++; run.push(gids[k]); }
        wparts.push(run[0] + ' [' + run.map(function (g) { return (Math.round(F.adv1000(g) * 100) / 100); }).join(' ') + ']');
        k++;
      }
      var k1000 = 1000 / F.unitsPerEm;
      var fb = F.bbox.map(function (v) { return Math.round(v * k1000); });
      objs[ids.file] = null; /* flux binaire rempli plus bas */
      objs[ids.desc] = enc('<< /Type /FontDescriptor /FontName /' + baseName + ' /Flags 4 /FontBBox [' + fb.join(' ') + '] ' +
        '/ItalicAngle 0 /Ascent ' + Math.round(F.asc * k1000) + ' /Descent ' + Math.round(F.desc * k1000) +
        ' /CapHeight ' + Math.round((F.capHeight || F.asc) * k1000) + ' /StemV 80 /FontFile2 ' + ids.file + ' 0 R >>');
      objs[ids.cid] = enc('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /' + baseName + ' ' +
        '/CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> ' +
        '/FontDescriptor ' + ids.desc + ' 0 R /DW 1000 /W [' + wparts.join(' ') + '] >>');
      objs[ids.type0] = enc('<< /Type /Font /Subtype /Type0 /BaseFont /' + baseName + ' /Encoding /Identity-H /ToUnicode ' + ids.uni + ' 0 R /DescendantFonts [' + ids.cid + ' 0 R] >>');
    }
    if (arIds) emitArabicFont(AR, arIds, this.arGids, 'NotoSansArabic', this.arUni);
    if (arIdsB) emitArabicFont(ARB, arIdsB, this.arGidsB, 'NotoSansArabicSemiBold', this.arUniB);

    for (i = 0; i < this.pages.length; i++) {
      var ops = this.pages[i].ops.slice();
      if (this.foot) {
        var t = typeof this.foot === 'function' ? this.foot(i + 1, this.pages.length) : this.foot;
        ops = ops.concat(t);
      }
      var stream = ops.join('\n');
      objs[pageIds[i]] = enc('<< /Type /Page /Parent ' + pagesId + ' 0 R /MediaBox [0 0 ' + A4.w + ' ' + A4.h +
        '] /Resources << /Font << ' + fontRes + ' >> >> /Contents ' + contentIds[i] + ' 0 R >>');
      objs[contentIds[i]] = enc('<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream');
    }

    /* écriture binaire */
    var chunks = [], offsets = {}, pos = 0;
    function emit(bytes) { chunks.push(bytes); pos += bytes.length; }
    emit(enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
    var maxId = next - 1;
    for (var id = 1; id <= maxId; id++) {
      offsets[id] = pos;
      emit(enc(id + ' 0 obj\n'));
      if (objs[id] == null) {
        /* flux de la police */
        var fontBytes = (arIdsB && id === arIdsB.file) ? ARB.bytes : AR.bytes;
        emit(enc('<< /Length ' + fontBytes.length + ' /Length1 ' + fontBytes.length + ' >>\nstream\n'));
        emit(fontBytes);
        emit(enc('\nendstream'));
      } else {
        emit(objs[id]);
      }
      emit(enc('\nendobj\n'));
    }
    var xrefPos = pos;
    var xref = 'xref\n0 ' + (maxId + 1) + '\n0000000000 65535 f \n';
    for (id = 1; id <= maxId; id++) xref += ('0000000000' + offsets[id]).slice(-10) + ' 00000 n \n';
    var trailer = 'trailer\n<< /Size ' + (maxId + 1) + ' /Root ' + catId + ' 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';
    emit(enc(xref + trailer));
    var total = 0, j;
    for (j = 0; j < chunks.length; j++) total += chunks[j].length;
    var out = new Uint8Array(total), off = 0;
    for (j = 0; j < chunks.length; j++) { out.set(chunks[j], off); off += chunks[j].length; }
    return out;
  };

  /* ---- mise en page d'un devis ---- */
  function quotePdf(d) {
    var L = d.labels || {};
    var cur = d.currency || 'DH';
    DOC_LANG = (d && d.lang) || 'fr';
    var RTL = DOC_LANG === 'ar';
    var doc = new Doc();
    doc.newPage();
    var m = 42, right = A4.w - m, y = A4.h - 46;
    var co = d.company || {};
    /* interligne : une ligne arabe a besoin de plus d'air (hampe + descendantes) */
    function step(txt, base) { return base + (hasAr(txt) ? 6 : 0); }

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
      y2 -= step(s, 11);
    });

    /* bloc document */
    doc.text(clip((L.quote || 'DEVIS') + ' ' + (d.number || ''), 13, 190), right - 190, y, 13, true);
    if (RTL) {
      /* arabe : libellé collé aux deux-points à droite, valeur à sa gauche (mesure du moteur) */
      var rp = function (lab, val, yy, sz) {
        var t = lab + ':';
        doc.textRight(t, right, yy, sz);
        if (val) doc.textRight(String(val), right - measureW(t, sz, false) - 8, yy, sz);
      };
      rp(L.date || 'Date', d.date || '', y - 15, 8.5);
      if (d.validUntil) rp(L.valid || 'Valable jusqu\'au', d.validUntil, y - 27, 8.5);
    } else {
      doc.textRight((L.date || 'Date') + ' : ' + (d.date || ''), right, y - 15, 8.5);
      if (d.validUntil) doc.textRight((L.valid || 'Valable jusqu\'au') + ' : ' + d.validUntil, right, y - 27, 8.5);
    }
    if (d.status) doc.textRight(d.status, right, y - 39, 8.5);
    if (d.ref) doc.textRight(d.ref, right, y - 51, 8.5);

    y = Math.min(y2, y - (d.ref ? 70 : 58)) - 10;
    doc.line(m, y + 8, right, y + 8, 0.8);
    y -= 6;

    /* client */
    var cl = d.client || {};
    var clLines = [];
    if (cl.company || cl.name) clLines.push({ t: cl.company || cl.name, sz: 10.5, bold: true });
    if (cl.company && cl.name) clLines.push({ t: cl.name, sz: 9.5 });
    [cl.address || cl.billing, cl.city, cl.phone, cl.email].forEach(function (v) {
      if (v) clLines.push({ t: v, sz: 9 });
    });
    var prevTxt = L.client || 'Client';
    if (RTL) doc.textRight(clip(prevTxt, 8, 200), right, y, 8); else doc.text(clip(prevTxt, 8, 200), m, y, 8);
    clLines.forEach(function (ln) {
      y -= step(prevTxt, 12);
      if (RTL) doc.textRight(clip(ln.t, ln.sz, 260), right, y, ln.sz, ln.bold); else doc.text(clip(ln.t, ln.sz, 260), m, y, ln.sz, ln.bold);
      prevTxt = ln.t;
    });
    if (d.project) {
      y -= step(prevTxt, 13);
      if (RTL) {
        var lab2 = (L.project || 'Projet') + ':';
        doc.textRight(lab2, right, y, 9);
        doc.textRight(clip(d.project, 9, 400 - measureW(lab2, 9, false)), right - measureW(lab2, 9, false) - 8, y, 9);
      } else {
        doc.text(clip((L.project || 'Projet') + ' : ' + d.project, 9, 400), m, y, 9);
      }
      prevTxt = d.project;
    }

    /* tableau */
    y -= 22;
    var cols = { des: m, qty: 360, unit: 395, pu: 450, tot: right };
    /* colonnes explicites en arabe : total à gauche, puis PU, unité, quantité, description à droite */
    var rc = { tot: m, pu: m + 110, unit: m + 205, qty: m + 305, des: right - 4, desW: (right - 4) - (m + 315) };
    function header() {
      doc.rect(m, y - 6, right - m, 17, 0.92);
      if (RTL) {
        doc.text(L.total || 'Total HT', rc.tot, y, 8.5, true);
        doc.text(L.unitPrice || 'P.U. HT', rc.pu, y, 8.5, true);
        doc.text(L.unit || 'Unité', rc.unit, y, 8.5, true);
        doc.textRight(L.qty || 'Qté', rc.qty, y, 8.5, true);
        doc.textRight(L.designation || 'Désignation', rc.des, y, 8.5, true);
      } else {
        doc.text(L.designation || 'Désignation', cols.des + 4, y, 8.5, true);
        doc.textRight(L.qty || 'Qté', cols.qty + 26, y, 8.5, true);
        doc.text(L.unit || 'Unité', cols.unit, y, 8.5, true);
        doc.textRight(L.unitPrice || 'P.U. HT', cols.pu + 38, y, 8.5, true);
        doc.textRight(L.total || 'Total HT', cols.tot, y, 8.5, true);
      }
      y -= 18;
    }
    header();
    var sections = d.sections || [];
    sections.forEach(function (sec) {
      if (sec.title) {
        if (y < 110) { doc.newPage(); y = A4.h - 60; header(); }
        if (RTL) doc.textRight(clip(sec.title, 9.5, 300), right, y, 9.5, true); else doc.text(clip(sec.title, 9.5, 300), m, y, 9.5, true);
        y -= step(sec.title, 14);
      }
      (sec.items || []).forEach(function (it) {
        if (y < 90) { doc.newPage(); y = A4.h - 60; header(); }
        var descW = RTL ? rc.desW : (cols.qty - cols.des - 8);
        var desc = wrap(it.desc || '', 9, descW);
        var puTxt = money(it.unitPrice, cur), totTxt = money(it.total, cur);
        if (RTL) {
          doc.textRight(clip(desc[0] || '', 9, descW), rc.des, y, 9);
          doc.textRight(qtyFmt(it.qty), rc.qty, y, 9);
          doc.text(String(it.unit || '').replace(/\s*م²|\s*²م/g, ' متر مربع'), rc.unit, y, 8.5);
          doc.text(puTxt, rc.pu, y, fitSize(puTxt, rc.unit - rc.pu - 6, 9));
          doc.text(totTxt, rc.tot, y, fitSize(totTxt, rc.pu - rc.tot - 6, 9));
        } else {
          doc.text(clip(desc[0] || '', 9, descW), cols.des + 4, y, 9);
          doc.textRight(qtyFmt(it.qty), cols.qty + 26, y, 9);
          doc.text(String(it.unit || ''), cols.unit, y, 9);
          doc.textRight(puTxt, cols.pu + 38, y, fitSize(puTxt, cols.pu + 38 - (cols.unit + 2), 9));
          doc.textRight(totTxt, cols.tot, y, fitSize(totTxt, cols.tot - (cols.pu + 38) - 4, 9));
        }
        y -= step(desc[0] || '', 12);
        for (var i = 1; i < desc.length; i++) {
          if (RTL) doc.textRight(clip(desc[i], 8.5, descW), rc.des, y, 8.5); else doc.text(clip(desc[i], 8.5, descW), cols.des + 4, y, 8.5);
          y -= step(desc[i], 11);
        }
      });
    });
    doc.line(m, y + 4, right, y + 4, 0.6);

    /* totaux */
    y -= 8;
    var sg = d.negate ? '-' : '';
    var rows = [
      d.totals.transport > 0 ? [L.transport || 'Transport', sg + money(d.totals.transport, cur)] : null,
      d.totals.other > 0 ? [L.other || 'Frais divers', sg + money(d.totals.other, cur)] : null,
      [L.subtotal || 'Sous-total HT', sg + money(d.totals.sellSubtotal, cur)],
      d.totals.discount > 0 ? [L.discount || 'Remise', '-' + money(d.totals.discount, cur)] : null,
      d.totals.discount > 0 ? [L.taxable || 'Total HT', sg + money(d.totals.taxable, cur)] : null,
      d.totals.vatPct ? [(L.vat || 'TVA') + ' ' + d.totals.vatPct + ' %', sg + money(d.totals.vat, cur)] : null,
      [L.totalTTC || 'TOTAL TTC', sg + money(d.totals.totalInclTax, cur)],
      d.totals.depositPct ? [(L.deposit || 'Acompte') + ' ' + d.totals.depositPct + ' %', money(d.totals.deposit, cur)] : null,
      d.totals.depositPct ? [L.balance || 'Solde', money(d.totals.balance, cur)] : null
    ].filter(Boolean);
    rows.forEach(function (r) {
      var strong = (r[0] === (L.totalTTC || 'TOTAL TTC'));
      if (RTL) {
        /* lecture de droite à gauche : libellé à droite, montant à sa gauche */
        doc.textRight(clip(r[0], strong ? 11 : 9.5, 240), right, y, strong ? 11 : 9.5, strong);
        doc.textRight(r[1], right - 190, y, strong ? 11 : 9.5, strong);
      } else {
        doc.text(clip(r[0], strong ? 11 : 9.5, 240), right - 260, y, strong ? 11 : 9.5, strong);
        doc.textRight(r[1], right, y, strong ? 11 : 9.5, strong);
      }
      y -= strong ? 17 : 13;
    });

    /* conditions */
    if (d.terms) {
      y -= 10;
      if (y < 120) { doc.newPage(); y = A4.h - 60; }
      if (RTL) doc.textRight(L.conditions || 'Conditions', right, y, 9, true); else doc.text(L.conditions || 'Conditions', m, y, 9, true);
      y -= 13;
      wrap(d.terms, 8, right - m).forEach(function (ln) {
        if (y < 70) { doc.newPage(); y = A4.h - 60; }
        if (RTL) doc.textRight(clip(ln, 8, right - m), right, y, 8); else doc.text(clip(ln, 8, right - m), m, y, 8);
        y -= step(ln, 10);
      });
    }
    /* pied : banque + page */
    var foot = RTL
      ? [co.bank ? (L.bank || 'البنك') + ' : ' + co.bank : '', co.name || ''].filter(Boolean).join('   ')
      : [co.bank ? (L.bank || 'Banque') + ' : ' + co.bank : '', co.name || ''].filter(Boolean).join('  ·  ');
    if (RTL) foot = co.bank ? (L.bank || 'البنك') + ':' + co.bank : (co.name || '');
    doc.pages.forEach(function (p, i) {
      if (foot) { /* écrit sur la dernière page seulement */ }
    });
    if (foot) {
      doc.line(m, 56, right, 56, 0.5);
      if (RTL) doc.textRight(clip(foot, 7.5, right - m), right, 46, 7.5); else doc.text(clip(foot, 7.5, right - m), m, 46, 7.5);
    }
    doc.textRight('1 / ' + doc.pages.length, right, 30, 7.5);

    return doc.build();
  }

  /* charge la police arabe (une seule fois) ; renvoie une promesse */
  function loadArabic(url, urlBold) {
    if (AR && (!urlBold || ARB)) return Promise.resolve(true);
    if (typeof fetch !== 'function') return Promise.resolve(false);
    return fetch(url, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('font ' + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      AR = parseTTF(buf);
      var chain = Promise.resolve(true);
      try {
        /* document.fonts.check() renvoie true pour une famille inconnue : on enregistre sans condition */
        if (typeof FontFace === 'function' && document.fonts && !AR_FF) {
          AR_FF = new FontFace('DPArabic', buf);
          document.fonts.add(AR_FF);
          chain = AR_FF.load().then(function () { return true; }, function () { return true; });
        }
      } catch (e) {}
      if (!urlBold || typeof fetch !== 'function') return chain;
      return chain.then(function () {
        return fetch(urlBold, { cache: 'force-cache' }).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (bb) {
          if (!bb) return true;
          ARB = parseTTF(bb);
          try {
            if (typeof FontFace === 'function' && document.fonts && !ARB_FF) {
              ARB_FF = new FontFace('DPArabicB', bb);
              document.fonts.add(ARB_FF);
              return ARB_FF.load().then(function () { return true; }, function () { return true; });
            }
          } catch (e) {}
          return true;
        }, function () { return true; });
      });
    }).catch(function () { return false; });
  }
  function setArabic(buf, bufBold) { AR = parseTTF(buf); if (bufBold) ARB = parseTTF(bufBold); return !!AR; }
  function hasArabic() { return !!AR; }

  root.DP_PDF = { quotePdf: quotePdf, money: money, tw: tw, wrap: wrap, loadArabic: loadArabic, setArabic: setArabic, hasArabic: hasArabic, shapeAr: shapeAr };
})(typeof self !== 'undefined' ? self : this);
