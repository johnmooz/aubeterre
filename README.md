# Aubeterre

Aventure en monde ouvert, en 3D. Page de présentation : https://johnmooz.github.io/aubeterre/

| Version | Fichier ou adresse |
|---|---|
| Navigateur | https://johnmooz.github.io/aubeterre/jeu/ |
| PC Windows | `Aubeterre_Windows.zip` |
| Android | `Aubeterre_Android.apk` |
| Casque Quest | `Aubeterre_Quest.apk` |

## Fichiers

- `index.html`, `captures/` : page de présentation
- `jeu/` : le jeu, sans étape de construction. Dans `js/` : `main.js` (boucle, sauvegardes, caméra), `monde.js` (île et Profondeurs), `donjon.js` (donjons, énigmes, Veilleuses), `acteurs.js` (héros, montures, ennemis), `boss.js` (gardiens), `maisons.js` (portes, intérieurs, passants), `histoire.js` (dialogues, objectifs, scènes), `nature.js` (terrain, herbe, arbres, eau, ciel), `perso.js` (animations), `son.js` (musiques et bruitages), `ui.js` (menus, carte), `vr.js` (réalité virtuelle)
- `jeu/don/` : relief, matières et modèles, fabriqués par `outils/monde.py`, `outils/textures.py` et `outils/modeles.mjs` (compresser `modeles.bin` avec gzip sous le nom `modeles.dat`)
- `outils/robot.mjs` et `outils/gestes.mjs` : jouent l'aventure automatiquement pour la vérifier
- `sources/` : applications. Après un changement dans `jeu/`, relancer `sources/windows/construire.sh` et `sources/construire-apk.sh CLE MOT_DE_PASSE`, et augmenter `versionCode` dans les deux `AndroidManifest.xml`. La clé de signature n'est pas dans le dépôt.

Jeu original. three.js (licence MIT), polices Cinzel et Alegreya Sans (licence OFL).
