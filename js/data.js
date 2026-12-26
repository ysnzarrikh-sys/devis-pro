/* DEVIS PRO — données de référence : métiers, unités, bibliothèque de prix indicative, exemples */
(function (root) {
  var D = {};

  D.units = ['m2', 'm3', 'ml', 'm', 'kg', 'u', 'pc', 'h', 'day', 'forfait', 'ens', 'l', 'sac'];
  D.cats = ['prep', 'demo', 'struct', 'plumb', 'elec', 'cctv', 'it', 'finish', 'paint', 'clean', 'other'];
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
    { id: 'welding', fr: 'Soudure & métallerie', ar: 'الحدادة', en: 'Welding & metalwork' },
    { id: 'cctv', fr: 'Caméras de surveillance', ar: 'كاميرات المراقبة', en: 'CCTV & surveillance' },
    { id: 'itnet', fr: 'Informatique & Réseau', ar: 'المعلوميات والشبكات', en: 'IT & networking' }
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
    { trade: 'landscaping', cat: 'other', fr: 'Gazon en plaques (m² posé)', ar: 'عشب بالشرائح (م² مركب)', en: 'Turf rolls (per m² fitted)', unit: 'm2', mat: 55, lab: 25 },
    /* --- compléments : couverture, cuisine & bain, rénovation, menuiserie alu, soudure, nettoyage, espaces verts --- */
    { trade: 'roofing', cat: 'struct', fr: 'Charpente bois pour toiture (m²)', ar: 'هيكل خشبي للسقف (م²)', en: 'Timber roof structure (per m²)', unit: 'm2', mat: 145, lab: 110 },
    { trade: 'roofing', cat: 'struct', fr: 'Couverture tuiles terre cuite (m² posé)', ar: 'تغطية بالقرميد (م² مركب)', en: 'Clay tile roofing (per m² fitted)', unit: 'm2', mat: 95, lab: 85 },
    { trade: 'roofing', cat: 'struct', fr: 'Bac acier + isolation toiture terrasse (m²)', ar: 'صفيحة فولاذية + عزل السطح (م²)', en: 'Steel deck + terrace insulation (per m²)', unit: 'm2', mat: 175, lab: 95 },
    { trade: 'roofing', cat: 'prep', fr: 'Dépose ancienne couverture + évacuation (m²)', ar: 'إزالة التغطية القديمة + النقل (م²)', en: 'Strip old roofing + removal (per m²)', unit: 'm2', mat: 0, lab: 60 },

    { trade: 'kitchen', cat: 'finish', fr: 'Meuble bas de cuisine linéaire (ml posé)', ar: 'خزانة سفلية للمطبخ (م.ط مركبة)', en: 'Base kitchen unit (per m fitted)', unit: 'ml', mat: 1450, lab: 220 },
    { trade: 'kitchen', cat: 'finish', fr: 'Meuble haut de cuisine (ml posé)', ar: 'خزانة علوية للمطبخ (م.ط مركبة)', en: 'Wall kitchen unit (per m fitted)', unit: 'ml', mat: 980, lab: 180 },
    { trade: 'kitchen', cat: 'finish', fr: 'Plan de travail granit (ml posé)', ar: 'سطح عمل غرانيت (م.ط مركب)', en: 'Granite worktop (per m fitted)', unit: 'ml', mat: 1650, lab: 260 },
    { trade: 'kitchen', cat: 'finish', fr: 'Crédence carrelage cuisine (m²)', ar: 'زليج بين الخزانات (م²)', en: 'Kitchen splashback tiling (per m²)', unit: 'm2', mat: 110, lab: 90 },
    { trade: 'kitchen', cat: 'plumb', fr: 'Évier inox 1 bac + robinetterie (posé)', ar: 'حوض إينوكس + صنبور (مركب)', en: 'Stainless sink + tap (fitted)', unit: 'u', mat: 950, lab: 280 },
    { trade: 'kitchen', cat: 'elec', fr: 'Hotte aspirante 60 cm (fournie posée)', ar: 'شفاط 60 سم (مواد وتركيب)', en: 'Extractor hood 60 cm (supply and fit)', unit: 'u', mat: 1250, lab: 250 },

    { trade: 'renovation', cat: 'demo', fr: 'Démolition complète pièce + évacuation (m²)', ar: 'هدم كامل للغرفة + النقل (م²)', en: 'Full room demolition + removal (per m²)', unit: 'm2', mat: 0, lab: 95 },
    { trade: 'renovation', cat: 'other', fr: 'Coordination de chantier (forfait semaine)', ar: 'تنسيق الورش (أسبوع)', en: 'Site coordination (per week)', unit: 'forfait', mat: 0, lab: 2400 },
    { trade: 'renovation', cat: 'clean', fr: 'Nettoyage de fin de chantier (m²)', ar: 'تنظيف آخر الورش (م²)', en: 'End-of-site cleaning (per m²)', unit: 'm2', mat: 4, lab: 14 },
    { trade: 'renovation', cat: 'other', fr: 'Protection des existants (forfait)', ar: 'حماية الموجود (جزافي)', en: 'Protection of existing finishes (lump sum)', unit: 'forfait', mat: 350, lab: 250 },

    { trade: 'alu', cat: 'finish', fr: 'Fenêtre alu 120x120 avec vitrage (u posée)', ar: 'نافذة ألمنيوم 120x120 بالزجاج (مركبة)', en: 'Aluminium window 120x120 glazed (fitted)', unit: 'u', mat: 1850, lab: 350 },
    { trade: 'alu', cat: 'finish', fr: 'Baie coulissante alu 240x215 (u posée)', ar: 'باب منزلق ألمنيوم 240x215 (مركب)', en: 'Aluminium sliding door 240x215 (fitted)', unit: 'u', mat: 6200, lab: 900 },
    { trade: 'alu', cat: 'finish', fr: 'Porte d\'entrée aluminium sécurisée (posée)', ar: 'باب مدخل ألمنيوم مؤمن (مركب)', en: 'Secured aluminium entrance door (fitted)', unit: 'u', mat: 3900, lab: 650 },
    { trade: 'alu', cat: 'prep', fr: 'Moustiquaire alu (m²)', ar: 'شبكة ضد الحشرات (م²)', en: 'Aluminium insect screen (per m²)', unit: 'm2', mat: 210, lab: 60 },

    { trade: 'carpentry', cat: 'finish', fr: 'Porte intérieure bois avec bâti (u posée)', ar: 'باب داخلي خشبي مع الإطار (مركب)', en: 'Timber interior door with frame (fitted)', unit: 'u', mat: 1250, lab: 400 },
    { trade: 'carpentry', cat: 'finish', fr: 'Placard sur mesure (ml posé)', ar: 'خزانة على القياس (م.ط مركبة)', en: 'Bespoke wardrobe (per m fitted)', unit: 'ml', mat: 2100, lab: 450 },
    { trade: 'carpentry', cat: 'finish', fr: 'Parquet flottant 8 mm (m² posé)', ar: 'باركي عائم 8 مم (م² مركب)', en: 'Laminate flooring 8 mm (per m² fitted)', unit: 'm2', mat: 95, lab: 55 },

    { trade: 'welding', cat: 'struct', fr: 'Garde-corps métallique (ml posé et peint)', ar: 'درابزين معدني (م.ط مركب ومصبوغ)', en: 'Metal railing (per m fitted and painted)', unit: 'ml', mat: 480, lab: 320 },
    { trade: 'welding', cat: 'struct', fr: 'Portail métallique 3 m (forfait posé)', ar: 'بوابة معدنية 3 م (مركبة)', en: 'Metal gate 3 m (fitted, lump sum)', unit: 'forfait', mat: 3800, lab: 900 },
    { trade: 'welding', cat: 'struct', fr: 'Escalier métallique droit (forfait)', ar: 'درج معدني مستقيم (جزافي)', en: 'Straight metal staircase (lump sum)', unit: 'forfait', mat: 5200, lab: 1800 },

    { trade: 'cleaning', cat: 'clean', fr: 'Nettoyage profond après travaux (m²)', ar: 'تنظيف عميق بعد الأشغال (م²)', en: 'Deep post-works cleaning (per m²)', unit: 'm2', mat: 3, lab: 12 },
    { trade: 'cleaning', cat: 'clean', fr: 'Lavage moquette / tapis (m²)', ar: 'غسل الزرابي (م²)', en: 'Carpet washing (per m²)', unit: 'm2', mat: 8, lab: 18 },
    { trade: 'cleaning', cat: 'clean', fr: 'Vitres et façades vitrées (m²)', ar: 'تنظيف الزجاج والواجهات (م²)', en: 'Windows and glazed facades (per m²)', unit: 'm2', mat: 5, lab: 20 },

    { trade: 'landscaping', cat: 'other', fr: 'Gazon en rouleau posé (m²)', ar: 'عشب باللفائف (م²)', en: 'Rolled turf laid (per m²)', unit: 'm2', mat: 45, lab: 25 },
    { trade: 'landscaping', cat: 'other', fr: 'Arrosage automatique (ml)', ar: 'سقي أوتوماتيكي (م.ط)', en: 'Automatic irrigation (per m)', unit: 'ml', mat: 55, lab: 45 },
    { trade: 'landscaping', cat: 'other', fr: 'Palmier / arbre 2 m planté', ar: 'نخلة / شجرة 2 م مغروسة', en: 'Palm / tree 2 m planted', unit: 'u', mat: 850, lab: 300 },

    { trade: 'hvac', cat: 'elec', fr: 'Climatiseur split 12000 BTU (fourni posé)', ar: 'مكيف سبليت 12000 BTU (مواد وتركيب)', en: 'Split air conditioner 12000 BTU (supply and fit)', unit: 'u', mat: 4200, lab: 900 },
    { trade: 'hvac', cat: 'elec', fr: 'Climatiseur split 18000 BTU (fourni posé)', ar: 'مكيف سبليت 18000 BTU (مواد وتركيب)', en: 'Split air conditioner 18000 BTU (supply and fit)', unit: 'u', mat: 5600, lab: 1100 },
    { trade: 'hvac', cat: 'plumb', fr: 'Radiateur eau chaude 1 000 W (posé)', ar: 'مدفأة ماء ساخن 1000 واط (مركبة)', en: 'Hot water radiator 1000 W (fitted)', unit: 'u', mat: 1450, lab: 450 },

    { trade: 'waterproof', cat: 'prep', fr: 'Étanchéité toiture terrasse (m²)', ar: 'عزل السطح (م²)', en: 'Flat roof waterproofing (per m²)', unit: 'm2', mat: 85, lab: 65 },
    { trade: 'waterproof', cat: 'prep', fr: 'Isolation thermique sous dalle (m²)', ar: 'عزل حراري تحت البلاطة (م²)', en: 'Thermal insulation under slab (per m²)', unit: 'm2', mat: 60, lab: 40 },

    { trade: 'plumbing', cat: 'plumb', fr: 'Remplacement colonne d\'eau (ml)', ar: 'تبديل عمود الماء (م.ط)', en: 'Water riser replacement (per m)', unit: 'ml', mat: 65, lab: 90 },
    { trade: 'electrical', cat: 'elec', fr: 'Mise à la terre générale (forfait)', ar: 'التأريث العام (جزافي)', en: 'Main earthing (lump sum)', unit: 'forfait', mat: 650, lab: 900 },

    /* --- vidéosurveillance (Zytech) : prix indicatifs Casablanca, décembre 2026, en DH HT --- */
    { trade: 'cctv', cat: 'cctv', fr: 'Caméra intérieure dôme 2 MP (fournie posée)', ar: 'كاميرا داخلية دوم 2 ميغابيكسل (مواد وتركيب)', en: 'Indoor dome camera 2 MP (supplied and fitted)', unit: 'u', mat: 320, lab: 120 },
    { trade: 'cctv', cat: 'cctv', fr: 'Caméra extérieure balle 4 MP IP66 (fournie posée)', ar: 'كاميرا خارجية 4 ميغابيكسل IP66 (مواد وتركيب)', en: 'Outdoor bullet camera 4 MP IP66 (supplied and fitted)', unit: 'u', mat: 480, lab: 150 },
    { trade: 'cctv', cat: 'cctv', fr: 'Enregistreur NVR 8 canaux (fourni configuré)', ar: 'مسجل NVR 8 قنوات (مواد وإعداد)', en: 'NVR recorder 8 channels (supplied and configured)', unit: 'u', mat: 950, lab: 200 },
    { trade: 'cctv', cat: 'cctv', fr: 'Disque dur surveillance 1 To', ar: 'قرص صلب للمراقبة 1 تيرابايت', en: 'Surveillance hard disk 1 TB', unit: 'u', mat: 420, lab: 0 },
    { trade: 'cctv', cat: 'cctv', fr: 'Câblage UTP cat 6 (ml posé, gaine comprise)', ar: 'كابل UTP cat 6 (م.ط مركب مع القناة)', en: 'UTP cat 6 cabling (per m fitted, conduit included)', unit: 'ml', mat: 7, lab: 6 },
    { trade: 'cctv', cat: 'cctv', fr: 'Alimentation 12 V 5 A avec boîtier', ar: 'مغذي 12 فولط 5 أمبير مع الصندوق', en: '12 V 5 A power supply with box', unit: 'u', mat: 180, lab: 60 },
    { trade: 'cctv', cat: 'cctv', fr: 'Configuration, application mobile et remise des accès', ar: 'الإعداد، تطبيق الهاتف وتسليم الحسابات', en: 'Configuration, mobile app and handover of access', unit: 'forfait', mat: 0, lab: 450 },
    { trade: 'cctv', cat: 'cctv', fr: 'Visite d\'entretien et nettoyage des caméras', ar: 'زيارة صيانة وتنظيف الكاميرات', en: 'Maintenance visit and camera cleaning', unit: 'u', mat: 0, lab: 250 }
    /* --- informatique & réseau (switchs, caméras, mesures) : prix indicatifs Casablanca, décembre 2026, en DH HT --- */,
    { trade: 'itnet', cat: 'it', fr: 'Switch 8 ports Gigabit (fourni configuré)', ar: 'سويتش 8 منافذ غيغابيت (مواد وتشغيل)', en: '8-port Gigabit switch (supplied, configured)', unit: 'u', mat: 380, lab: 150 },
    { trade: 'itnet', cat: 'it', fr: 'Switch 16 ports Gigabit (fourni configuré)', ar: 'سويتش 16 منفذ غيغابيت (مواد وتشغيل)', en: '16-port Gigabit switch (supplied, configured)', unit: 'u', mat: 750, lab: 180 },
    { trade: 'itnet', cat: 'it', fr: 'Switch 24 ports Gigabit (fourni configuré)', ar: 'سويتش 24 منفذ غيغابيت (مواد وتشغيل)', en: '24-port Gigabit switch (supplied, configured)', unit: 'u', mat: 1250, lab: 200 },
    { trade: 'itnet', cat: 'it', fr: 'Switch PoE 8 ports (alimentation caméras)', ar: 'سويتش PoE 8 منافذ (تغذية الكاميرات)', en: '8-port PoE switch (powers cameras)', unit: 'u', mat: 850, lab: 200 },
    { trade: 'itnet', cat: 'it', fr: 'Switch PoE 16 ports', ar: 'سويتش PoE 16 منفذ', en: '16-port PoE switch', unit: 'u', mat: 1650, lab: 250 },
    { trade: 'itnet', cat: 'it', fr: 'Switch PoE 24 ports', ar: 'سويتش PoE 24 منفذ', en: '24-port PoE switch', unit: 'u', mat: 2600, lab: 300 },
    { trade: 'itnet', cat: 'it', fr: 'Petit rack mural 9U (avec bandeau et prises)', ar: 'راك حائطي صغير 9U (مع اللوحة والمقابس)', en: 'Small 9U wall rack (with patch panel and sockets)', unit: 'u', mat: 650, lab: 250 },
    { trade: 'itnet', cat: 'it', fr: 'Caméra dôme intérieure IP 4 MP (fournie posée)', ar: 'كاميرا دوم داخلية IP 4 ميغابيكسل (مواد وتركيب)', en: 'Indoor dome IP camera 4 MP (supplied, fitted)', unit: 'u', mat: 480, lab: 150 },
    { trade: 'itnet', cat: 'it', fr: 'Caméra dôme extérieure IP 4 MP IP67', ar: 'كاميرا دوم خارجية IP 4 ميغابيكسل IP67', en: 'Outdoor dome IP camera 4 MP IP67', unit: 'u', mat: 620, lab: 180 },
    { trade: 'itnet', cat: 'it', fr: 'Caméra bullet 4 MP IP66', ar: 'كاميرا بوليت 4 ميغابيكسل IP66', en: 'Bullet camera 4 MP IP66', unit: 'u', mat: 580, lab: 170 },
    { trade: 'itnet', cat: 'it', fr: 'Caméra PTZ 4 MP (zoom optique 4x)', ar: 'كاميرا PTZ 4 ميغابيكسل (زوم بصري 4x)', en: 'PTZ camera 4 MP (4x optical zoom)', unit: 'u', mat: 2200, lab: 350 },
    { trade: 'itnet', cat: 'it', fr: 'Caméra IP 4 MP ONVIF (générique)', ar: 'كاميرا IP 4 ميغابيكسل ONVIF (عادية)', en: 'IP camera 4 MP ONVIF (generic)', unit: 'u', mat: 450, lab: 140 },
    { trade: 'itnet', cat: 'it', fr: 'Caméra IP 8 MP 4K', ar: 'كاميرا IP 8 ميغابيكسل 4K', en: 'IP camera 8 MP 4K', unit: 'u', mat: 980, lab: 200 },
    { trade: 'itnet', cat: 'it', fr: 'Caméra analogique HD 1080p (AHD)', ar: 'كاميرا أنالوج HD 1080p (AHD)', en: 'Analog HD camera 1080p (AHD)', unit: 'u', mat: 260, lab: 110 },
    { trade: 'itnet', cat: 'it', fr: 'Caméra sans fil Wi-Fi 3 MP', ar: 'كاميرا لاسلكية Wi-Fi 3 ميغابيكسل', en: 'Wireless Wi-Fi camera 3 MP', unit: 'u', mat: 420, lab: 130 },
    { trade: 'itnet', cat: 'it', fr: 'Enregistreur NVR 8 canaux (fourni configuré)', ar: 'مسجل NVR 8 قنوات (مواد وتشغيل)', en: '8-channel NVR (supplied, configured)', unit: 'u', mat: 950, lab: 200 },
    { trade: 'itnet', cat: 'it', fr: 'Enregistreur NVR 16 canaux', ar: 'مسجل NVR 16 قناة', en: '16-channel NVR', unit: 'u', mat: 1650, lab: 250 },
    { trade: 'itnet', cat: 'it', fr: 'Enregistreur DVR 8 canaux AHD', ar: 'مسجل DVR 8 قنوات AHD', en: '8-channel DVR AHD', unit: 'u', mat: 780, lab: 200 },
    { trade: 'itnet', cat: 'it', fr: 'Disque dur surveillance 1 To', ar: 'قرص صلب للمراقبة 1 تيرابايت', en: 'Surveillance hard disk 1 TB', unit: 'u', mat: 420, lab: 0 },
    { trade: 'itnet', cat: 'it', fr: 'Disque dur surveillance 2 To', ar: 'قرص صلب للمراقبة 2 تيرابايت', en: 'Surveillance hard disk 2 TB', unit: 'u', mat: 620, lab: 0 },
    { trade: 'itnet', cat: 'it', fr: 'Disque dur surveillance 4 To', ar: 'قرص صلب للمراقبة 4 تيرابايت', en: 'Surveillance hard disk 4 TB', unit: 'u', mat: 980, lab: 0 },
    { trade: 'itnet', cat: 'it', fr: 'Câble réseau Cat6 (ml posé, gaine comprise)', ar: 'كابل شبكة Cat6 (م.ط مع التركيب والقناة)', en: 'Cat6 network cable (per m, fitted, conduit included)', unit: 'ml', mat: 7, lab: 6 },
    { trade: 'itnet', cat: 'it', fr: 'Câble coaxial RG59 (ml posé)', ar: 'كابل كو أكسيال RG59 (م.ط مع التركيب)', en: 'RG59 coaxial cable (per m, fitted)', unit: 'ml', mat: 6, lab: 5 },
    { trade: 'itnet', cat: 'it', fr: 'Connecteurs RJ45 (lot de 10)', ar: 'موصلات RJ45 (علبة 10)', en: 'RJ45 connectors (pack of 10)', unit: 'u', mat: 45, lab: 20 },
    { trade: 'itnet', cat: 'it', fr: 'Boîte de dérivation étanche', ar: 'علبة توزيع مضادة للماء', en: 'Waterproof junction box', unit: 'u', mat: 35, lab: 25 },
    { trade: 'itnet', cat: 'it', fr: 'Goulotte PVC 25 mm (ml posée)', ar: 'قناة PVC 25 مم (م.ط مع التركيب)', en: 'PVC trunking 25 mm (per m, fitted)', unit: 'ml', mat: 12, lab: 10 },
    { trade: 'itnet', cat: 'it', fr: 'Prise réseau murale RJ45', ar: 'مقبس شبكة حائطي RJ45', en: 'Wall network socket RJ45', unit: 'u', mat: 65, lab: 45 },
    { trade: 'itnet', cat: 'it', fr: 'Testeur de câble réseau', ar: 'تستر كابل الشبكة', en: 'Network cable tester', unit: 'u', mat: 320, lab: 0 },
    { trade: 'itnet', cat: 'it', fr: 'Testeur PoE', ar: 'تستر PoE', en: 'PoE tester', unit: 'u', mat: 380, lab: 0 },
    { trade: 'itnet', cat: 'it', fr: 'Pince de mesure (clamp meter)', ar: 'كلام ميتر (بنسة قياس)', en: 'Clamp meter', unit: 'u', mat: 450, lab: 0 },
    { trade: 'itnet', cat: 'it', fr: 'Multimètre numérique', ar: 'مالتيميتر رقمي', en: 'Digital multimeter', unit: 'u', mat: 220, lab: 0 },
    { trade: 'itnet', cat: 'it', fr: 'Pose de caméra (main d\'œuvre seule)', ar: 'تركيب كاميرا (اليد العاملة فقط)', en: 'Camera installation (labour only)', unit: 'u', mat: 0, lab: 120 },
    { trade: 'itnet', cat: 'it', fr: 'Tirage de câble (main d\'œuvre au mètre)', ar: 'سحب الكابل (اليد العاملة بالمتر)', en: 'Cable pulling (labour per metre)', unit: 'ml', mat: 0, lab: 8 },
    { trade: 'itnet', cat: 'it', fr: 'Configuration et mise en service (NVR + caméras)', ar: 'الإعداد والتشغيل (NVR + الكاميرات)', en: 'Configuration and commissioning (NVR + cameras)', unit: 'forfait', mat: 0, lab: 450 },
    { trade: 'itnet', cat: 'it', fr: 'Formation du client (1 heure)', ar: 'تكوين الزبون (ساعة)', en: 'Customer training (1 hour)', unit: 'h', mat: 0, lab: 200 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE76D0T-EXIMF — Caméra dôme analogique 2 MP Hikvision (IR 20 m, IP67)", ar: "DS-2CE76D0T-EXIMF — كاميرا داخلية دوم أنالوج 2 ميغابيكسل Hikvision (أشعة تحت الحمراء 20 م)", en: "DS-2CE76D0T-EXIMF — Hikvision analogue dome camera 2 MP (IR 20 m, IP67)", unit: "u", mat: 135, lab: 100 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE16D0T-EXIF — Caméra bullet analogique 2 MP ColorVu Hikvision (couleur la nuit)", ar: "DS-2CE16D0T-EXIF — كاميرا خارجية أنالوج 2 ميغابيكسل ColorVu Hikvision (ملونة فالليل)", en: "DS-2CE16D0T-EXIF — Hikvision analogue bullet camera 2 MP ColorVu (colour at night)", unit: "u", mat: 165, lab: 100 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE16K0T-EXLF — Caméra bullet analogique 3K Hikvision (hybride lumière, IP67)", ar: "DS-2CE16K0T-EXLF — كاميرا خارجية أنالوج 3K Hikvision (ضوء هجين، IP67)", en: "DS-2CE16K0T-EXLF — Hikvision analogue bullet camera 3K (hybrid light, IP67)", unit: "u", mat: 230, lab: 100 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE16H0T-ITF — Caméra bullet analogique 5 MP Hikvision (IR 40 m)", ar: "DS-2CE16H0T-ITF — كاميرا خارجية أنالوج 5 ميغابيكسل Hikvision (أشعة 40 م)", en: "DS-2CE16H0T-ITF — Hikvision analogue bullet camera 5 MP (IR 40 m)", unit: "u", mat: 280, lab: 100 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-2CD1023G2-LIU — Caméra IP bullet 2 MP Hikvision (hybride, micro, PoE)", ar: "DS-2CD1023G2-LIU — كاميرا IP خارجية 2 ميغابيكسل Hikvision (ضوء هجين، ميكرو، PoE)", en: "DS-2CD1023G2-LIU — Hikvision IP bullet camera 2 MP (hybrid light, mic, PoE)", unit: "u", mat: 335, lab: 120 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-2CD1123G2-LIU — Caméra IP dôme 2 MP Hikvision (hybride, micro, PoE)", ar: "DS-2CD1123G2-LIU — كاميرا IP داخلية دوم 2 ميغابيكسل Hikvision (ضوء هجين، ميكرو، PoE)", en: "DS-2CD1123G2-LIU — Hikvision IP dome camera 2 MP (hybrid light, mic, PoE)", unit: "u", mat: 410, lab: 120 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-2CD1043G2-LIU — Caméra IP bullet 4 MP Hikvision (hybride, micro, PoE)", ar: "DS-2CD1043G2-LIU — كاميرا IP خارجية 4 ميغابيكسل Hikvision (ضوء هجين، ميكرو، PoE)", en: "DS-2CD1043G2-LIU — Hikvision IP bullet camera 4 MP (hybrid light, mic, PoE)", unit: "u", mat: 492, lab: 120 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-2CD1143G2-LIU — Caméra IP dôme 4 MP Hikvision (hybride, micro, PoE)", ar: "DS-2CD1143G2-LIU — كاميرا IP داخلية دوم 4 ميغابيكسل Hikvision (ضوء هجين، ميكرو، PoE)", en: "DS-2CD1143G2-LIU — Hikvision IP dome camera 4 MP (hybrid light, mic, PoE)", unit: "u", mat: 500, lab: 120 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-2CD1063G2-LIU — Caméra IP bullet 6 MP Hikvision (hybride, micro, PoE)", ar: "DS-2CD1063G2-LIU — كاميرا IP خارجية 6 ميغابيكسل Hikvision (ضوء هجين، ميكرو، PoE)", en: "DS-2CD1063G2-LIU — Hikvision IP bullet camera 6 MP (hybrid light, mic, PoE)", unit: "u", mat: 583, lab: 120 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-2CD1163G2-LIU — Caméra IP dôme 6 MP Hikvision (hybride, micro, PoE)", ar: "DS-2CD1163G2-LIU — كاميرا IP داخلية دوم 6 ميغابيكسل Hikvision (ضوء هجين، ميكرو، PoE)", en: "DS-2CD1163G2-LIU — Hikvision IP dome camera 6 MP (hybrid light, mic, PoE)", unit: "u", mat: 575, lab: 120 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-2CD1643G2-LIZU — Caméra IP bullet varifocale 4 MP Hikvision (2,8-12 mm, micro)", ar: "DS-2CD1643G2-LIZU — كاميرا IP خارجية عدسة متغيرة 4 ميغابيكسل Hikvision (2.8-12 مم، ميكرو)", en: "DS-2CD1643G2-LIZU — Hikvision IP bullet varifocal camera 4 MP (2.8-12 mm, mic)", unit: "u", mat: 1083, lab: 150 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-2CD1743G2-LIZU — Caméra IP dôme varifocale 4 MP Hikvision (2,8-12 mm, micro)", ar: "DS-2CD1743G2-LIZU — كاميرا IP داخلية دوم عدسة متغيرة 4 ميغابيكسل Hikvision (2.8-12 مم، ميكرو)", en: "DS-2CD1743G2-LIZU — Hikvision IP dome varifocal camera 4 MP (2.8-12 mm, mic)", unit: "u", mat: 1000, lab: 150 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-2CD1663G2-LIZU — Caméra IP bullet varifocale 6 MP Hikvision (2,8-12 mm, micro)", ar: "DS-2CD1663G2-LIZU — كاميرا IP خارجية عدسة متغيرة 6 ميغابيكسل Hikvision (2.8-12 مم، ميكرو)", en: "DS-2CD1663G2-LIZU — Hikvision IP bullet varifocal camera 6 MP (2.8-12 mm, mic)", unit: "u", mat: 1125, lab: 150 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-2CD1023G0E-I — Caméra IP bullet 2 MP Hikvision (IR 30 m, PoE)", ar: "DS-2CD1023G0E-I — كاميرا IP خارجية 2 ميغابيكسل Hikvision (أشعة 30 م، PoE)", en: "DS-2CD1023G0E-I — Hikvision IP bullet camera 2 MP (IR 30 m, PoE)", unit: "u", mat: 409, lab: 120 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CV1043G2-LIDW — Caméra WiFi intérieure 4 MP ColorVu Hikvision (carte SD, audio)", ar: "DS-2CV1043G2-LIDW — كاميرا WiFi داخلية 4 ميغابيكسل ColorVu Hikvision (كارط SD، صوت)", en: "DS-2CV1043G2-LIDW — Hikvision WiFi indoor camera 4 MP ColorVu (SD card, audio)", unit: "u", mat: 500, lab: 100 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CV1F43G2-LIDWF — Caméra WiFi extérieure 4 MP ColorVu Hikvision (IP66, audio)", ar: "DS-2CV1F43G2-LIDWF — كاميرا WiFi خارجية 4 ميغابيكسل ColorVu Hikvision (IP66، صوت)", en: "DS-2CV1F43G2-LIDWF — Hikvision WiFi outdoor camera 4 MP ColorVu (IP66, audio)", unit: "u", mat: 583, lab: 100 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2DE2A404IW-DE3 — Caméra PTZ IP 4 MP Hikvision (zoom 4x, mini-dôme)", ar: "DS-2DE2A404IW-DE3 — كاميرا PTZ IP 4 ميغابيكسل Hikvision (زوم 4x)", en: "DS-2DE2A404IW-DE3 — Hikvision IP PTZ camera 4 MP (4x zoom, mini dome)", unit: "u", mat: 2000, lab: 300 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2DE4415IW-DE — Caméra PTZ IP 4 MP Hikvision (zoom 15x, IR 100 m)", ar: "DS-2DE4415IW-DE — كاميرا PTZ IP 4 ميغابيكسل Hikvision (زوم 15x، أشعة 100 م)", en: "DS-2DE4415IW-DE — Hikvision IP PTZ camera 4 MP (15x zoom, IR 100 m)", unit: "u", mat: 3042, lab: 400 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2DE4425IW-DE — Caméra PTZ IP 4 MP Hikvision (zoom 25x, IR 100 m)", ar: "DS-2DE4425IW-DE — كاميرا PTZ IP 4 ميغابيكسل Hikvision (زوم 25x، أشعة 100 م)", en: "DS-2DE4425IW-DE — Hikvision IP PTZ camera 4 MP (25x zoom, IR 100 m)", unit: "u", mat: 3333, lab: 400 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2SE7C425MWG-EB/26 — Caméra PTZ IP TandemVu 4+6 MP Hikvision (zoom 25x, ColorVu)", ar: "DS-2SE7C425MWG-EB/26 — كاميرا PTZ IP TandemVu 4+6 ميغابيكسل Hikvision (زوم 25x، ColorVu)", en: "DS-2SE7C425MWG-EB/26 — Hikvision IP PTZ TandemVu camera 4+6 MP (25x zoom, ColorVu)", unit: "u", mat: 5833, lab: 500 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2SE7C432MWG-EB/26 — Caméra PTZ IP TandemVu 4+6 MP Hikvision (zoom 32x, ColorVu)", ar: "DS-2SE7C432MWG-EB/26 — كاميرا PTZ IP TandemVu 4+6 ميغابيكسل Hikvision (زوم 32x، ColorVu)", en: "DS-2SE7C432MWG-EB/26 — Hikvision IP PTZ TandemVu camera 4+6 MP (32x zoom, ColorVu)", unit: "u", mat: 6667, lab: 500 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-7604NXI-K1/4P — Enregistreur NVR Hikvision (4 canaux, 4 ports PoE, AcuSense)", ar: "DS-7604NXI-K1/4P — مسجل NVR Hikvision (4 قنوات، 4 منافذ PoE، AcuSense)", en: "DS-7604NXI-K1/4P — Hikvision NVR (4 channels, 4 PoE ports, AcuSense)", unit: "u", mat: 1290, lab: 200 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-7608NXI-K1/8P — Enregistreur NVR Hikvision (8 canaux, 8 ports PoE, AcuSense, 4K)", ar: "DS-7608NXI-K1/8P — مسجل NVR Hikvision (8 قنوات، 8 منافذ PoE، AcuSense، 4K)", en: "DS-7608NXI-K1/8P — Hikvision NVR (8 channels, 8 PoE ports, AcuSense, 4K)", unit: "u", mat: 1790, lab: 250 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "DS-7616NXI-K2/16P — Enregistreur NVR Hikvision (16 canaux, 16 ports PoE, 2 disques)", ar: "DS-7616NXI-K2/16P — مسجل NVR Hikvision (16 قناة، 16 منفذ PoE، قرصين)", en: "DS-7616NXI-K2/16P — Hikvision NVR (16 channels, 16 PoE ports, 2 bays)", unit: "u", mat: 2870, lab: 300 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-7204HQHI-K1/E — Enregistreur DVR Hikvision (4 canaux, H.265, 1080p)", ar: "DS-7204HQHI-K1/E — مسجل DVR Hikvision (4 قنوات، H.265، 1080p)", en: "DS-7204HQHI-K1/E — Hikvision DVR (4 channels, H.265, 1080p)", unit: "u", mat: 650, lab: 180 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "iDS-7204HUHI-M1/S — Enregistreur DVR Hikvision (4 canaux, AcuSense, 8 MP)", ar: "iDS-7204HUHI-M1/S — مسجل DVR Hikvision (4 قنوات، AcuSense، 8 ميغابيكسل)", en: "iDS-7204HUHI-M1/S — Hikvision DVR (4 channels, AcuSense, 8 MP)", unit: "u", mat: 890, lab: 180 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-7208HQHI-K1/E — Enregistreur DVR Hikvision (8 canaux, H.265, 4 MP)", ar: "DS-7208HQHI-K1/E — مسجل DVR Hikvision (8 قنوات، H.265، 4 ميغابيكسل)", en: "DS-7208HQHI-K1/E — Hikvision DVR (8 channels, H.265, 4 MP)", unit: "u", mat: 990, lab: 200 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "iDS-7208HQHI-M1/E — Enregistreur DVR Hikvision (8 canaux, AcuSense, 5 MP)", ar: "iDS-7208HQHI-M1/E — مسجل DVR Hikvision (8 قنوات، AcuSense، 5 ميغابيكسل)", en: "iDS-7208HQHI-M1/E — Hikvision DVR (8 channels, AcuSense, 5 MP)", unit: "u", mat: 1000, lab: 200 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "iDS-7208HUHI-M1/S — Enregistreur DVR Hikvision (8 canaux, AcuSense, 8 MP)", ar: "iDS-7208HUHI-M1/S — مسجل DVR Hikvision (8 قنوات، AcuSense، 8 ميغابيكسل)", en: "iDS-7208HUHI-M1/S — Hikvision DVR (8 channels, AcuSense, 8 MP)", unit: "u", mat: 1560, lab: 200 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "iDS-7216HQHI — Enregistreur DVR Hikvision (16 canaux, AcuSense)", ar: "iDS-7216HQHI — مسجل DVR Hikvision (16 قناة، AcuSense)", en: "iDS-7216HQHI — Hikvision DVR (16 channels, AcuSense)", unit: "u", mat: 1600, lab: 250 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "Disque dur surveillance WD Purple 1 To (3,5\", SATA)", ar: "قرص صلب للمراقبة WD Purple 1 تيرابايت (3.5، SATA)", en: "WD Purple surveillance hard disk 1 TB (3.5\", SATA)", unit: "u", mat: 670, lab: 0 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "Disque dur surveillance WD Purple 2 To (3,5\", SATA)", ar: "قرص صلب للمراقبة WD Purple 2 تيرابايت (3.5، SATA)", en: "WD Purple surveillance hard disk 2 TB (3.5\", SATA)", unit: "u", mat: 990, lab: 0 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "Disque dur surveillance WD Purple 3 To (3,5\", SATA)", ar: "قرص صلب للمراقبة WD Purple 3 تيرابايت (3.5، SATA)", en: "WD Purple surveillance hard disk 3 TB (3.5\", SATA)", unit: "u", mat: 1330, lab: 0 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "Disque dur surveillance WD Purple 4 To (3,5\", SATA)", ar: "قرص صلب للمراقبة WD Purple 4 تيرابايت (3.5، SATA)", en: "WD Purple surveillance hard disk 4 TB (3.5\", SATA)", unit: "u", mat: 1440, lab: 0 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "Disque dur surveillance WD Purple 6 To (3,5\", SATA)", ar: "قرص صلب للمراقبة WD Purple 6 تيرابايت (3.5، SATA)", en: "WD Purple surveillance hard disk 6 TB (3.5\", SATA)", unit: "u", mat: 2190, lab: 0 },
    { trade: "cctv", trades: ["cctv", "itnet"], cat: "cctv", fr: "Disque dur surveillance WD Purple 8 To (3,5\", SATA)", ar: "قرص صلب للمراقبة WD Purple 8 تيرابايت (3.5، SATA)", en: "WD Purple surveillance hard disk 8 TB (3.5\", SATA)", unit: "u", mat: 2770, lab: 0 },
    { trade: "itnet", trades: ["itnet", "cctv"], cat: "it", fr: "Bobine câble réseau UTP Cat6 305 m (intérieur/extérieur)", ar: "بكرة كابل شبكة UTP Cat6 305 م", en: "UTP Cat6 network cable roll 305 m", unit: "u", mat: 885, lab: 0 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "Bobine câble coaxial RG59 + alimentation 100 m", ar: "بكرة كابل محوري RG59 + تغذية 100 م", en: "RG59 coaxial cable + power roll 100 m", unit: "u", mat: 248, lab: 0 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "Boîtier d'alimentation 12V 5A 4 canaux pour caméras", ar: "صندوق تغذية 12 فولط 5 أمبير 4 قنوات للكاميرات", en: "12 V 5 A 4-channel camera power box", unit: "u", mat: 98, lab: 0 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "Connecteurs BNC mâle à compression (lot de 10)", ar: "موصلات BNC ذكر بالضغط (10 قطع)", en: "BNC male compression connectors (pack of 10)", unit: "u", mat: 120, lab: 0 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-1280ZJ-XS — Boîte de jonction Hikvision pour caméra", ar: "DS-1280ZJ-XS — علبة توصيل Hikvision للكاميرا", en: "DS-1280ZJ-XS — Hikvision junction box for camera", unit: "u", mat: 145, lab: 0 },
    { trade: "itnet", trades: ["itnet", "cctv"], cat: "it", fr: "LS108GP — Switch PoE 8 ports gigabit TP-Link", ar: "LS108GP — سويتش PoE 8 منافذ جيغابت TP-Link", en: "LS108GP — TP-Link 8-port gigabit PoE switch", unit: "u", mat: 699, lab: 100 },
    { trade: "itnet", trades: ["itnet", "cctv"], cat: "it", fr: "DS-D5022F2-2V2 — Moniteur Hikvision 22\" Full HD", ar: "DS-D5022F2-2V2 — شاشة Hikvision 22 بوصة Full HD", en: "DS-D5022F2-2V2 — Hikvision 22\" Full HD monitor", unit: "u", mat: 950, lab: 0 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE76D0T-EXLMF — Caméra dôme analogique 2 MP ColorVu Hikvision (couleur la nuit, IR 20 m)", ar: "DS-2CE76D0T-EXLMF — كاميرا داخلية دوم أنالوج 2 ميغابيكسل ColorVu Hikvision (ملونة فالليل، أشعة 20 م)", en: "DS-2CE76D0T-EXLMF — Hikvision analogue dome camera 2 MP ColorVu (colour at night, IR 20 m)", unit: "u", mat: 170, lab: 100 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE16D0T-EXLF — Caméra bullet analogique 2 MP ColorVu Hikvision (IR 20 m, IP67)", ar: "DS-2CE16D0T-EXLF — كاميرا خارجية أنالوج 2 ميغابيكسل ColorVu Hikvision (أشعة 20 م، IP67)", en: "DS-2CE16D0T-EXLF — Hikvision analogue bullet camera 2 MP ColorVu (IR 20 m, IP67)", unit: "u", mat: 198, lab: 100 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE5AD8T-VPIT3ZF — Caméra dôme analogique 2 MP varifocale motorisée Hikvision (anti-vandal, IR 60 m)", ar: "DS-2CE5AD8T-VPIT3ZF — كاميرا داخلية دوم أنالوج 2 ميغابيكسل بعدسة متحركة Hikvision (مضادة للتخريب، أشعة 60 م)", en: "DS-2CE5AD8T-VPIT3ZF — Hikvision analogue dome camera 2 MP motorised varifocal (vandal-proof, IR 60 m)", unit: "u", mat: 810, lab: 120 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE76K0T-EXLMF — Caméra turret analogique 3K Hikvision (hybride lumière, IP67)", ar: "DS-2CE76K0T-EXLMF — كاميرا توريط أنالوج 3K Hikvision (ضوء هجين، IP67)", en: "DS-2CE76K0T-EXLMF — Hikvision analogue turret camera 3K (hybrid light, IP67)", unit: "u", mat: 231, lab: 100 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE76K0T-LMFS — Caméra dôme analogique 3K Hikvision (audio, couleur la nuit)", ar: "DS-2CE76K0T-LMFS — كاميرا داخلية دوم أنالوج 3K Hikvision (صوت، ملونة فالليل)", en: "DS-2CE76K0T-LMFS — Hikvision analogue dome camera 3K (audio, colour at night)", unit: "u", mat: 170, lab: 100 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE78K0T-LTS — Caméra turret analogique 3K Hikvision (audio bidirectionnel, hybride)", ar: "DS-2CE78K0T-LTS — كاميرا توريط أنالوج 3K Hikvision (صوت في الاتجاهين، هجين)", en: "DS-2CE78K0T-LTS — Hikvision analogue turret camera 3K (two-way audio, hybrid light)", unit: "u", mat: 371, lab: 110 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE16K0T-LTS — Caméra bullet analogique 3K Hikvision (audio bidirectionnel, IP67)", ar: "DS-2CE16K0T-LTS — كاميرا خارجية أنالوج 3K Hikvision (صوت في الاتجاهين، IP67)", en: "DS-2CE16K0T-LTS — Hikvision analogue bullet camera 3K (two-way audio, IP67)", unit: "u", mat: 370, lab: 110 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE70KF0T-LMFS — Caméra dôme analogique 3K ColorVu Hikvision (audio, couleur la nuit)", ar: "DS-2CE70KF0T-LMFS — كاميرا داخلية دوم أنالوج 3K ColorVu Hikvision (صوت، ملونة فالليل)", en: "DS-2CE70KF0T-LMFS — Hikvision analogue dome camera 3K ColorVu (audio, colour at night)", unit: "u", mat: 380, lab: 110 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE72KF3TP-DLS — Caméra turret analogique 4K ColorVu Hikvision (projecteur, audio)", ar: "DS-2CE72KF3TP-DLS — كاميرا توريط أنالوج 4K ColorVu Hikvision (ضوء قوي، صوت)", en: "DS-2CE72KF3TP-DLS — Hikvision analogue turret camera 4K ColorVu (spotlight, audio)", unit: "u", mat: 780, lab: 120 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE76H0T-ITMF — Caméra dôme analogique 5 MP Hikvision (IR 20 m, IP67)", ar: "DS-2CE76H0T-ITMF — كاميرا داخلية دوم أنالوج 5 ميغابيكسل Hikvision (أشعة 20 م، IP67)", en: "DS-2CE76H0T-ITMF — Hikvision analogue dome camera 5 MP (IR 20 m, IP67)", unit: "u", mat: 480, lab: 110 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE10KF0T-LFS — Caméra bullet analogique 5 MP ColorVu Hikvision (audio, IR 40 m)", ar: "DS-2CE10KF0T-LFS — كاميرا خارجية أنالوج 5 ميغابيكسل ColorVu Hikvision (صوت، أشعة 40 م)", en: "DS-2CE10KF0T-LFS — Hikvision analogue bullet camera 5 MP ColorVu (audio, IR 40 m)", unit: "u", mat: 420, lab: 110 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE19H0T-IT3ZE — Caméra bullet analogique 5 MP varifocale motorisée Hikvision (IR 40 m)", ar: "DS-2CE19H0T-IT3ZE — كاميرا خارجية أنالوج 5 ميغابيكسل بعدسة متحركة Hikvision (أشعة 40 م)", en: "DS-2CE19H0T-IT3ZE — Hikvision analogue bullet camera 5 MP motorised varifocal (IR 40 m)", unit: "u", mat: 1000, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE5AH0T-VPIT3ZE — Caméra dôme analogique 5 MP varifocale motorisée Hikvision (anti-vandal, IR 40 m)", ar: "DS-2CE5AH0T-VPIT3ZE — كاميرا داخلية دوم أنالوج 5 ميغابيكسل بعدسة متحركة Hikvision (مضادة للتخريب، أشعة 40 م)", en: "DS-2CE5AH0T-VPIT3ZE — Hikvision analogue dome camera 5 MP motorised varifocal (vandal-proof, IR 40 m)", unit: "u", mat: 1250, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE16U1T-ITF — Caméra bullet analogique 8 MP Hikvision (IR 40 m, IP67)", ar: "DS-2CE16U1T-ITF — كاميرا خارجية أنالوج 8 ميغابيكسل Hikvision (أشعة 40 م، IP67)", en: "DS-2CE16U1T-ITF — Hikvision analogue bullet camera 8 MP (IR 40 m, IP67)", unit: "u", mat: 800, lab: 110 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE19U1T-IT3ZF — Caméra bullet analogique 8 MP varifocale motorisée Hikvision (IR 60 m)", ar: "DS-2CE19U1T-IT3ZF — كاميرا خارجية أنالوج 8 ميغابيكسل بعدسة متحركة Hikvision (أشعة 60 م)", en: "DS-2CE19U1T-IT3ZF — Hikvision analogue bullet camera 8 MP motorised varifocal (IR 60 m)", unit: "u", mat: 1019, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE79U7T-AIT3ZF — Caméra turret analogique 8 MP motorisée Hikvision (IR 60 m)", ar: "DS-2CE79U7T-AIT3ZF — كاميرا توريط أنالوج 8 ميغابيكسل بعدسة متحركة Hikvision (أشعة 60 م)", en: "DS-2CE79U7T-AIT3ZF — Hikvision analogue turret camera 8 MP motorised (IR 60 m)", unit: "u", mat: 1710, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE5AU1T-VPIT3ZF — Caméra dôme analogique 8 MP varifocale motorisée Hikvision (anti-vandal, IR 60 m)", ar: "DS-2CE5AU1T-VPIT3ZF — كاميرا داخلية دوم أنالوج 8 ميغابيكسل بعدسة متحركة Hikvision (مضادة للتخريب، أشعة 60 م)", en: "DS-2CE5AU1T-VPIT3ZF — Hikvision analogue dome camera 8 MP motorised varifocal (vandal-proof, IR 60 m)", unit: "u", mat: 1430, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE76U0T-LMF — Caméra dôme analogique 8 MP Hikvision (hybride lumière, IP67)", ar: "DS-2CE76U0T-LMF — كاميرا داخلية دوم أنالوج 8 ميغابيكسل Hikvision (ضوء هجين، IP67)", en: "DS-2CE76U0T-LMF — Hikvision analogue dome camera 8 MP (hybrid light, IP67)", unit: "u", mat: 370, lab: 110 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CE59U7T-AVPIT3ZF — Caméra dôme analogique 8 MP varifocale motorisée Hikvision (IR 60 m, anti-vandal)", ar: "DS-2CE59U7T-AVPIT3ZF — كاميرا داخلية دوم أنالوج 8 ميغابيكسل بعدسة متحركة Hikvision (أشعة 60 م)", en: "DS-2CE59U7T-AVPIT3ZF — Hikvision analogue dome camera 8 MP motorised varifocal (IR 60 m, vandal-proof)", unit: "u", mat: 1740, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1123G0E-I — Caméra IP dôme 2 MP Hikvision (IR 30 m, PoE)", ar: "DS-2CD1123G0E-I — كاميرا IP داخلية دوم 2 ميغابيكسل Hikvision (أشعة 30 م، PoE)", en: "DS-2CD1123G0E-I — Hikvision IP dome camera 2 MP (IR 30 m, PoE)", unit: "u", mat: 409, lab: 120 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1043G0-I — Caméra IP bullet 4 MP Hikvision (IR 30 m, WDR 120 dB, PoE)", ar: "DS-2CD1043G0-I — كاميرا IP خارجية 4 ميغابيكسل Hikvision (أشعة 30 م، WDR، PoE)", en: "DS-2CD1043G0-I — Hikvision IP bullet camera 4 MP (IR 30 m, WDR 120 dB, PoE)", unit: "u", mat: 590, lab: 120 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1027G0-L — Caméra IP bullet 2 MP ColorVu Hikvision (couleur la nuit, PoE)", ar: "DS-2CD1027G0-L — كاميرا IP خارجية 2 ميغابيكسل ColorVu Hikvision (ملونة فالليل، PoE)", en: "DS-2CD1027G0-L — Hikvision IP bullet camera 2 MP ColorVu (colour at night, PoE)", unit: "u", mat: 545, lab: 120 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1057G0-L — Caméra IP bullet 5 MP ColorVu Hikvision (couleur la nuit, PoE)", ar: "DS-2CD1057G0-L — كاميرا IP خارجية 5 ميغابيكسل ColorVu Hikvision (ملونة فالليل، PoE)", en: "DS-2CD1057G0-L — Hikvision IP bullet camera 5 MP ColorVu (colour at night, PoE)", unit: "u", mat: 730, lab: 120 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1067G2-L — Caméra IP bullet 6 MP ColorVu Hikvision (couleur la nuit, PoE)", ar: "DS-2CD1067G2-L — كاميرا IP خارجية 6 ميغابيكسل ColorVu Hikvision (ملونة فالليل، PoE)", en: "DS-2CD1067G2-L — Hikvision IP bullet camera 6 MP ColorVu (colour at night, PoE)", unit: "u", mat: 820, lab: 120 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1367G2-L — Caméra IP dôme 6 MP ColorVu Hikvision (couleur la nuit, PoE)", ar: "DS-2CD1367G2-L — كاميرا IP داخلية دوم 6 ميغابيكسل ColorVu Hikvision (ملونة فالليل، PoE)", en: "DS-2CD1367G2-L — Hikvision IP dome camera 6 MP ColorVu (colour at night, PoE)", unit: "u", mat: 799, lab: 120 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1083G2-LIU — Caméra IP bullet 8 MP Hikvision (hybride, micro, PoE)", ar: "DS-2CD1083G2-LIU — كاميرا IP خارجية 8 ميغابيكسل Hikvision (ضوء هجين، ميكرو، PoE)", en: "DS-2CD1083G2-LIU — Hikvision IP bullet camera 8 MP (hybrid light, mic, PoE)", unit: "u", mat: 920, lab: 130 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1183G2-LIU — Caméra IP dôme 8 MP Hikvision (hybride, micro, PoE)", ar: "DS-2CD1183G2-LIU — كاميرا IP داخلية دوم 8 ميغابيكسل Hikvision (ضوء هجين، ميكرو، PoE)", en: "DS-2CD1183G2-LIU — Hikvision IP dome camera 8 MP (hybrid light, mic, PoE)", unit: "u", mat: 900, lab: 130 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1623G0-IZ — Caméra IP bullet 2 MP varifocale motorisée Hikvision (2,8-12 mm, PoE)", ar: "DS-2CD1623G0-IZ — كاميرا IP خارجية 2 ميغابيكسل بعدسة متحركة Hikvision (2.8-12 ملم، PoE)", en: "DS-2CD1623G0-IZ — Hikvision IP bullet camera 2 MP motorised varifocal (2.8-12 mm, PoE)", unit: "u", mat: 1085, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1653G0-IZ — Caméra IP bullet 5 MP varifocale motorisée Hikvision (2,8-12 mm, PoE)", ar: "DS-2CD1653G0-IZ — كاميرا IP خارجية 5 ميغابيكسل بعدسة متحركة Hikvision (2.8-12 ملم، PoE)", en: "DS-2CD1653G0-IZ — Hikvision IP bullet camera 5 MP motorised varifocal (2.8-12 mm, PoE)", unit: "u", mat: 1340, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1763G2-LIZU — Caméra IP dôme 6 MP varifocale motorisée Hikvision (2,8-12 mm, micro)", ar: "DS-2CD1763G2-LIZU — كاميرا IP داخلية دوم 6 ميغابيكسل بعدسة متحركة Hikvision (2.8-12 ملم، ميكرو)", en: "DS-2CD1763G2-LIZU — Hikvision IP dome camera 6 MP motorised varifocal (2.8-12 mm, mic)", unit: "u", mat: 1420, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1063G2-LIUF-SL — Caméra IP bullet 6 MP Hikvision (audio 2 voies, projecteur et sirène)", ar: "DS-2CD1063G2-LIUF-SL — كاميرا IP خارجية 6 ميغابيكسل Hikvision (صوت في الاتجاهين، ضوء وإنذار)", en: "DS-2CD1063G2-LIUF-SL — Hikvision IP bullet camera 6 MP (two-way audio, strobe and siren)", unit: "u", mat: 760, lab: 130 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD1383G2-LIUF-SL — Caméra IP dôme 8 MP Hikvision (audio 2 voies, projecteur et sirène)", ar: "DS-2CD1383G2-LIUF-SL — كاميرا IP داخلية دوم 8 ميغابيكسل Hikvision (صوت في الاتجاهين، ضوء وإنذار)", en: "DS-2CD1383G2-LIUF-SL — Hikvision IP dome camera 8 MP (two-way audio, strobe and siren)", unit: "u", mat: 1299, lab: 130 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2955G0-ISU — Caméra IP fisheye 5 MP Hikvision (vue 180°, audio, PoE)", ar: "DS-2CD2955G0-ISU — كاميرا IP فيشاي 5 ميغابيكسل Hikvision (رؤية 180 درجة، صوت، PoE)", en: "DS-2CD2955G0-ISU — Hikvision IP fisheye camera 5 MP (180° view, audio, PoE)", unit: "u", mat: 2050, lab: 180 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2T46G2-4I — Caméra IP bullet 4 MP AcuSense Hikvision (détection personne/véhicule, PoE)", ar: "DS-2CD2T46G2-4I — كاميرا IP خارجية 4 ميغابيكسل AcuSense Hikvision (تمييز الأشخاص والعربيات، PoE)", en: "DS-2CD2T46G2-4I — Hikvision IP bullet camera 4 MP AcuSense (person/vehicle detection, PoE)", unit: "u", mat: 2200, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2643G2-IZS — Caméra IP bullet 4 MP AcuSense varifocale motorisée Hikvision", ar: "DS-2CD2643G2-IZS — كاميرا IP خارجية 4 ميغابيكسل AcuSense بعدسة متحركة Hikvision", en: "DS-2CD2643G2-IZS — Hikvision IP bullet camera 4 MP AcuSense motorised varifocal", unit: "u", mat: 1659, lab: 170 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2743G2-IZS — Caméra IP dôme 4 MP AcuSense varifocale motorisée Hikvision", ar: "DS-2CD2743G2-IZS — كاميرا IP داخلية دوم 4 ميغابيكسل AcuSense بعدسة متحركة Hikvision", en: "DS-2CD2743G2-IZS — Hikvision IP dome camera 4 MP AcuSense motorised varifocal", unit: "u", mat: 2530, lab: 170 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2766G2-IZS — Caméra IP dôme 6 MP AcuSense varifocale motorisée Hikvision", ar: "DS-2CD2766G2-IZS — كاميرا IP داخلية دوم 6 ميغابيكسل AcuSense بعدسة متحركة Hikvision", en: "DS-2CD2766G2-IZS — Hikvision IP dome camera 6 MP AcuSense motorised varifocal", unit: "u", mat: 3510, lab: 170 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2783G2-IZS — Caméra IP dôme 8 MP AcuSense varifocale motorisée Hikvision", ar: "DS-2CD2783G2-IZS — كاميرا IP داخلية دوم 8 ميغابيكسل AcuSense بعدسة متحركة Hikvision", en: "DS-2CD2783G2-IZS — Hikvision IP dome camera 8 MP AcuSense motorised varifocal", unit: "u", mat: 1550, lab: 170 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2186G2-ISU — Caméra IP dôme 8 MP AcuSense Hikvision (fixe, audio, PoE)", ar: "DS-2CD2186G2-ISU — كاميرا IP داخلية دوم 8 ميغابيكسل AcuSense Hikvision (ثابتة، صوت، PoE)", en: "DS-2CD2186G2-ISU — Hikvision IP dome camera 8 MP AcuSense (fixed, audio, PoE)", unit: "u", mat: 3060, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2T86G2-4I — Caméra IP bullet 8 MP AcuSense Hikvision (détection personne/véhicule)", ar: "DS-2CD2T86G2-4I — كاميرا IP خارجية 8 ميغابيكسل AcuSense Hikvision (تمييز الأشخاص والعربيات)", en: "DS-2CD2T86G2-4I — Hikvision IP bullet camera 8 MP AcuSense (person/vehicle detection)", unit: "u", mat: 3360, lab: 150 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2646G2-IZSU/SL — Caméra IP bullet 4 MP AcuSense Hikvision (audio 2 voies, projecteur et sirène)", ar: "DS-2CD2646G2-IZSU/SL — كاميرا IP خارجية 4 ميغابيكسل AcuSense Hikvision (صوت في الاتجاهين، ضوء وإنذار)", en: "DS-2CD2646G2-IZSU/SL — Hikvision IP bullet camera 4 MP AcuSense (two-way audio, strobe and siren)", unit: "u", mat: 3620, lab: 180 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2686G2-IZSU/SL — Caméra IP bullet 8 MP AcuSense Hikvision (audio 2 voies, projecteur et sirène)", ar: "DS-2CD2686G2-IZSU/SL — كاميرا IP خارجية 8 ميغابيكسل AcuSense Hikvision (صوت في الاتجاهين، ضوء وإنذار)", en: "DS-2CD2686G2-IZSU/SL — Hikvision IP bullet camera 8 MP AcuSense (two-way audio, strobe and siren)", unit: "u", mat: 5130, lab: 180 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD2366G2P-ISU/SL — Caméra IP turret 6 MP panoramique 180° Hikvision (AcuSense, audio, sirène)", ar: "DS-2CD2366G2P-ISU/SL — كاميرا IP توريط 6 ميغابيكسل بانورامية 180 درجة Hikvision (AcuSense، صوت، إنذار)", en: "DS-2CD2366G2P-ISU/SL — Hikvision IP turret camera 6 MP panoramic 180° (AcuSense, audio, siren)", unit: "u", mat: 1609, lab: 200 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2CD6825G0/C-I — Caméra IP dual-lens 2 MP Hikvision (comptage de personnes, analyse de flux)", ar: "DS-2CD6825G0/C-I — كاميرا IP بعدستين 2 ميغابيكسل Hikvision (إحصاء الأشخاص، تحليل الحركة)", en: "DS-2CD6825G0/C-I — Hikvision IP dual-lens camera 2 MP (people counting, flow analysis)", unit: "u", mat: 5500, lab: 250 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2AE4225TI-D — Caméra PTZ analogique 4\" 2 MP Hikvision (zoom 25x, IR 100 m)", ar: "DS-2AE4225TI-D — كاميرا PTZ أنالوج 4 بوصة 2 ميغابيكسل Hikvision (زوم 25x، أشعة 100 م)", en: "DS-2AE4225TI-D — Hikvision analogue PTZ camera 4\" 2 MP (25x zoom, IR 100 m)", unit: "u", mat: 3055, lab: 300 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2DE4225IW-DE — Caméra PTZ IP 4\" 2 MP DarkFighter Hikvision (zoom 25x, IR 100 m)", ar: "DS-2DE4225IW-DE — كاميرا PTZ IP 4 بوصة 2 ميغابيكسل DarkFighter Hikvision (زوم 25x، أشعة 100 م)", en: "DS-2DE4225IW-DE — Hikvision IP PTZ camera 4\" 2 MP DarkFighter (25x zoom, IR 100 m)", unit: "u", mat: 5100, lab: 350 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2DE5225W-AE — Caméra PTZ IP 5\" 2 MP DarkFighter Hikvision (zoom 25x, IR 150 m)", ar: "DS-2DE5225W-AE — كاميرا PTZ IP 5 بوصة 2 ميغابيكسل DarkFighter Hikvision (زوم 25x، أشعة 150 م)", en: "DS-2DE5225W-AE — Hikvision IP PTZ camera 5\" 2 MP DarkFighter (25x zoom, IR 150 m)", unit: "u", mat: 7370, lab: 350 },
    { trade: "cctv", trades: ["cctv"], cat: "cctv", fr: "DS-2DF8425IX-AEL — Caméra PTZ IP 8\" 4 MP Hikvision (zoom 25x, IR 200 m, laser)", ar: "DS-2DF8425IX-AEL — كاميرا PTZ IP 8 بوصة 4 ميغابيكسل Hikvision (زوم 25x، أشعة 200 م)", en: "DS-2DF8425IX-AEL — Hikvision IP PTZ camera 8\" 4 MP (25x zoom, IR 200 m)", unit: "u", mat: 16660, lab: 400 },
  ];

  /* ---------- exemples ---------- */
  function days(n) {
    var d = new Date(Date.now() + n * 86400000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function id(p, n) { return p + '-' + n + '-' + Math.random().toString(36).slice(2, 7); }


  /* Modèles de devis par métier : conditions et note d'introduction, dans les trois langues.
     Le devis garde sa propre langue de document ; ces textes servent de base modifiable. */
  D.profTemplates = [
    { id: 'pt-general', trade: 'renovation', name: { fr: 'Rénovation générale', ar: 'الترميم الشامل', en: 'General renovation' },
      terms: {
        fr: 'Prix en dirhams hors taxes. Acompte de 30 % à la commande, solde à la réception des travaux. Délai convenu au démarrage du chantier. Sont exclus : travaux électriques et de plomberie non décrits ci-dessus, autorisations administratives, évacuation des gravats au-delà de la benne prévue. Toute modification du devis fait l\'objet d\'un avenant écrit.',
        ar: 'الأثمنة بالدرهم بدون TVA. تسبيق 30% عند الطلب، والباقي عند تسليم الأشغال. المدة المتفق عليها كتبدا مع الورش. خارج هاد الديفي: الأشغال الكهربائية والصحية اللي ما مذكورة، الرخص الإدارية، ونقل الأنقاض فوق الحاوية المتفق عليها. كل تبديل كيتدار فيه ملحق مكتوب.',
        en: 'Prices in dirhams excluding tax. 30% deposit on order, balance on completion. Lead time agreed at site start. Excluded: electrical and plumbing work not described above, administrative permits, rubble removal beyond the agreed skip. Any change is made by written amendment.' },
      notes: {
        fr: 'Merci de nous confirmer votre accord par écrit pour lancer la planification du chantier.',
        ar: 'شكرا تأكد لينا الموافقة كتابيا باش نبداو برمجة الورش.',
        en: 'Please confirm your approval in writing so we can schedule the site.' } },
    { id: 'pt-masonry', trade: 'masonry', name: { fr: 'Maçonnerie', ar: 'البناء', en: 'Masonry' },
      terms: {
        fr: 'Prix en dirhams hors taxes. Le béton est dosé selon les règles de l\'art ; les essais d\'écrasement éventuels sont à la charge du client. Le délai de séchage avant finitions n\'est pas compris dans le délai de réalisation. Le client fournit l\'eau et l\'électricité de chantier.',
        ar: 'الأثمنة بالدرهم بدون TVA. الخرسانة بالجرعة التقنية المعتمدة؛ اختبارات الضغط على حساب الزبون. مدة التجفيف قبل التشطيبات ما داخلة فمدة الإنجاز. الزبون كيوفر الماء والكهرباء فالورش.',
        en: 'Prices in dirhams excluding tax. Concrete is batched to standard practice; any crush tests are at the client\'s cost. Curing time before finishes is not included in the completion period. The client provides water and site power.' },
      notes: {
        fr: 'Le métré a été établi sur la base des plans fournis ; toute différence sur site sera reprise par avenant.',
        ar: 'القياس تدار على أساس التصاميم اللي تعطاو؛ أي فرق فالورش كيتصلح بملحق.',
        en: 'Quantities are based on the drawings provided; any site difference is handled by amendment.' } },
    { id: 'pt-plumbing', trade: 'plumbing', name: { fr: 'Plomberie & sanitaire', ar: 'الصنابير والصرف', en: 'Plumbing & sanitary' },
      terms: {
        fr: 'Prix en dirhams hors taxes. Les appareils sanitaires sont garantis par leur fabricant, la pose par nous pendant 12 mois. Essais d\'étanchéité réalisés devant le client avant fermeture des murs. La démolition des existants est incluse uniquement si elle est décrite ci-dessus.',
        ar: 'الأثمنة بالدرهم بدون TVA. الأجهزة الصحية عندها ضمان المصنع، والتركيب عندنا 12 شهر. اختبارات الضد للماء كتدار قدام الزبون قبل تسد الحيوط. الهدم ما داخلش إلا كان مذكور فوق.',
        en: 'Prices in dirhams excluding tax. Sanitaryware carries the manufacturer warranty, installation 12 months by us. Leak tests are done in front of the client before walls are closed. Demolition of existing work is included only where described above.' },
      notes: {
        fr: 'Prévoir l\'accès aux colonnes et l\'arrêt général d\'eau pendant la durée des raccordements.',
        ar: 'خاص يكون الدخول للأعمدة وقطع الماء العام مدة التوصيلات.',
        en: 'Please arrange access to the risers and the main water shut-off during connections.' } },
    { id: 'pt-electrical', trade: 'electrical', name: { fr: 'Installations électriques', ar: 'الكهرباء', en: 'Electrical' },
      terms: {
        fr: 'Prix en dirhams hors taxes. L\'installation est réalisée selon la norme NF C 15-100 applicable au Maroc. Le tableau et les protections sont dimensionnés pour la puissance souscrite indiquée par le client. La mise en service par le distributeur reste à la charge du client.',
        ar: 'الأثمنة بالدرهم بدون TVA. التركيب كيتدار حسب المعيار المعمول به فالمغرب. اللوحة والحمايات كتحسب على أساس القدرة اللي كيعطيها الزبون. التشغيل من طرف الموزع على حساب الزبون.',
        en: 'Prices in dirhams excluding tax. Installation follows the standard applied in Morocco. The board and protections are sized for the subscribed power stated by the client. Energising by the utility is at the client\'s cost.' },
      notes: {
        fr: 'Les plans de repérage des circuits sont remis en fin de chantier.',
        ar: 'مخططات الدارات كتسلم فآخر الورش.',
        en: 'Circuit identification drawings are handed over at the end of the job.' } },
    { id: 'pt-painting', trade: 'painting', name: { fr: 'Peinture & décoration', ar: 'الصباغة والديكور', en: 'Painting & decoration' },
      terms: {
        fr: 'Prix en dirhams hors taxes. Deux couches comprises sur support sain ; la reprise des fissures profondes et l\'enduit général sont facturés en supplément. La teinte est validée sur un échantillon avant application. Les meubles et sols sont protégés, leur déplacement n\'est pas compris.',
        ar: 'الأثمنة بالدرهم بدون TVA. جوج طبقات على سطح سليم؛ إصلاح الشقوق العميقة والجيبس العام كيتحسب زايد. اللون كيتأكد على عينة قبل الصباغة. الأثاث والأرضية كيتغطاو، ولكن نقلهم ماشي داخل.',
        en: 'Prices in dirhams excluding tax. Two coats on sound surfaces; deep crack repair and full skim are extra. The colour is approved on a sample first. Furniture and floors are protected; moving them is not included.' },
      notes: {
        fr: 'Le délai indiqué suppose un local vide et accessible pendant toute la durée des travaux.',
        ar: 'المدة المذكورة كتفترض بلاصة خاوية ومتاحة طوال مدة الأشغال.',
        en: 'The stated period assumes an empty, accessible space for the whole duration.' } },
    { id: 'pt-tiling', trade: 'tiling', name: { fr: 'Carrelage & revêtement', ar: 'الزليج والأرضيات', en: 'Tiling & flooring' },
      terms: {
        fr: 'Prix en dirhams hors taxes, pose comprise, carrelage fourni par le client sauf mention contraire. Prévoir 10 % de chutes. La planéité du support est vérifiée avant pose ; un ragréage nécessaire est facturé en supplément.',
        ar: 'الأثمنة بالدرهم بدون TVA، التركيب داخل، والزليج كيجيبو الزبون إلا كان مذكور العكس. خاص 10% زيادة على الهدر. استواء السطح كيتشاف قبل التركيب؛ وإلا خاص تسوية كتتحسب زايد.',
        en: 'Prices in dirhams excluding tax, laying included, tiles supplied by the client unless stated. Allow 10% for cuts and waste. Substrate flatness is checked first; levelling needed is charged extra.' },
      notes: {
        fr: 'Les joints et la finition des angles sont compris dans la prestation décrite.',
        ar: 'الشقوق وتشطيب الزوايا داخلين فالأشغال المذكورة.',
        en: 'Jointing and corner finishing are included in the scope described.' } },
    { id: 'pt-alu', trade: 'alu', name: { fr: 'Aluminium & PVC', ar: 'الألمنيوم و PVC', en: 'Aluminium & PVC' },
      terms: {
        fr: 'Prix en dirhams hors taxes. Délai de fabrication de 15 à 25 jours ouvrés après validation des mesures. Les mesures sont prises sur site après dépose ; toute modification après lancement de fabrication est facturée. Vitrage standard 4 mm, sauf indication contraire.',
        ar: 'الأثمنة بالدرهم بدون TVA. مدة الصنع من 15 ل 25 يوم خدمة بعد تأكيد القياسات. القياسات كتاخد فالورش بعد الإزالة؛ أي تبديل بعد بداية الصنع كيتحسب. الزجاج العادي 4 مم إلا كان مذكور العكس.',
        en: 'Prices in dirhams excluding tax. Manufacturing 15 to 25 working days after measurements are approved. Measurements are taken on site after removal; changes after production starts are charged. Standard 4 mm glazing unless stated.' },
      notes: {
        fr: 'La dépose et l\'évacuation des anciennes menuiseries sont incluses si mentionnées ci-dessus.',
        ar: 'إزالة ونقل الأبواب والنوافذ القديمة داخلين إلا كانو مذكورين فوق.',
        en: 'Removal and disposal of old frames are included where listed above.' } },
    { id: 'pt-hvac', trade: 'hvac', name: { fr: 'Climatisation & chauffage', ar: 'التكييف والتدفئة', en: 'Air conditioning & heating' },
      terms: {
        fr: 'Prix en dirhams hors taxes. Matériel garanti 24 mois par le fabricant, main-d\'oeuvre 12 mois. La puissance est calculée sur les volumes et l\'exposition indiqués par le client. L\'alimentation électrique dédiée et sa protection sont à la charge du client.',
        ar: 'الأثمنة بالدرهم بدون TVA. الضمان ديال الماتيريال 24 شهر من المصنع، واليد العاملة 12 شهر. القدرة كتحسب على الحجم والتعرض اللي كيعطيهم الزبون. التغذية الكهربائية الخاصة والحماية على حساب الزبون.',
        en: 'Prices in dirhams excluding tax. Equipment carries a 24-month manufacturer warranty, labour 12 months. Capacity is calculated from the volumes and exposure stated by the client. The dedicated power supply and its protection are at the client\'s cost.' },
      notes: {
        fr: 'L\'entretien annuel n\'est pas compris ; nous pouvons proposer un contrat séparé.',
        ar: 'الصيانة السنوية ماشي داخلة؛ نقدرو نقترحو عقد بوحدو.',
        en: 'Annual servicing is not included; a separate contract can be arranged.' } },
    { id: 'pt-kitchen', trade: 'kitchen', name: { fr: 'Cuisine & salle de bain', ar: 'المطبخ والحمام', en: 'Kitchen & bathroom' },
      terms: {
        fr: 'Prix en dirhams hors taxes. Les meubles sont fabriqués sur mesure après métré contradictoire. La quincaillerie est garantie 24 mois. Les appareils électroménagers et la robinetterie décorative ne sont pas compris sauf ligne dédiée ci-dessus.',
        ar: 'الأثمنة بالدرهم بدون TVA. الخزانات كتصنع على القياس بعد القياس المشترك. الضمان ديال الحديديات 24 شهر. الأجهزة الكهربائية والصنابير الديكورية ماشي داخلين إلا كان سطر خاص فوق.',
        en: 'Prices in dirhams excluding tax. Units are made to measure after a joint survey. Hardware is guaranteed 24 months. Appliances and decorative taps are not included unless a line above says so.' },
      notes: {
        fr: 'Un acompte de 50 % est demandé à la commande pour lancer la fabrication.',
        ar: 'كنطلبو 50% تسبيق عند الطلب باش تبدا الصناعة.',
        en: 'A 50% deposit is required at order to start production.' } },
    { id: 'pt-cleaning', trade: 'cleaning', name: { fr: 'Nettoyage & maintenance', ar: 'التنظيف والصيانة', en: 'Cleaning & maintenance' },
      terms: {
        fr: 'Prix en dirhams hors taxes. Prestation ponctuelle, matériel et produits fournis. L\'eau et l\'électricité sont fournies par le client. Les taches anciennes et les surfaces dégradées ne peuvent pas être garanties.',
        ar: 'الأثمنة بالدرهم بدون TVA. خدمة وحدة، المواد والمنتجات كنجيبوهم حنا. الماء والكهرباء على الزبون. البقع القديمة والأسطح المتضررة ما كنسمناش عليها.',
        en: 'Prices in dirhams excluding tax. One-off service, equipment and products supplied by us. Water and power supplied by the client. Old stains and damaged surfaces cannot be guaranteed.' },
      notes: {
        fr: 'La prestation est réalisée en une intervention, hors week-end et jours fériés.',
        ar: 'الخدمة كتدار فمرة وحدة، بلا نهاية الأسبوع والأعياد.',
        en: 'The work is done in one visit, excluding weekends and public holidays.' } }
  ];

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
