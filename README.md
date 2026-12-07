# La Combine — prototype

Jeu de rue en vue à la première personne, dans le navigateur (three.js).
Tu pars d'un studio délabré aux Lilas et tu montes dans la ville, par le travail honnête ou par les combines.

## Lancer le jeu

Le jeu charge ses modèles 3D avec des requêtes réseau. **Il ne marche pas en double-cliquant sur `index.html`** : il faut un petit serveur web.

**Sur Mac (Terminal), dans le dossier du projet :**

```bash
python3 -m http.server 8000
```

Puis ouvre http://localhost:8000 dans Chrome ou Safari.

**En ligne avec GitHub Pages :**
1. Pousse ce dossier sur un dépôt GitHub.
2. Va dans *Settings → Pages* et choisis *Deploy from a branch*, branche `main`, dossier `/ (root)`.
3. Le jeu est disponible à `https://<ton-pseudo>.github.io/<nom-du-depot>/`.

Une connexion internet est nécessaire : three.js est chargé depuis le CDN jsDelivr.

## Commandes

| Touche | Action |
|---|---|
| ZQSD (clavier AZERTY) | Se déplacer |
| Souris | Regarder |
| Espace | Sauter |
| Maj | Courir |
| E | Interagir, monter ou descendre d'une voiture |
| Clic gauche ou F | Frapper ou tirer |
| Clic droit ou Q | Viser |
| 1 à 7 | Changer d'arme |
| R | Recharger |
| T | Téléphone |
| M | Mission en cours |
| C | Carte de la ville |
| G | Graphismes rapides |
| Échap | Fermer un menu |

## Sauvegarde

La partie est sauvegardée dans le navigateur (`localStorage`), sur l'appareil utilisé :
- quand tu rentres au studio ;
- quand tu dors ;
- automatiquement toutes les 2 minutes, si tu n'es ni recherché ni en mission.

## Structure

```
index.html        interface, styles, chargement des scripts
js/tex.js         textures générées par le code (façades, sols, enseignes…)
js/world.js       outils de construction, studio du joueur
js/actors.js      personnages simplifiés (secours), armes, voitures
js/people.js      personnages 3D réalistes (tenues, teints, coiffures, animations)
js/animals.js     chiens, chats, pigeons, mouettes
js/quartiers.js   Les Hauts, zone industrielle et port, quartier d'affaires
js/district.js    Les Lilas, réseau routier, densification, mobilier urbain
js/interiors.js   intérieurs des boutiques, de la banque, de la bijouterie
js/game.js        jeu : joueur, missions, police, gangs, conduite, banque, sauvegarde…
models/*.json     modèles 3D des personnages (glTF, données intégrées)
```

## Crédits et licences

- **three.js r147** (licence MIT), chargé depuis jsDelivr.
- **Modèles de personnages** (`models/`), repris des exemples publics du dépôt three.js :
  - `soldier.json` et `michelle.json` : personnages et animations Mixamo (Adobe) ;
  - `homme.json` : avatar Ready Player Me.

  Ces deux sources ont leurs propres conditions d'utilisation. Elles conviennent pour un prototype personnel. **Avant toute diffusion publique ou commerciale, vérifie ces licences ou remplace les modèles.**
- Tout le reste (code, textures, sons) est généré par le projet.

Lieux, chiffres et personnages sont fictifs.
