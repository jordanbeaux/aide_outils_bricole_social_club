# Cahier des charges — Fiches machines par QR code

## 1. Contexte et objectif

L’atelier associatif souhaite aider une personne présente devant une machine qu’elle ne connaît pas à trouver rapidement des informations pratiques sur cette machine. En scannant un QR code apposé sur l’équipement, elle doit accéder directement à sa fiche depuis son téléphone.

Le site constitue une aide à la consultation et à l’utilisation. Il ne remplace pas une démonstration, une formation ou la notice du fabricant lorsqu’elles sont nécessaires. Ce n’est ni un outil de maintenance, ni un outil de gestion de l’atelier.

## 2. Utilisateurs et parcours

**Public principal :** adhérents et visiteurs autorisés à consulter les informations de l’atelier, sans compte utilisateur.

**Parcours attendu :**

1. La personne scanne le QR code d’une machine avec son téléphone.
2. Le navigateur ouvre directement la fiche correspondant à cette machine, sans passer obligatoirement par l’accueil.
3. La personne repère la rubrique utile : usage, limites, préparatifs, utilisation, EPI, geste pratique ou notice.
4. Elle consulte des informations courtes, lisibles et adaptées à l’écran.

Une page d’accueil liste également les machines afin de permettre une recherche sans QR code.

## 3. Contenu d’une fiche machine

Chaque fiche suit la même structure. Les informations sont rédigées en français, avec des titres explicites, des phrases courtes et, si cela facilite la compréhension, des photos ou des étapes numérotées.

| Rubrique | Contenu attendu |
|---|---|
| Identification | Nom reconnaissable, photo de la machine, marque et modèle exact |
| À quoi sert-elle ? | Description courte et exemples d’utilisation appropriés |
| Limites d’utilisation | Limites essentielles |
| Avant de commencer | Vérifications propres au modèle |
| Comment l’utiliser ? | Étapes principales, dans l’ordre |
| EPI nécessaires | Équipements requis, renseignés pour la machine et l’opération concernées |
| Petits gestes pratiques | Pour chaque geste : nom, préparation, précautions, étapes et vérifications avant réutilisation |
| Notice complète | Lien facultatif vers la notice du fabricant correspondant au modèle |
| Accessoires compatibles | Facultatif et hors périmètre de la première version |

Les consignes d’utilisation, de sécurité et les gestes pratiques doivent correspondre à la référence exacte de la machine, s’appuyer sur sa notice et être relus par une personne qui la connaît. Aucun contenu générique ne doit être présenté comme une consigne validée. Les photos et documents ajoutés doivent pouvoir être publiés.

## 4. Exigences fonctionnelles

- Afficher une page d’accueil qui liste les machines et mène à leur fiche.
- Attribuer une URL stable, directe et sans authentification à chaque fiche ; le QR code pointe vers cette URL, pas vers l’accueil.
- Permettre l’ajout ou la mise à jour des fiches en modifiant les fichiers du projet, sans administration en ligne.
- Présenter les rubriques directement ou dans des blocs repliables, sans obliger à parcourir un long document.
- Permettre l’ajout facultatif de photos et de liens vers les notices.
- Maintenir les URL des fiches déjà imprimées afin d’éviter la réimpression des QR codes.

## 5. Exigences d’interface et d’accessibilité

- Approche mobile-first : le contenu doit être lisible sur un smartphone courant, en portrait.
- Titres visibles, hiérarchie régulière, contraste suffisant et zones interactives faciles à toucher.
- Navigation au clavier, focus visible, langue de document déclarée en français et lien d’accès direct au contenu.
- Les photos qui apportent une information ont un texte alternatif pertinent.
- Pas de dépendance à une vidéo, à un compte ou à une application particulière.

## 6. Contraintes techniques et publication

- Site **entièrement statique**, utilisable avec GitHub Pages : les sources comprennent des fiches JSON, des modèles HTML, du CSS et un générateur Node.js sans dépendances externes. Le générateur produit les pages HTML dans `dist/`.
- GitHub Pages ne lançant pas de code serveur, les pages sont générées au build (localement ou dans GitHub Actions) avant la publication ; aucune génération à la requête n’est nécessaire.
- Le dépôt conserve les sources modifiables et exportables. Le dossier `dist/` peut être recopié tel quel vers un autre hébergement statique sans serveur applicatif.
- Les liens, feuilles de style et médias doivent fonctionner depuis un sous-chemin GitHub Pages (site de projet), sans supposer que le site est hébergé à la racine du domaine.
- Les pages de fiche utilisent des chemins directs et persistants, par exemple `/machines/scie-sauteuse/`. Aucun QR code ne doit contenir `localhost`.
- Le déploiement GitHub Pages est automatisé depuis le dépôt. Le domaine réel n’est pas codé en dur dans les fiches ; les QR codes définitifs sont générés après publication et vérification de l’URL.
- Aucune ressource externe n’est nécessaire au fonctionnement du site.

## 7. Gestion des contenus

- Un fichier JSON représente une machine et contient toutes les rubriques de sa fiche.
- L’ajout d’une machine consiste à créer un JSON ; il n’est pas nécessaire de dupliquer ou modifier le HTML.
- Le générateur lit et valide les JSON, puis produit une page d’accueil et une page indépendante par machine, aux chemins stables basés sur le `slug`.
- Les champs incomplets doivent être signalés dans la page générée ; aucun texte technique ou consigne de sécurité ne doit être fabriqué par le générateur.
- Une personne connaissant la machine relit les contenus avant publication. Les informations doivent correspondre au modèle exact et s’appuyer sur sa notice.

## 8. Périmètre de la première version

La première version propose une structure réutilisable et trois fiches de départ : perceuse, scie sauteuse et scie à ruban. Le contenu spécifique (modèle, photo, notice, procédures et EPI) doit être collecté auprès de l’atelier avant qu’une fiche soit utilisée comme mode d’emploi.

La démarche de mise en place est progressive : renseigner les machines prioritaires dans les JSON, générer le site, faire relire les fiches, publier, tester chaque accès depuis un téléphone dans l’atelier, puis ajouter les autres JSON.

## 9. Hors périmètre

- Comptes, rôles, interface d’administration ou édition en ligne.
- Base de données, historique, planning et gestion de maintenance.
- Signalements, disponibilité des machines, interventions ou suivi des incidents.
- Rubriques administratives de validation, de responsable ou de date de revue.
- Catalogue complet d’accessoires compatibles en première version.
- Vidéos ou fonctionnalités nécessitant une connexion à un service tiers.

## 10. Critères d’acceptation

- La page d’accueil présente les trois machines initiales et un lien distinct vers chaque fiche.
- L’ajout d’un fichier JSON valide et la génération du site font apparaître automatiquement une fiche et son lien sur l’accueil.
- Une donnée JSON mal formée ou un `slug` dupliqué est signalé par le générateur, qui échoue clairement au lieu de produire un site incomplet.
- Chaque QR code de test ouvre directement la bonne fiche sur un téléphone, en Wi-Fi et en réseau mobile lorsque disponible.
- Chaque fiche a une adresse stable, y compris lorsque son contenu est modifié.
- Les pages, styles et médias se chargent lorsque le site est publié sous un sous-chemin GitHub Pages.
- Les rubriques exigées sont présentes ; toute information manquante ou non validée est clairement signalée et ne ressemble pas à une consigne réelle.
- L’affichage reste lisible sur mobile et les contrôles sont utilisables au clavier.
- Le dossier `dist/` généré peut être exporté et publié sans base de données, service tiers ou serveur applicatif.
- Les notices et images accessibles depuis une fiche s’ouvrent correctement depuis un téléphone.
