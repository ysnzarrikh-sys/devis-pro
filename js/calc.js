/* DEVIS PRO — calculs. Pur, testable, sans DOM. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DPCalc = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function r2(n) { return Math.round((num(n) + Number.EPSILON) * 100) / 100; }

  /* ---------- une ligne ---------- */
  function lineTotals(line, defaultMarginPct) {
    var qty = Math.max(0, num(line.qty));
    var mat = num(line.matUnit), lab = num(line.labUnit), eq = num(line.equipUnit), ex = num(line.extraUnit);
    var unitCost = r2(mat + lab + eq + ex);
    var manual = line.sellUnit !== '' && line.sellUnit !== null && line.sellUnit !== undefined;
    var margin = (line.marginPct === '' || line.marginPct === null || line.marginPct === undefined)
      ? num(defaultMarginPct) : num(line.marginPct);
    var sellUnit = manual ? r2(line.sellUnit) : r2(unitCost * (1 + margin / 100));
    var total = r2(qty * sellUnit);
    var cost = r2(qty * unitCost);
    return {
      qty: qty,
      unitCost: unitCost,
      marginPct: margin,
      manualPrice: manual,
      sellUnit: sellUnit,
      total: total,
      cost: cost,
      profit: r2(total - cost),
      material: r2(qty * mat),
      labour: r2(qty * lab),
      equipment: r2(qty * eq),
      additional: r2(qty * ex)
    };
  }

  /* ---------- un devis entier ---------- */
  function quoteTotals(q) {
    q = q || {};
    var t = {
      material: 0, labour: 0, equipment: 0, additional: 0,
      linesCost: 0, lineSell: 0, lineProfit: 0, lines: 0
    };
    (q.sections || []).forEach(function (s) {
      (s.items || []).forEach(function (it) {
        var lt = lineTotals(it, q.marginPct);
        t.material += lt.material; t.labour += lt.labour;
        t.equipment += lt.equipment; t.additional += lt.additional;
        t.linesCost += lt.cost; t.lineSell += lt.total; t.lineProfit += lt.profit;
        t.lines++;
      });
    });
    t.material = r2(t.material); t.labour = r2(t.labour);
    t.equipment = r2(t.equipment); t.additional = r2(t.additional);
    t.linesCost = r2(t.linesCost); t.lineSell = r2(t.lineSell);

    var transport = num(q.transport), other = num(q.otherExpenses);
    t.transport = r2(transport);
    t.other = r2(other);
    t.directCost = r2(t.linesCost + transport + other);

    t.overheadPct = Math.max(0, num(q.overheadPct));
    t.overhead = r2(t.directCost * t.overheadPct / 100);
    t.totalCost = r2(t.directCost + t.overhead);

    /* transport et frais divers sont refacturés au prix coûtant */
    t.sellSubtotal = r2(t.lineSell + transport + other);

    t.discountType = q.discountType === 'pct' ? 'pct' : 'amount';
    var dv = Math.max(0, num(q.discountValue));
    t.discountValue = dv;
    t.discount = r2(t.discountType === 'pct'
      ? t.sellSubtotal * Math.min(dv, 100) / 100
      : Math.min(dv, t.sellSubtotal));
    if (t.discount < 0) t.discount = 0;
    if (t.discount > t.sellSubtotal) t.discount = t.sellSubtotal;

    t.taxable = r2(t.sellSubtotal - t.discount);
    t.vatPct = Math.min(100, Math.max(0, num(q.vatPct)));
    t.vat = r2(t.taxable * t.vatPct / 100);
    t.totalInclTax = r2(t.taxable + t.vat);

    t.depositPct = Math.min(100, Math.max(0, num(q.depositPct)));
    t.deposit = r2(t.totalInclTax * t.depositPct / 100);
    t.balance = r2(t.totalInclTax - t.deposit);

    t.profit = r2(t.taxable - t.totalCost);
    t.markupPct = t.totalCost ? r2(t.profit / t.totalCost * 100) : 0;
    t.marginOnSellPct = t.taxable ? r2(t.profit / t.taxable * 100) : 0;
    return t;
  }

  /* ---------- nombres en lettres ---------- */
  var F1 = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
    'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  var F10 = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

  function frHundreds(n) {
    var out = '', h = Math.floor(n / 100), r = n % 100;
    if (h > 1) out += F1[h] + ' cent' + (r === 0 ? 's' : '');
    else if (h === 1) out += 'cent';
    if (r) {
      if (out) out += ' ';
      if (r < 20) out += F1[r];
      else {
        var d = Math.floor(r / 10), u = r % 10;
        if (d === 7 || d === 9) {
          var rest = 10 + u;
          out += F10[d] + (d === 7 && rest === 11 ? ' et onze' : '-' + F1[rest]);
        } else {
          if (d === 8 && u === 0) out += 'quatre-vingts';
          else out += F10[d] + (u === 1 && d !== 8 ? ' et un' : (u ? '-' + F1[u] : ''));
        }
      }
    }
    return out;
  }
  function frWords(n) {
    n = Math.floor(Math.abs(num(n)));
    if (n === 0) return F1[0];
    var parts = [];
    var scales = [[1e9, 'milliard'], [1e6, 'million'], [1e3, 'mille']];
    scales.forEach(function (s) {
      var v = Math.floor(n / s[0]);
      if (!v) return;
      if (s[0] === 1e3) {
        var hv = frHundreds(v).replace(/(cents|vingts)$/, function (m) { return m.slice(0, -1); });
        parts.push(v === 1 ? 'mille' : hv + ' mille');
      } else {
        parts.push(frHundreds(v) + ' ' + s[1] + (v > 1 ? 's' : ''));
      }
      n = n % s[0];
    });
    if (n) parts.push(frHundreds(n));
    return parts.join(' ');
  }

  var E1 = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var E10 = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function enHundreds(n) {
    var out = '', h = Math.floor(n / 100), r = n % 100;
    if (h) out += E1[h] + ' hundred' + (r ? ' and ' : '');
    if (r) {
      if (r < 20) out += E1[r];
      else out += E10[Math.floor(r / 10)] + (r % 10 ? '-' + E1[r % 10] : '');
    }
    return out;
  }
  function enWords(n) {
    n = Math.floor(Math.abs(num(n)));
    if (n === 0) return E1[0];
    var parts = [];
    [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']].forEach(function (s) {
      var v = Math.floor(n / s[0]);
      if (!v) return;
      parts.push(enHundreds(v) + ' ' + s[1]);
      n = n % s[0];
    });
    if (n) parts.push(enHundreds(n));
    return parts.join(' ');
  }

  var A1 = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  var A10 = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  var A100 = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  function arHundreds(n) {
    var h = Math.floor(n / 100), r = n % 100, out = A100[h];
    if (!r) return out;
    var sub;
    if (r < 10) sub = A1[r];
    else if (r === 10) sub = A10[1];
    else if (r < 20) sub = A1[r - 10] + ' عشر';
    else if (r % 10 === 0) sub = A10[Math.floor(r / 10)];
    else sub = A1[r % 10] + ' و' + A10[Math.floor(r / 10)];
    return out ? out + ' و' + sub : sub;
  }
  function arScale(v, one, two, many) {
    if (v === 1) return one;
    if (v === 2) return two;
    if (v >= 3 && v <= 10) return arHundreds(v) + ' ' + many;
    return arHundreds(v) + ' ' + one;
  }
  function arWords(n) {
    n = Math.floor(Math.abs(num(n)));
    if (n === 0) return 'صفر';
    var parts = [];
    var m = Math.floor(n / 1e6); n = n % 1e6;
    var k = Math.floor(n / 1e3); n = n % 1e3;
    if (m) parts.push(arScale(m, 'مليون', 'مليونان', 'ملايين'));
    if (k) parts.push(arScale(k, 'ألف', 'ألفان', 'آلاف'));
    if (n) parts.push(arHundreds(n));
    return parts.join(' و');
  }

  /* montant en lettres avec devise */
  function amountInWords(amount, lang, currency) {
    var whole = Math.floor(Math.abs(num(amount)));
    var cents = Math.round((Math.abs(num(amount)) - whole) * 100);
    var cur = currency || 'MAD';
    var names = {
      fr: { u: cur === 'MAD' ? 'dirhams' : cur, c: 'centimes', and: 'et' },
      en: { u: cur === 'MAD' ? 'dirhams' : cur, c: 'cents', and: 'and' },
      ar: { u: 'درهماً', c: 'سنتيماً', and: 'و' }
    }[lang] || { u: cur, c: 'centimes', and: 'et' };
    var uName = (whole === 1 && lang !== 'ar') ? names.u.replace(/s$/, '') : names.u;
    var cName = (cents === 1 && lang !== 'ar') ? names.c.replace(/s$/, '') : names.c;
    var w;
    if (lang === 'ar') w = arWords(whole) + ' ' + names.u;
    else if (lang === 'en') w = enWords(whole) + ' ' + uName;
    else w = frWords(whole) + ' ' + uName;
    if (cents) {
      if (lang === 'ar') w += ' و' + arWords(cents) + ' ' + names.c;
      else if (lang === 'en') w += ' ' + names.and + ' ' + enWords(cents) + ' ' + cName;
      else w += ' ' + names.and + ' ' + frWords(cents) + ' ' + cName;
    }
    return w.charAt(0).toUpperCase() + w.slice(1);
  }

  function money(n, lang, currency) {
    var v = r2(n);
    var loc = lang === 'en' ? 'en-US' : 'fr-FR';
    var s = new Intl.NumberFormat(loc, { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(v);
    /* en arabe la police rend l'espace fine insécable presque invisible : espace normal */
    if (lang === 'ar') s = s.replace(/[\u202F\u00A0]/g, ' ');
    return s + ' ' + (currency === 'MAD' || !currency ? 'DH' : currency);
  }

  return {
    num: num, r2: r2, lineTotals: lineTotals, quoteTotals: quoteTotals,
    amountInWords: amountInWords, money: money,
    words: { fr: frWords, en: enWords, ar: arWords }
  };
});


