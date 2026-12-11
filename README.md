# Fiches machines de l’atelier

Site statique sans base de données ni service externe. Chaque machine est décrite dans un fichier JSON ; le générateur crée l’accueil et une page HTML par machine. GitHub Pages reçoit uniquement le site HTML généré dans `dist/`.

## Prérequis et aperçu local

Il faut Node.js 20 ou plus récent. Aucune dépendance npm n’est nécessaire.

```powershell
node tools/build.mjs
python -m http.server 8000 --directory dist
```

Ouvrir ensuite `http://localhost:8000`. `localhost` sert uniquement à la prévisualisation ; ne jamais l’inscrire dans un QR code. Le dossier `dist/` est généré et ignoré par Git.

## Modifier ou ajouter une fiche

Modifier un JSON dans `data/machines/`, ou en créer un nouveau en dupliquant un des trois fichiers présents. Le nom du fichier est libre, mais le `slug` doit être unique, en minuscules sans accent ni espace. Il détermine l’URL permanente : ne pas le modifier après impression des QR codes.

Champs d’une fiche :

| Champ JSON | Contenu |
|---|---|
| `slug`, `name` | Adresse stable et nom de la machine |
| `categorie` | Catégorie de l’outil (ex. outillage électroportatif, machine-outil stationnaire) |
| `niveau_difficulte_usage` | Niveau de difficulté d’utilisation |
| `photo.src`, `photo.alt` | Chemin relatif depuis le projet, dans `assets/`, et description de l’image |
| `summary` | Présentation courte de la machine |
| `uses.description` | Description textuelle de l’utilité de la machine |
| `ppe` | EPI nécessaires |
| `operationSteps` | Comment utiliser, avec les vérifications propres à la machine |
| `practicalGuides` | Liste facultative de textes pour les gestes d’entretien/maintenance |
| `limits.cannotDo` | Limites d’utilisation |
| `manualUrl` | URL facultative de la notice fabricant |

`practicalGuides` contient directement une liste de textes. Les gestes sont générés sous forme de liste. Les champs de type liste contiennent des chaînes, par exemple `"practicalGuides": ["Remettre en charge la batterie"]`.

Pour ajouter une photo, la placer sous `assets/` puis indiquer son chemin dans `photo.src`, par exemple `"assets/perceuse.jpg"`, et renseigner son texte alternatif. Une URL d’image distante n’est pas acceptée. Une notice externe doit utiliser une URL HTTP ou HTTPS.

Les fiches de départ ont volontairement des champs vides : aucune consigne de machine n’a été inventée. Le générateur affiche les champs manquants et signale les fiches incomplètes. Les explications doivent correspondre à la référence exacte, s’appuyer sur sa notice et être relues par une personne connaissant la machine avant le déploiement.

Après chaque modification, relancer `node tools/build.mjs`. Le générateur valide les données, puis reconstruit `dist/index.html` et `dist/machines/<slug>/index.html`. Les URL QR restent de la forme `machines/<slug>/`.

## GitHub Pages

Le workflow `.github/workflows/deploy.yml` reconstruit le site puis publie `dist/` lorsque le projet autonome est placé à la racine de son propre dépôt GitHub et qu’un changement est poussé sur `master`. Il peut aussi être lancé depuis **Actions**.

1. Dans GitHub, ouvrir **Settings** → **Pages** et choisir **GitHub Actions** comme source.
2. Pousser les modifications sur `master` ou lancer le workflow.
3. Vérifier l’URL produite sur téléphone avant de créer les QR codes.

Si la branche principale porte un autre nom, modifier `branches` dans le workflow. Ce projet n’a pas encore été déployé.

## Exporter / héberger ailleurs

Conserver le projet complet pour modifier les sources JSON et regénérer le site. Pour publier sans Node.js, copier le contenu de `dist/` sur n’importe quel hébergement statique. Les fichiers générés utilisent des liens relatifs et fonctionnent depuis la racine ou un sous-chemin, y compris les URL directes des fiches.
