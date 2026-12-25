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
