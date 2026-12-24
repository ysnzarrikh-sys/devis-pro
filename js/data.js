/* DEVIS PRO — données de référence : métiers, unités, bibliothèque de prix indicative, exemples */
(function (root) {
  var D = {};

  D.units = ['m2', 'm3', 'ml', 'm', 'kg', 'u', 'pc', 'h', 'day', 'forfait', 'ens', 'l', 'sac'];
  D.cats = ['prep', 'demo', 'struct', 'plumb', 'elec', 'finish', 'paint', 'clean', 'other'];
  D.templates = ['modern', 'premium', 'classic', 'luxury', 'corporate'];
  D.langs = ['fr', 'ar', 'en'];
  D.currencies = ['MAD', 'EUR', 'USD'];

  D.trades = [
    { id: 'masonry', fr: 'Maçonnerie & construction', ar: 'البناء والأشغال', en: 'Masonry & construction' },
    { id: 'plumbing', fr: 'Plomberie & sanitaire', ar: 'الصنابير والصرف', en: 'Plumbing & sanitary' },
    { id: 'electrical', fr: 'Installations électriques', ar: 'الكهرباء', en: 'Electrical installations' },
    { id: 'painting', fr: 'Peinture & décoration', ar: 'الصباغة والديكور', en: 'Painting & decoration' },
    { id: 'tiling', fr: 'Carrelage & revêtement', ar: 'الزليج والأرضيات', en: 'Tiling & flooring' },
    { id: 'carpentry', fr: 'Menuiserie bois', ar: 'النجارة', en: 'Carpentry & joinery' },
    { id: 'alu', fr: 'Aluminium & PVC', ar: 'الألمنيوم و PVC', en: 'Aluminium & PVC' },
    { id: 'plaster', fr: 'Plâtrerie & faux plafond', ar: 'الجيبس والأسقف', en: 'Plastering & ceilings' },
    { id: 'waterproof', fr: 'Étanchéité & isolation', ar: 'العزل المائي', en: 'Waterproofing & insulation' },
    { id: 'roofing', fr: 'Toiture', ar: 'الأسقف', en: 'Roofing' },
    { id: 'hvac', fr: 'Climatisation & chauffage', ar: 'التكييف والتدفئة', en: 'Air conditioning & heating' },
    { id: 'kitchen', fr: 'Cuisine & salle de bain', ar: 'المطبخ والحمام', en: 'Kitchen & bathroom' },
    { id: 'renovation', fr: 'Rénovation générale', ar: 'الترميم الشامل', en: 'General renovation' },
    { id: 'landscaping', fr: 'Espaces verts', ar: 'الحدائق', en: 'Landscaping' },
    { id: 'cleaning', fr: 'Nettoyage & maintenance', ar: 'التنظيف والصيانة', en: 'Cleaning & maintenance' },
    { id: 'welding', fr: 'Soudure & métallerie', ar: 'الحدادة', en: 'Welding & metalwork' }
  ];

  /* Bibliothèque de prix INDICATIVE — Casablanca, décembre 2026, en DH HT.
     Ce sont des ordres de grandeur à corriger avec les prix réels du fournisseur.
     mat = prix matériau / unité ; lab = main-d'œuvre / unité. */
  D.prices = [
    { trade: 'masonry', cat: 'struct', fr: 'Béton dosé 350 kg/m³ (fourni et mis en œuvre)', ar: 'خرسانة 350 كلغ/م³ (مواد وتنفيذ)', en: 'Concrete 350 kg/m³ (supply and place)', unit: 'm3', mat: 780, lab: 320 },
    { trade: 'masonry', cat: 'struct', fr: 'Maçonnerie en agglos 20 cm', ar: 'بناء بالطوب 20 سم', en: 'Block wall 20 cm', unit: 'm2', mat: 95, lab: 70 },
    { trade: 'masonry', cat: 'struct', fr: 'Maçonnerie en agglos 10 cm (cloison)', ar: 'بناء بالطوب 10 سم (قاطع)', en: 'Block wall 10 cm (partition)', unit: 'm2', mat: 62, lab: 55 },
    { trade: 'masonry', cat: 'prep', fr: 'Ciment CPJ 45 (sac 50 kg)', ar: 'أسمنت CPJ 45 (كيس 50 كلغ)', en: 'Cement CPJ 45 (50 kg bag)', unit: 'sac', mat: 78, lab: 0 },
    { trade: 'masonry', cat: 'prep', fr: 'Sable de carrière (m³ livré)', ar: 'رمل المقالع (م³ مع النقل)', en: 'Quarry sand (m³ delivered)', unit: 'm3', mat: 180, lab: 0 },
    { trade: 'masonry', cat: 'prep', fr: 'Gravier 15/25 (m³ livré)', ar: 'حصى 15/25 (م³ مع النقل)', en: 'Gravel 15/25 (m³ delivered)', unit: 'm3', mat: 210, lab: 0 },
    { trade: 'masonry', cat: 'struct', fr: 'Acier à béton haute adhérence (kg)', ar: 'حديد التسليح (كلغ)', en: 'Rebar (kg)', unit: 'kg', mat: 11.5, lab: 2.5 },
    { trade: 'masonry', cat: 'demo', fr: 'Démolition de cloison + évacuation', ar: 'هدم قاطع + إزالة الأنقاض', en: 'Partition demolition + removal', unit: 'm2', mat: 0, lab: 75 },
    { trade: 'masonry', cat: 'struct', fr: 'Dalle hourdie (16+4)', ar: 'سقف خرساني (16+4)', en: 'Beam-and-block slab (16+4)', unit: 'm2', mat: 235, lab: 130 },

    { trade: 'plumbing', cat: 'plumb', fr: 'Alimentation PPR 20 mm (ml posé)', ar: 'تزويد بالماء PPR 20 مم (م.ط مركب)', en: 'PPR water pipe 20 mm (installed)', unit: 'ml', mat: 28, lab: 45 },
    { trade: 'plumbing', cat: 'plumb', fr: 'Évacuation PVC 100 mm (ml posé)', ar: 'تصريف PVC 100 مم (م.ط مركب)', en: 'PVC drain 100 mm (installed)', unit: 'ml', mat: 42, lab: 55 },
    { trade: 'plumbing', cat: 'plumb', fr: 'Receveur de douche 80x80 + bonde', ar: 'قاعدة دوش 80x80 + مصرف', en: 'Shower tray 80x80 + drain', unit: 'u', mat: 520, lab: 250 },
    { trade: 'plumbing', cat: 'plumb', fr: 'WC complet (cuvette + réservoir + pose)', ar: 'مرحاض كامل (مع التركيب)', en: 'WC set (supply and fit)', unit: 'u', mat: 780, lab: 300 },
    { trade: 'plumbing', cat: 'plumb', fr: 'Lavabo + colonne + robinetterie', ar: 'مغسلة + عمود + صنبور', en: 'Washbasin + pedestal + tap', unit: 'u', mat: 950, lab: 320 },
    { trade: 'plumbing', cat: 'plumb', fr: 'Chauffe-eau électrique 50 L posé', ar: 'سخان ماء كهربائي 50 ل (مركب)', en: 'Electric water heater 50 L (fitted)', unit: 'u', mat: 1150, lab: 250 },
    { trade: 'plumbing', cat: 'plumb', fr: 'Robinet mitigeur lavabo (fourni posé)', ar: 'صنبور خلاط (مواد وتركيب)', en: 'Mixer tap (supply and fit)', unit: 'u', mat: 320, lab: 120 },

    { trade: 'electrical', cat: 'elec', fr: 'Point lumineux complet (câblage + appareillage)', ar: 'نقطة ضوء كاملة (أسلاك + أجهزة)', en: 'Light point complete (wiring + fitting)', unit: 'u', mat: 145, lab: 110 },
    { trade: 'electrical', cat: 'elec', fr: 'Prise 16 A avec terre', ar: 'مأخذ 16 أمبير مع الأرضي', en: 'Socket 16 A with earth', unit: 'u', mat: 95, lab: 90 },
    { trade: 'electrical', cat: 'elec', fr: 'Tableau électrique 24 modules équipé', ar: 'لوحة كهربائية 24 وحدة مجهزة', en: 'Consumer unit 24 ways, fitted', unit: 'u', mat: 1650, lab: 650 },
    { trade: 'electrical', cat: 'elec', fr: 'Câble 3G2.5 mm² (ml)', ar: 'كابل 3G2.5 (م.ط)', en: 'Cable 3G2.5 mm² (per m)', unit: 'ml', mat: 17, lab: 9 },
    { trade: 'electrical', cat: 'elec', fr: 'Gaine ICTA 20 mm (ml)', ar: 'قناة ICTA 20 مم (م.ط)', en: 'Conduit 20 mm (per m)', unit: 'ml', mat: 4.5, lab: 5 },
    { trade: 'electrical', cat: 'elec', fr: 'Spot LED encastré (fourni posé)', ar: 'سبوت LED مدمج (مواد وتركيب)', en: 'Recessed LED spot (supply and fit)', unit: 'u', mat: 85, lab: 45 },

    { trade: 'painting', cat: 'paint', fr: 'Peinture acrylique 2 couches sur mur', ar: 'صباغة أكريليك طبقتين على الحائط', en: 'Acrylic paint, 2 coats on wall', unit: 'm2', mat: 16, lab: 22 },
    { trade: 'painting', cat: 'paint', fr: 'Peinture plafond (2 couches)', ar: 'صباغة السقف (طبقتين)', en: 'Ceiling paint (2 coats)', unit: 'm2', mat: 14, lab: 26 },
    { trade: 'painting', cat: 'prep', fr: 'Enduit de rebouchage et ponçage', ar: 'معجون وترميم وصنفرة', en: 'Filler and sanding', unit: 'm2', mat: 7, lab: 18 },
    { trade: 'painting', cat: 'paint', fr: 'Peinture façade extérieure (2 couches)', ar: 'صباغة الواجهة الخارجية (طبقتين)', en: 'Exterior facade paint (2 coats)', unit: 'm2', mat: 22, lab: 30 },
    { trade: 'painting', cat: 'paint', fr: 'Pot de peinture acrylique 20 L', ar: 'برميل صباغة أكريليك 20 ل', en: 'Acrylic paint tub 20 L', unit: 'u', mat: 720, lab: 0 },

    { trade: 'tiling', cat: 'finish', fr: 'Pose carrelage mural 30x60 (collé)', ar: 'تركيب زليج الحائط 30x60', en: 'Wall tiling 30x60 (adhesive)', unit: 'm2', mat: 120, lab: 90 },
    { trade: 'tiling', cat: 'finish', fr: 'Pose carrelage sol 60x60', ar: 'تركيب زليج الأرضية 60x60', en: 'Floor tiling 60x60', unit: 'm2', mat: 135, lab: 85 },
    { trade: 'tiling', cat: 'prep', fr: 'Ragréage / chape de nivellement 3 cm', ar: 'طبقة تسوية 3 سم', en: 'Levelling screed 3 cm', unit: 'm2', mat: 55, lab: 45 },
    { trade: 'tiling', cat: 'finish', fr: 'Plinthes (ml posé)', ar: 'إزار (م.ط مركب)', en: 'Skirting (per m fitted)', unit: 'ml', mat: 32, lab: 25 },
    { trade: 'tiling', cat: 'finish', fr: 'Colle carrelage 25 kg', ar: 'لاصق الزليج 25 كلغ', en: 'Tile adhesive 25 kg', unit: 'sac', mat: 85, lab: 0 },

    { trade: 'plaster', cat: 'finish', fr: 'Faux plafond en placo (m² posé, jointoyé)', ar: 'سقف جيبس (م² مركب ومشطوب)', en: 'Gypsum ceiling (per m², taped)', unit: 'm2', mat: 78, lab: 95 },
    { trade: 'plaster', cat: 'finish', fr: 'Enduit plâtre sur mur (m²)', ar: 'جيبس على الحائط (م²)', en: 'Gypsum plaster on wall (m²)', unit: 'm2', mat: 24, lab: 45 },
    { trade: 'plaster', cat: 'finish', fr: 'Corniche / gorge lumineuse (ml)', ar: 'كورنيش / مجرى الضوء (م.ط)', en: 'Cornice / light cove (per m)', unit: 'ml', mat: 45, lab: 65 },

    { trade: 'waterproof', cat: 'prep', fr: 'Étanchéité liquide salle de bain (2 couches)', ar: 'عزل سائل للحمام (طبقتين)', en: 'Liquid waterproofing bathroom (2 coats)', unit: 'm2', mat: 48, lab: 40 },
    { trade: 'waterproof', cat: 'prep', fr: 'Étanchéité toiture terrasse (bicouche)', ar: 'عزل السطح (طبقتين)', en: 'Flat roof waterproofing (2 layers)', unit: 'm2', mat: 95, lab: 55 },

    { trade: 'hvac', cat: 'other', fr: 'Split 12 000 BTU (fourni posé)', ar: 'سبليت 12000 BTU (مواد وتركيب)', en: 'Split unit 12,000 BTU (supply and fit)', unit: 'u', mat: 4200, lab: 700 },
    { trade: 'hvac', cat: 'other', fr: 'Split 18 000 BTU (fourni posé)', ar: 'سبليت 18000 BTU (مواد وتركيب)', en: 'Split unit 18,000 BTU (supply and fit)', unit: 'u', mat: 5600, lab: 800 },

    { trade: 'alu', cat: 'finish', fr: 'Fenêtre aluminium 120x120 (vitrage 4 mm)', ar: 'نافذة ألمنيوم 120x120 (زجاج 4 مم)', en: 'Aluminium window 120x120 (4 mm glass)', unit: 'u', mat: 1450, lab: 250 },
    { trade: 'carpentry', cat: 'finish', fr: 'Porte intérieure bois + bâti (posée)', ar: 'باب خشبي داخلي + إطار (مركب)', en: 'Interior wooden door + frame (fitted)', unit: 'u', mat: 1250, lab: 350 },
    { trade: 'welding', cat: 'struct', fr: 'Garde-corps métallique (ml posé, peint)', ar: 'درابزين معدني (م.ط مركب ومصبوغ)', en: 'Metal railing (per m, fitted and painted)', unit: 'ml', mat: 380, lab: 220 },

    { trade: 'cleaning', cat: 'clean', fr: 'Nettoyage fin de chantier (m²)', ar: 'تنظيف نهاية الورش (م²)', en: 'Post-build cleaning (per m²)', unit: 'm2', mat: 3, lab: 12 },
    { trade: 'landscaping', cat: 'other', fr: 'Gazon en plaques (m² posé)', ar: 'عشب بالشرائح (م² مركب)', en: 'Turf rolls (per m² fitted)', unit: 'm2', mat: 55, lab: 25 }
  ];

  /* ---------- exemples ---------- */
  function days(n) {
    var d = new Date(Date.now() + n * 86400000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function id(p, n) { return p + '-' + n + '-' + Math.random().toString(36).slice(2, 7); }

  D.sampleCompany = {
    name: 'Atlas Rénovation',
    legal: 'Atlas Rénovation SARL',
    phone: '06 61 24 88 30',
    email: 'contact@atlas-renovation.ma',
    address: '12, rue Ibn Battouta, Maârif',
    city: 'Casablanca',
    ice: '002458791000047',
    if: '40218765',
    rc: '487921',
    patente: '35789421',
    cnss: '9876543',
    bank: 'Attijariwafa Bank — RIB 007 780 000123456789012 34',
    currency: 'MAD',
    vat: 20,
    depositPct: 30,
    validityDays: 30,
    logo: '', signature: '', stamp: '',
    terms: {
      fr: "Devis valable 30 jours. Acompte de 30 % à la commande, solde à la fin des travaux. Prix hors TVA, TVA au taux en vigueur. Délai d'exécution à convenir après validation. Tout travail supplémentaire fera l'objet d'un avenant.",
      ar: "هذا العرض صالح لمدة 30 يوماً. تسبيق 30% عند الطلب، والباقي عند نهاية الأشغال. الأثمنة بدون ضريبة، والضريبة حسب النسبة المعمول بها. مدة التنفيذ تُحدد بعد الموافقة. كل عمل إضافي يكون موضوع ملحق.",
      en: "Quote valid for 30 days. 30% deposit on order, balance on completion. Prices exclude VAT, VAT at the applicable rate. Schedule to be agreed after approval. Any extra work will be covered by an amendment."
    }
  };

  D.sampleCustomers = [
    { id: 'c-1', name: 'Mme Salma Bennani', company: '', phone: '06 62 41 07 55', email: 'salma.bennani@gmail.com', billing: '24, rue Al Bassatine, Rés. Al Manar, Apt 5', city: 'Casablanca', projectAddr: 'Même adresse — salle de bain 2e étage', ice: '', notes: 'Préfère être appelée après 18 h.' },
    { id: 'c-2', name: 'Karim El Fassi', company: 'Café Le Riad', phone: '06 61 88 24 10', email: 'leriad.casa@gmail.com', billing: '45, bd Mohammed V', city: 'Casablanca', projectAddr: '45, bd Mohammed V — rez-de-chaussée', ice: '001987452000031', notes: 'Travaux de nuit possibles après 23 h.' },
    { id: 'c-3', name: 'Nadia Ouazzani', company: 'Cabinet Ouazzani', phone: '06 70 12 39 84', email: 'n.ouazzani@cabinet-ouazzani.ma', billing: '8, rue Ibnou Mounir, Gauthier', city: 'Casablanca', projectAddr: '8, rue Ibnou Mounir — bureaux 2e étage', ice: '002874123000058', notes: 'Facturation au nom du cabinet, ICE obligatoire.' }
  ];

  function L(desc, cat, unit, qty, mat, lab, eq, extra, margin) {
    return { id: id('l', Math.random().toString(36).slice(2, 6)), desc: desc, cat: cat, unit: unit, qty: qty, matUnit: mat, labUnit: lab, equipUnit: eq || 0, extraUnit: extra || 0, marginPct: margin === undefined ? '' : margin, sellUnit: '' };
  }
  function S(title, items) { return { id: id('s', Math.random().toString(36).slice(2, 6)), title: title, items: items }; }

  D.sampleQuotes = [
    {
      id: 'q-1', number: 'DEV-2612-001', date: days(-6), validUntil: days(24), status: 'sent',
      customerId: 'c-1', lang: 'fr', template: 'modern',
      projectRef: 'SDB-SB-01', projectTitle: 'Rénovation salle de bain 8 m²', customerRef: 'SDB 2026',
      marginPct: 30, transport: 250, otherExpenses: 180, overheadPct: 8,
      discountType: 'amount', discountValue: 0, vatPct: 20, depositPct: 30,
      notes: 'Client veut démarrer avant le 15 janvier. Prévoir accès immeuble 9 h-17 h.',
      terms: '', sections: [
        S('Démolition et préparation', [
          L('Dépose ancien carrelage mural et sol + évacuation', 'demo', 'm2', 24, 0, 85),
          L('Dépose ancienne baignoire et robinetterie', 'demo', 'forfait', 1, 0, 400),
          L('Étanchéité liquide sous carrelage (2 couches)', 'prep', 'm2', 8, 48, 40)
        ]),
        S('Plomberie', [
          L('Alimentation PPR 20 mm pour douche et lavabo', 'plumb', 'ml', 14, 28, 45),
          L('Évacuation PVC 100 mm + raccordement colonne', 'plumb', 'ml', 6, 42, 55),
          L('Receveur de douche 80x80 + bonde + pose', 'plumb', 'u', 1, 520, 250),
          L('Lavabo + colonne + mitigeur', 'plumb', 'u', 1, 950, 320)
        ]),
        S('Carrelage et finitions', [
          L('Pose carrelage mural 30x60 (collé)', 'finish', 'm2', 24, 120, 90),
          L('Pose carrelage sol 60x60', 'finish', 'm2', 8, 135, 85),
          L('Peinture plafond 2 couches', 'paint', 'm2', 8, 14, 26),
          L('Nettoyage fin de chantier', 'clean', 'm2', 8, 3, 12)
        ])
      ]
    },
    {
      id: 'q-2', number: 'DEV-2612-002', date: days(-3), validUntil: days(27), status: 'draft',
      customerId: 'c-2', lang: 'ar', template: 'premium',
      projectRef: 'CAFE-ELEC-02', projectTitle: 'تحديث الكهرباء في قاعة المقهى', customerRef: 'RIAD 12/26',
      marginPct: 35, transport: 150, otherExpenses: 0, overheadPct: 10,
      discountType: 'pct', discountValue: 3, vatPct: 20, depositPct: 40,
      notes: 'انقطاع التيار إلزامي صباح الاثنين. اللوحة في الغرفة الخلفية.',
      terms: '', sections: [
        S('اللوحة الكهربائية', [
          L('نزع اللوحة القديمة وترقيم الدارات', 'elec', 'forfait', 1, 0, 600),
          L('لوحة 24 وحدة مجهزة، قواطع تفاضلية وقواطع', 'elec', 'u', 1, 1650, 650)
        ]),
        S('الدارات والنقاط', [
          L('نقطة ضوء كاملة (أسلاك + أجهزة)', 'elec', 'u', 18, 145, 110),
          L('مأخذ 16 أمبير مع الأرضي', 'elec', 'u', 12, 95, 90),
          L('كابل 3G2.5 مم² داخل القناة', 'elec', 'ml', 120, 17, 9),
          L('سبوت LED مدمج', 'elec', 'u', 16, 85, 45)
        ])
      ]
    },
    {
      id: 'q-3', number: 'DEV-2612-003', date: days(-1), validUntil: days(29), status: 'accepted',
      customerId: 'c-3', lang: 'fr', template: 'corporate',
      projectRef: 'BUR-PEINT-03', projectTitle: 'Peinture bureaux 95 m²', customerRef: 'CAB-OUA-26',
      marginPct: 28, transport: 0, otherExpenses: 320, overheadPct: 6,
      discountType: 'pct', discountValue: 0, vatPct: 20, depositPct: 50,
      notes: 'Travaux le week-end uniquement. Protection du mobilier incluse.',
      terms: '', sections: [
        S('Préparation', [
          L('Protection mobilier et sols', 'prep', 'forfait', 1, 60, 350),
          L('Enduit de rebouchage et ponçage', 'prep', 'm2', 95, 7, 18)
        ]),
        S('Peinture', [
          L('Peinture murs 2 couches (acrylique lessivable)', 'paint', 'm2', 210, 16, 22),
          L('Peinture plafonds 2 couches', 'paint', 'm2', 95, 14, 26),
          L('Peinture encadrements et portes', 'paint', 'u', 7, 45, 90)
        ])
      ]
    }
  ];

  root.DPData = D;
})(typeof self !== 'undefined' ? self : this);
