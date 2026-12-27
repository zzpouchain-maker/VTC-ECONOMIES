# Guide de publication Google Play — VTC-ÉCONOMIES

Tout est préparé techniquement dans votre application pour publier **VTC-ÉCONOMIES** sur Google Play sous forme de **TWA (Trusted Web Activity)** sans frais de serveur.

---

## 1. Ce qui a déjà été préparé dans le projet
- **Manifeste PWA & raccourcis Android** (`vite.config.ts`) : nom `VTC-ÉCONOMIES`, nom court `VTC-Éco`, icônes `192×192`, `512×512` et `maskable 512×512` (8-bit RGBA), thème `#030B1E`, et 3 raccourcis Android (`/?screen=add`, `/?screen=reminders`, `/?screen=simulator`).
- **Politique de confidentialité** (`/privacy.html` + lien intégré dans l'application) : page statique prête pour le champ obligatoire *Règles de confidentialité* de la Google Play Console.
- **Digital Asset Links** (`public/.well-known/assetlinks.json`) : fichier prêt pour supprimer la barre d'adresse Chrome dans l'application Android.
- **Visuels Play Store** :
  - Icône haute résolution : `play-store/icon-512x512.png` (512 × 512 px)
  - Image de présentation (*Feature Graphic*) : `play-store/feature-graphic-1024x500.png` (1024 × 500 px)

---

## 2. Étapes pour générer le fichier Android `.aab` (gratuit)

### Option A — La plus simple : via PWABuilder (sans installer Android Studio)
1. Publiez d'abord l'application web en ligne sur votre URL HTTPS finale (par exemple via le bouton **Publish** d'AI Studio ou votre hébergement).
2. Allez sur **https://www.pwabuilder.com**, collez l'URL HTTPS de votre site puis cliquez sur **Start**.
3. Cliquez sur **Package for stores** → **Android** → **Generate Package**.
   - **Package ID** : `fr.vtceconomies.app`
   - **App name** : `VTC-ÉCONOMIES`
   - **Launcher name** : `VTC-Éco`
   - **Signing key** : *New* (téléchargez et conservez précieusement le fichier `.keystore`).
4. Téléchargez le ZIP généré : il contient votre fichier **`app-release-bundle.aab`** prêt pour Google Play et le fichier **`assetlinks.json`** exact.

### Option B — En ligne de commande avec Bubblewrap
Le modèle `play-store/twa-manifest.json` est fourni : remplacez `REMPLACER_PAR_VOTRE_DOMAINE_HTTPS` par votre domaine HTTPS puis exécutez :
```bash
npx @bubblewrap/cli update
npx @bubblewrap/cli build
```

---

## 3. Activer le mode plein écran (sans barre Chrome)
1. Dans **Google Play Console** → **Configuration** → **Signature d'application par Google Play**, copiez l'**empreinte SHA-256** du certificat de signature d'application.
2. Collez cette empreinte dans `public/.well-known/assetlinks.json` à la place de `REMPLACER_PAR_EMPREINTE_SHA256_GOOGLE_PLAY_APP_SIGNING` et redéployez le site.
3. Vérifiez que `https://VOTRE_DOMAINE/.well-known/assetlinks.json` répond bien en HTTPS.

---

## 4. Textes prêts à copier dans Google Play Console

- **Nom de l'application (30 car. max)** :
  `VTC-ÉCONOMIES`

- **Description courte (80 car. max)** :
  `Suivez vos dépenses VTC, calculez votre coût au km et trouvez des économies.` *(78 caractères)*

- **Description complète (4000 car. max)** :
  ```text
  VTC-ÉCONOMIES est l'application autonome conçue pour les chauffeurs VTC qui souhaitent réduire leurs dépenses professionnelles et maîtriser le coût réel de leur véhicule, sans abonnement ni serveur.

  FONCTIONNALITÉS PRINCIPALES
  • Suivi complet des dépenses : carburant, recharge électrique, entretien (pneus, vidanges, révisions), assurance, lavage, péages et autres frais.
  • Distinction Réel vs Estimation : gardez des chiffres fiables à tout moment.
  • Gain de temps au quotidien : boutons d'ajout rapide en 1 clic, duplication d'une dépense et génération automatique des frais mensuels récurrents.
  • Rappels d'entretien et d'échéances : alertes par kilométrage ou par date (vidange, pneus, contrôle technique, assurance, carte pro VTC, visite médicale).
  • Calculs transparents : coût mensuel, coût moyen au kilomètre, consommation réelle (L/100 km ou kWh/100 km), comparaison entre deux périodes et comparaison multi-véhicules.
  • 5 simulateurs d'économies intégrés : comparer deux stations-service, véhicule thermique vs électrique, recharge à domicile vs borne publique, baisse de consommation et comparaison de contrats.
  • Rapports mensuels & bilan annuel : export CSV/JSON, import de relevés bancaires CSV (Qonto, BoursoBank, Revolut, banques françaises) et impression PDF avec part indicative d'usage professionnel.

  CONFIDENTIALITÉ ET AUTONOMIE
  Toutes vos données restent stockées localement sur votre téléphone. Aucun compte requis, aucune publicité, aucune collecte de données.

  Note importante : VTC-ÉCONOMIES est un outil d'aide à la gestion et à l'optimisation des dépenses. Il ne constitue pas un logiciel de comptabilité officielle.
  ```

- **Catégorie** : `Finance` (ou `Productivité`)
- **URL des règles de confidentialité** : `https://VOTRE_DOMAINE/privacy.html`
- **Adresse e-mail d'assistance** : `zzpouchain@gmail.com`

---

## 5. Formulaire « Sécurité des données » (Data Safety)
- L'application collecte-t-elle ou partage-t-elle des données utilisateur requises ? → **Non** (100 % stocké en local dans l'appareil).
- Accès payant / achats intégrés : à configurer dans *Prix de l'application* (ex. achat unique `14,90 €` ou gratuit selon votre choix).
- Captures d'écran à importer dans Play Console : prenez 4 à 6 captures en mode téléphone (ex. 1080×1920) directement sur Tableau de bord, Ajouter une dépense, Rappels, Simulateur et Bilan annuel.
