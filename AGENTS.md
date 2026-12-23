# AGENTS.md — WattHattan

Extension Chrome sans dépendance ni compilation. Lire le [README](README.md) pour l'usage. Répondre et documenter en français ; noms de fichiers et de fonctions en anglais.

## Règles

- Ne pas copier le code du jeu dans ce dépôt. Décrire seulement ce dont l'extension a besoin dans [docs/bike-around-nyc.md](docs/bike-around-nyc.md).
- Ne pas supposer les signaux du vélo : ils sont relevés dans [docs/kickr-bike-shift.md](docs/kickr-bike-shift.md). Compléter ce fichier avec les trames brutes.
- Une commande de pente agit sur un vrai vélo. Rester entre 0 et 2 % pour un essai et revenir à 0 % ensuite.
- Le projet est destiné à être public. Garder adresses, noms de machines, chemins personnels et identifiants d'appareils dans `local/`, ignoré par Git. S'il existe, lire `local/NOTES.md`.
- Aucune publication, ni choix de licence, sans demande explicite.

## Tester

Les fichiers de `test/windows/` se placent dans `%LOCALAPPDATA%\Temp\watthattan-test`, avec `extension/watthattan.js` et les fichiers `test/*.js`. Depuis ce dossier :

```powershell
.\launch.ps1                                                          # ouvre un Chrome de test isolé
.\cdp.ps1 -Open https://bikenyc.netlify.app/?ride=1 -Js .\ready.js    # charge le jeu et l'extension
.\cdp.ps1 -Js .\fake-trainer.js                                       # 18 contrôles « ok » avec un faux Kickr
.\real-trainer.ps1                                                    # ou : connexion au vrai Kickr allumé
.\stop.ps1                                                            # ferme ce Chrome
```

Pour le plan, ouvrir l'adresse sans `?ride=1`, qui le désactive, puis lancer `city-map.js` : `ok` doit valoir `true`. Utiliser un Chrome neuf par test.

## Installation

`Extensions.loadUnpacked` (protocole DevTools) charge l'extension seulement jusqu'à la fermeture de Chrome. L'installateur passe donc par la page `chrome://extensions`.

## Fait

- **23 décembre 2026** — Version 0.4.0. Watts, pente, direction, freins, saut, vue, sonnette et plan testés dans le jeu avec un faux Kickr. Vrai Kickr connecté dans Chrome sous Windows : données reçues et pente acceptée. Installation dédiée vérifiée après redémarrage de Chrome.

## À faire

- Première sortie en pédalant : contrôler watts, cadence, résistance en côte, force des virages et des freins.
- Vérifier les vrais appuis de boutons dans le jeu. Les tests rejouent les trames relevées sur le vélo.
