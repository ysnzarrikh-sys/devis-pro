# DEVIS PRO — phase 1

Devis (عروض الأسعار) pour artisans et entrepreneurs au Maroc. Application web mobile d'abord, sans serveur, sans compte en ligne : tout est enregistré dans le navigateur du téléphone.

**Phase 1 livrée ici :** inscription, profil d'entreprise, clients, constructeur de devis avec la chaîne de calcul complète, export PDF (A4) en français, arabe et anglais, interface à trois langues avec RTL arabe, données d'exemple réalistes sur trois métiers.

## Lancer en local

    python3 -m http.server 8080
    # http://localhost:8080/

Aucune dépendance, aucun build : quatre fichiers JS et une feuille de style.

## Structure

    index.html          coquille (topbar, vue, onglets, feuille modale, aperçu document)
    css/app.css         styles de l'app + styles du document A4 + règles d'impression
    js/calc.js          calculs purs (testable sous node) + nombres en lettres fr/ar/en
    js/i18n.js          traductions fr / ar / en (241 clés, mêmes clés dans les trois)
    js/data.js          métiers, unités, catégories, bibliothèque de prix indicative, exemples
    js/app.js           état, routeur, vues, constructeur de devis, document PDF

## Chaîne de calcul

Par ligne :

    coût unitaire  = matériaux + main-d'œuvre + matériel + frais divers   (par unité)
    prix de vente  = coût unitaire × (1 + marge %), ou prix saisi qui force le calcul
    total ligne    = quantité × prix de vente
    bénéfice ligne = total ligne − quantité × coût unitaire

Par devis :

    coût direct        = Σ coûts des lignes + transport + autres frais
    frais généraux     = coût direct × % (défaut 8 %)
    prix de revient    = coût direct + frais généraux
    prix de vente HT   = Σ totaux des lignes + transport + autres frais (refacturés au coût)
    remise             = % du prix de vente, ou montant (plafonné au prix de vente)
    base imposable     = prix de vente HT − remise
    TVA                = base imposable × taux saisi
    total TTC          = base imposable + TVA
    acompte            = total TTC × %
    reste à payer      = total TTC − acompte
    bénéfice           = base imposable − prix de revient
    marge sur coût     = bénéfice / prix de revient ; marge sur vente = bénéfice / base imposable

Tous les montants sont arrondis à deux décimales, ligne par ligne, puis sommés.

`js/calc.js` s'importe aussi sous node : `node -e "require('./js/calc.js')"`. Les tests de la chaîne de calcul et des nombres en lettres (38 assertions) passent.

## TVA

Aucun taux n'est codé en dur. Le champ TVA est vide par défaut dans le profil d'entreprise et sur chaque devis ; il est saisi par l'utilisateur. Tant qu'il est à 0, le devis affiche un avertissement : « TVA à 0 % — taux non défini. Vérifiez le taux applicable à votre activité. » Les taux marocains (20 % général, 10 %, 7 %, 0 % export…) ne sont pas préremplis parce qu'ils dépendent de l'activité et changent avec la loi de finances : à confirmer avec le comptable de l'utilisateur.

## Document PDF

Le bouton « PDF / Impression » ouvre un aperçu A4, puis « Enregistrer en PDF » passe par l'impression du navigateur. C'est volontaire : c'est la seule façon d'avoir du texte arabe correctement formé (liaisons, RTL) sans embarquer une bibliothèque PDF de plusieurs mégaoctets et une police arabe. Sur Android : « Enregistrer au format PDF » ; sur iPhone : imprimer puis « Partager → Enregistrer dans Fichiers ».

Cinq modèles : moderne minimal, premium construction, classique professionnel, rénovation luxe, entreprise. Le modèle ne change que la mise en forme, jamais les chiffres.

`?doc=<id-du-devis>` ouvre directement le document (utile pour imprimer sans naviguer).

## Où sont les données

Dans le `localStorage` du navigateur, sous la clé `devispro.v1`. Pas de serveur, pas d'envoi. Cela veut dire :

- un seul utilisateur, un seul téléphone, pas de synchronisation ;
- vider les données du navigateur efface tout — Réglages → Exporter une sauvegarde produit un fichier JSON à restaurer ailleurs ;
- l'« inscription » est un verrou local : le mot de passe est haché (SHA-256 + sel) et comparé sur l'appareil, ce n'est pas une authentification serveur.

## Phase 2 — ce qu'il faut

- Une base de données hébergée (Supabase, offre gratuite) pour les comptes réels, plusieurs appareils, plusieurs utilisateurs par entreprise. Cela demande un compte au nom de l'utilisateur.
- Validation des calculs côté serveur, historique des versions d'un devis, partage par lien avec approbation du client.
- Bibliothèque de prix éditable avec import CSV/Excel (la bibliothèque actuelle est indicative et sert d'aide à la saisie).

## Données d'exemple

Trois clients et trois devis (salle de bain à Casablanca en français, électricité de café en arabe, peinture de bureaux en français) sur trois métiers. Les prix de la bibliothèque sont des ordres de grandeur de décembre 2026, à corriger avec les prix réels des fournisseurs : ils sont marqués comme indicatifs et ne doivent pas être présentés comme officiels.

## Phase 2 — comptes et synchronisation (Supabase)

Un compte (e-mail + mot de passe) permet de retrouver les mêmes devis, clients et données d'entreprise sur le téléphone et sur l'ordinateur.

- **Le local reste la source de vérité.** Chaque écriture va d'abord dans le stockage du téléphone. La synchronisation part 1,2 s après, et seulement si un compte est connecté. Hors ligne ou sans compte, l'application fonctionne exactement comme en phase 1.
- **Fusion par enregistrement.** Deux appareils qui modifient des devis différents ne s'écrasent pas : chaque client et chaque devis porte un horodatage (`u`) et la version la plus récente gagne. Les suppressions sont conservées (tombstones dans `del`) pour qu'un devis supprimé ne revienne pas depuis l'autre appareil.
- **Isolation.** Une seule table `public.docs (user_id, key, data jsonb, updated_at)`, RLS activée : chaque utilisateur ne lit et n'écrit que ses propres lignes (`auth.uid() = user_id`). La clé publique du projet est dans `js/sync.js` ; sans connexion, l'API répond 401.
- **Configuration du projet** : org « Zytech », projet « devis-pro », plan Free, région Europe. Confirmation d'e-mail désactivée à l'inscription (l'utilisateur crée son compte dans l'application sans passer par sa boîte mail).
- **Fichiers** : `js/sync.js` (aucune dépendance, `fetch`), écran de connexion à deux modes (« Compte (synchronisé) » / « Cet appareil »), carte « Synchronisation » dans Réglages (état, Synchroniser maintenant, se déconnecter).
- **Limites connues** : pas encore de récupération de mot de passe par e-mail, pas de partage entre plusieurs personnes, pas de photos d'entreprise synchronisées au-delà de la taille d'un document JSON (les images sont compressées avant stockage).

## Phase 2 (suite) — bibliothèque de prix, modèles de métier, historique

**Bibliothèque de prix.** Chaque devis se construit en piochant des articles au lieu de retaper des prix. 81 articles de départ couvrent les 16 métiers (maçonnerie, plomberie, électricité, peinture, carrelage, menuiserie, aluminium/PVC, plâtrerie, étanchéité, toiture, climatisation, cuisine & bain, rénovation, espaces verts, nettoyage, soudure), avec nom en trois langues, unité, prix matériaux et main-d'œuvre au m²/ml/u. Ce sont des prix **indicatifs Casablanca, décembre 2026, en DH HT** : l'écran le dit et invite à les corriger avec les prix fournisseur. On ajoute ses propres articles et ses propres métiers ; ils se synchronisent comme le reste.

**Modèles de métier.** Dix modèles (rénovation générale, maçonnerie, plomberie, électricité, peinture, carrelage, aluminium, climatisation, cuisine & bain, nettoyage) apportent les conditions et la note d'introduction qu'un artisan envoie vraiment, dans les trois langues. Le modèle remplit `termsByLang` et `notesByLang` sur le devis ; il reste modifiable et n'écrase aucune donnée financière.

**Langue du document par devis.** `q.lang` est indépendante de la langue de l'interface : le même devis peut sortir en français, arabe (RTL) ou anglais sans que les lignes, les prix ou les totaux changent. Vérifié par test : basculer la langue laisse `sections` identique au caractère près.

**Historique et audit.** Chaque devis garde jusqu'à 40 versions : date, auteur, ce qui a changé (statut, langue, modèle, lignes ajoutées ou retirées, totaux avant/après) et une copie complète du devis à cet instant. Une version peut être restaurée. Les modifications rapprochées (moins d'une minute) sont regroupées pour ne pas noyer l'historique.

**Hors ligne.** Tout ce qui précède vit dans l'état local et se synchronise ensuite : un utilisateur sans compte garde l'application entière, bibliothèque comprise.

## Phase 3 — calculateurs, tableau de bord, assistant

**Calculateurs** (`#/calc`, aussi depuis un devis). Cinq calculs de chantier : surface (longueur × largeur + pertes), peinture (surface, couches, rendement, pots), carrelage (surface, format du carreau, pertes, carreaux par boîte), béton (volume, sacs de 50 kg, sable, gravier, acier) et main-d'œuvre (jours selon le rendement, coût au tarif journalier). Chaque résultat s'ajoute au devis ouvert en une ligne, avec l'unité qui va bien (m², L, boîtes, m³, jours). Les formules sont dans `js/tools-calc.js`, sans DOM, testées séparément.

**Tableau de bord** (`#/dash`). Ce qui est devisé, accepté, facturé, en attente, refusé, en dirhams TTC, plus le bénéfice des devis acceptés et facturés ; puis par mois sur six mois et par client. Nouveau statut **Facturé** ajouté à la liste des statuts de devis.

**Assistant** (`#/assist`, depuis un devis). On décrit le travail en une phrase ; des règles locales lisent les mots-clés de métier et la surface (« 8 m² »), puis proposent des lignes prises dans la bibliothèque de prix de l'utilisateur, quantités pré-remplies. Il ne calcule aucun prix et n'appelle aucun service : aucune clé d'API n'est nécessaire, rien ne sort du téléphone. L'écran le dit : « L'assistant propose, vous décidez » — chaque ligne peut être retirée ou sa quantité changée avant l'ajout.

## Phase 4 — factures, paiements, WhatsApp, approbation

**Factures.** Un devis accepté devient une facture en un geste, avec sa propre série (`FAC-AAMM-NNN`) et son propre PDF dans les trois langues. Les lignes sont **copiées à la conversion** : modifier le devis ensuite ne change plus la facture, et la facture garde le lien vers son devis. On peut ne facturer qu'une partie des lignes : l'écran de conversion liste les lignes, tout est coché par défaut.

**Paiements.** Sur chaque facture : date, montant, moyen (espèces, virement, chèque, autre). L'écran montre l'encaissé et le reste dû, la pastille passe à « Partielle » puis « Payée ». Le tableau de bord distingue désormais **Facturé** (total des factures), **Encaissé** (somme des paiements) et **Reste dû**.

**WhatsApp.** Un bouton sur le devis et sur la facture ouvre `wa.me` avec le numéro du client (0… devient 212…, les numéros déjà en 212 sont laissés tels quels) et un message prêt dans la langue du document : référence, montant TTC, et la phrase de relance. Aucune API, aucun compte WhatsApp Business, juste un lien.

**Approbation client.** « Approbation » enregistre la date et une note, passe le devis en Accepté et laisse une trace dans l'historique. « Bon d'approbation » produit une page à imprimer ou à envoyer : résumé des lignes, total, acompte, note du client, et deux cadres de signature (client et entreprise) avec la ligne de date.

## Phase 4 (suite) — métiers et catégories depuis la feuille article

**Créer un métier sans quitter l'article.** Dans « Nouvel article », sous le choix du métier, « + Nouveau métier » ouvre trois champs (français, arabe, anglais). On enregistre : le métier est ajouté à la liste, sélectionné dans l'article en cours, et rien de ce qui était déjà tapé n'est perdu. Même chose pour les catégories avec « + Nouvelle catégorie » : les catégories créées apparaissent dans le sélecteur de catégorie de tous les articles. Les deux sont synchronisés (`trades` et `cats` dans `js/sync.js`).

**Sélecteur d'unité et prix.** Inchangés : unité, forfait, jour, m², ml, kg, h, ens, sac (et les autres), prix matériaux et main-d'œuvre toujours modifiables ligne par ligne.

**Bibliothèque livrée.** Deux métiers prêts à l'emploi, prix indicatifs Casablanca, décembre 2026, en DH HT :

- **Caméras de surveillance** (catégorie Vidéosurveillance) : caméra dôme intérieure, caméra extérieure balle, NVR 8 canaux, disque de surveillance 1 To, câblage UTP au mètre, alimentation 12 V, configuration et remise des accès, visite d'entretien.
- **Informatique & Réseau** (catégorie du même nom) : switchs 8/16/24 ports et PoE 8/16/24, petit rack 9U, caméras dôme intérieure et extérieure, bullet, PTZ, IP 4 MP, IP 8 MP 4K, analogique HD, sans fil ; NVR 8 et 16, DVR 8, disques 1/2/4 To ; câble Cat6 et coaxial au mètre, RJ45, boîte de dérivation, goulotte, prise murale ; testeur de câble, testeur PoE, pince de mesure, multimètre ; et les lignes de main-d'œuvre (pose de caméra, tirage de câble, mise en service, formation du client).

Tout reste modifiable et supprimable comme le reste de la bibliothèque. Le bandeau de l'écran rappelle que les prix sont indicatifs.

**Mise à jour de la bibliothèque.** Les articles livrés avec l'app arrivent chez un utilisateur qui a déjà des données : `seedPrices()` ajoute seulement les articles qu'il n'a jamais eus (`S.seedN` retient le dernier article livré). Ceux qu'il a supprimés ne reviennent pas et ses corrections de prix sont gardées.

## Choix des métiers (correction demandée le 26 décembre)

**Après l'inscription, l'app demande les métiers.** L'écran « Quel est votre métier ? » liste les métiers avec leur nombre d'articles ; on en coche un ou plusieurs (par exemple Informatique & Réseau **et** Caméras de surveillance), un compteur suit la sélection, « Enregistrer » valide. Le choix est gardé dans `settings.trades` et l'écran ne revient plus. On le change depuis Réglages → « Mon métier » → « Changer ».

**La bibliothèque ne montre que ses métiers.** À l'ouverture, la pastille « Mon métier » est active : seuls les articles des métiers choisis apparaissent, avec leurs prix, et le compteur en haut dit combien. S'il a coché plusieurs métiers, une pastille par métier permet d'en isoler un. « Tous » reste en bout de rangée pour voir la bibliothèque entière, mais ce n'est jamais la vue par défaut.

**Chaque article se règle sur place.** L'article s'ouvre en feuille : nom (français, arabe, anglais), unité, prix matériaux, main-d'œuvre, catégorie. « Monter » et « Descendre » changent sa place dans son métier, et la liste suit. Le « + » ajoute un article, « + Nouveau métier » et « + Nouvelle catégorie » restent disponibles dans la même feuille.

Les prix livrés restent indicatifs (le bandeau le dit) et tout reste modifiable et supprimable.

## Catalogue Hikvision (26 décembre 2026)

43 articles Hikvision / vidéosurveillance ajoutés à la bibliothèque, répartis entre « Caméras de surveillance » et « Informatique & Réseau ». Un article peut appartenir aux deux métiers : il apparaît alors dans les deux filtres, une seule fois dans la liste (champ `trades` de l'article).

### Base des prix

Les prix sont des prix publics TTC constatés chez des revendeurs marocains le 26 décembre 2026, arrondis au dirham. Quand deux boutiques donnaient des prix différents, on a pris le milieu de la fourchette ; la référence de chaque famille est indiquée ci-dessous pour pouvoir revérifier.

| Famille | Boutiques utilisées | Exemples relevés |
| --- | --- | --- |
| Caméras analogiques Turbo HD | dartech.ma, disismaroc.com, gigabit.ma, khattabishop.ma, peaksolutions.ma | dôme 2 MP DS-2CE76D0T-EXIMF 117–140 DH, bullet 3K DS-2CE16K0T-EXLF 230 DH, bullet 5 MP DS-2CE16H0T-ITF 280 DH |
| Caméras IP (2/4/6 MP, ColorVu, varifocale, WiFi) | camerahikvisionmaroc.com, amkoy.ma, integratel.ma | bullet 2 MP DS-2CD1023G2-LIU 333 DH, dôme 4 MP DS-2CD1143G2-LIU 500 DH, varifocale 4 MP DS-2CD1643G2-LIZU 1 083 DH |
| PTZ | camerahikvisionmaroc.com, h-tech.ma | DS-2DE2A404IW-DE3 2 000 DH, DS-2DE4425IW-DE 3 333 DH, TandemVu 32x 6 667 DH |
| NVR | next-info.ma | 4 canaux 1 290 DH, 8 canaux PoE 1 790 DH, 16 canaux 2 870 DH |
| DVR | rightech.ma, hsystem.ma | 4 canaux 650 DH, 8 canaux 990 DH, 16 canaux 1 600 DH |
| Disques durs WD Purple | nadi.ma | 1 To 670 DH, 2 To 990 DH, 4 To 1 440 DH, 8 To 2 770 DH |
| Câble et accessoires | avsolution.ma, simca.ma, dartech.ma, indusmarket.ma, rightech.ma | Cat6 305 m 885 DH, RG59+alim 100 m 248 DH, boîtier 12V 5A 98 DH, BNC lot de 10 120 DH, boîte DS-1280ZJ-XS 145 DH |
| Switch PoE, moniteur | toko.ma, medyoutek.com | TP-Link LS108GP 699 DH, moniteur Hikvision 22" 950 DH |

La main-d'œuvre (`lab`) est une estimation de départ alignée sur les articles déjà présents dans la bibliothèque (100–150 DH par caméra, 180–300 DH par enregistreur, 0 sur les consommables). Ce n'est pas un prix de marché : chaque ligne reste modifiable dans l'application.

### Gamme caméras complétée (26 décembre 2026)

48 caméras Hikvision supplémentaires, une ligne par référence, ajoutées à la suite des 43 articles ci-dessus (99 articles « Caméras de surveillance » au total). Chaque famille et chaque palier de résolution vendu au Maroc y est représenté, pas le catalogue Hikvision entier. La référence reste en tête du nom, donc elle apparaît dans la liste et s'imprime sur le devis, et la recherche la trouve même partielle (« 2CD », « 2783 », « 2CE19 »).

| Famille | Références ajoutées | Fourchette relevée |
| --- | --- | --- |
| Turbo HD 2 MP (dôme, bullet, ColorVu, varifocale) | DS-2CE76D0T-EXLMF, DS-2CE16D0T-EXLF, DS-2CE5AD8T-VPIT3ZF | 170 – 810 DH |
| Turbo HD 3K / 6 MP (dôme, turret, bullet, ColorVu, audio 2 voies) | DS-2CE76K0T-EXLMF, DS-2CE76K0T-LMFS, DS-2CE78K0T-LTS, DS-2CE16K0T-LTS, DS-2CE70KF0T-LMFS | 170 – 380 DH |
| Turbo HD 4K / 8 MP (turret ColorVu, bullet, varifocale motorisée) | DS-2CE72KF3TP-DLS, DS-2CE16U1T-ITF, DS-2CE19U1T-IT3ZF, DS-2CE79U7T-AIT3ZF, DS-2CE5AU1T-VPIT3ZF, DS-2CE76U0T-LMF, DS-2CE59U7T-AVPIT3ZF | 370 – 1 740 DH |
| Turbo HD 5 MP (dôme, ColorVu, varifocale motorisée) | DS-2CE76H0T-ITMF, DS-2CE10KF0T-LFS, DS-2CE19H0T-IT3ZE, DS-2CE5AH0T-VPIT3ZE | 420 – 1 250 DH |
| IP Value / EasyIP 2-4 MP | DS-2CD1123G0E-I, DS-2CD1043G0-I | 409 – 590 DH |
| IP ColorVu (2, 5, 6 MP) | DS-2CD1027G0-L, DS-2CD1057G0-L, DS-2CD1067G2-L, DS-2CD1367G2-L | 545 – 820 DH |
| IP hybride 8 MP et audio 2 voies | DS-2CD1083G2-LIU, DS-2CD1183G2-LIU, DS-2CD1063G2-LIUF-SL, DS-2CD1383G2-LIUF-SL | 760 – 1 299 DH |
| IP varifocale motorisée 2-6 MP | DS-2CD1623G0-IZ, DS-2CD1653G0-IZ, DS-2CD1763G2-LIZU | 1 085 – 1 420 DH |
| IP fisheye 180° | DS-2CD2955G0-ISU | 2 050 DH |
| AcuSense IP 4-8 MP (fixe et motorisée, avec ou sans audio/sirène) | DS-2CD2T46G2-4I, DS-2CD2643G2-IZS, DS-2CD2743G2-IZS, DS-2CD2766G2-IZS, DS-2CD2783G2-IZS, DS-2CD2186G2-ISU, DS-2CD2T86G2-4I, DS-2CD2646G2-IZSU/SL, DS-2CD2686G2-IZSU/SL | 1 550 – 5 130 DH |
| Panoramique 180° et dual-lens | DS-2CD2366G2P-ISU/SL, DS-2CD6825G0/C-I | 1 609 – 5 500 DH |
| PTZ (analogique 4", IP 4"/5"/8", DarkFighter) | DS-2AE4225TI-D, DS-2DE4225IW-DE, DS-2DE5225W-AE, DS-2DF8425IX-AEL | 3 055 – 16 660 DH |

Boutiques relevées pour cette vague : disismaroc.com (catalogue IP et analogique, prix affichés produit par produit), rightech.ma (125 références Hikvision, prix TTC), dartech.ma, agadir-informatique.ma, wafaplus.com, camerahikvisionmaroc.com, masec.ma. Quand deux boutiques divergeaient, la ligne prend le milieu de la fourchette (exemple DS-2CD2783G2-IZS : 1 490 chez DISIS, 1 619 chez Agadir Informatique, retenu 1 550).

Deux points à savoir avant de quoter : le marché marocain est irrégulier sur les prix (un modèle 8 MP motorisé peut sortir moins cher qu'un 6 MP selon les arrivages — c'est le cas du DS-2CD2783G2-IZS face au DS-2CD2766G2-IZS), donc vérifier le prix fournisseur du jour avant d'envoyer un devis ferme. Les caméras sont classées uniquement dans « Caméras de surveillance » ; les enregistreurs, disques et câbles restent dans les deux métiers.
