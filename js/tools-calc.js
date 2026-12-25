/* DEVIS PRO — calculateurs de chantier (module pur, testable sans navigateur)
   Chaque fonction prend des nombres et rend un objet de résultats en unités de chantier. */
(function (root) {
  'use strict';

  function n(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function round(v, d) { var p = Math.pow(10, d == null ? 2 : d); return Math.round(n(v) * p) / p; }

  var T = {};

  /* surface : longueur × largeur, avec pertes */
  T.surface = function (length, width, wastePct) {
    var net = n(length) * n(width);
    var waste = net * n(wastePct) / 100;
    return { net: round(net), waste: round(waste), gross: round(net + waste) };
  };

  /* peinture : surface, nombre de couches, rendement au litre */
  T.paint = function (area, coats, coverage, potLitres) {
    var litres = n(area) * (n(coats) || 2) / (n(coverage) || 10);
    var pot = n(potLitres) || 15;
    return { litres: round(litres, 1), pots: Math.ceil(litres / pot), potLitres: pot };
  };

  /* carrelage : surface, format de carreau en cm, pertes, carreaux par boîte */
  T.tiles = function (area, tileLengthCm, tileWidthCm, wastePct, perBox) {
    var tile = (n(tileLengthCm) / 100) * (n(tileWidthCm) / 100);
    if (tile <= 0) return { tileArea: 0, tilesNet: 0, tilesGross: 0, boxes: 0, areaGross: 0 };
    var net = n(area);
    var gross = net * (1 + n(wastePct) / 100);
    var tilesNet = Math.ceil(net / tile);
    var tilesGross = Math.ceil(gross / tile);
    var box = n(perBox) || 4;
    return { tileArea: round(tile, 4), tilesNet: tilesNet, tilesGross: tilesGross, boxes: Math.ceil(tilesGross / box), areaGross: round(gross) };
  };

  /* béton : longueur × largeur × épaisseur (cm), dosage en kg/m³ */
  T.concrete = function (length, width, thicknessCm, doseKg, steelKgPerM3) {
    var volume = n(length) * n(width) * (n(thicknessCm) / 100);
    var dose = n(doseKg) || 350;
    var steel = (steelKgPerM3 == null) ? 80 : n(steelKgPerM3);
    return {
      volume: round(volume, 3),
      cementKg: round(volume * dose, 0),
      cementBags: Math.ceil(volume * dose / 50),
      sandM3: round(volume * 0.4, 2),
      gravelM3: round(volume * 0.8, 2),
      steelKg: round(volume * steel, 0)
    };
  };

  /* main-d'œuvre : surface, rendement (m² par jour), tarif journalier */
  T.labour = function (area, perDay, dailyRate) {
    var rate = n(perDay) || 10;
    var days = n(area) / rate;
    return { days: round(days, 1), daysWhole: Math.ceil(days), cost: round(days * n(dailyRate), 0) };
  };

  /* acier seul, à partir d'un volume ou d'une surface de dalle */
  T.steel = function (volumeM3, kgPerM3) {
    return { kg: round(n(volumeM3) * (kgPerM3 == null ? 80 : n(kgPerM3)), 0) };
  };

  root.DPTools = T;
})(typeof window !== 'undefined' ? window : this);
