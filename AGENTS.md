# AGENTS.md — WattHattan

Extension Chrome sans compilation. Seule dépendance : MapLibre, chargée par la carte à l'ouverture, avec version figée et empreinte de contrôle. Lire le [README](README.md) pour l'usage. Répondre et documenter en français ; noms de fichiers et de fonctions en anglais.

## Règles

- Ne pas copier le code du jeu dans ce dépôt. Décrire seulement ce dont l'extension a besoin dans [docs/bike-around-nyc.md](docs/bike-around-nyc.md).
- Ne pas supposer les signaux du vélo : ils sont relevés dans [docs/kickr-bike-shift.md](docs/kickr-bike-shift.md) et [docs/accessoires.md](docs/accessoires.md). Compléter ces fichiers avec les trames brutes.
- Une commande de pente agit sur un vrai vélo. Rester entre 0 et 2 % pour un essai et revenir à 0 % ensuite.
- Le projet est destiné à être public. Garder adresses, noms de machines, chemins personnels et identifiants d'appareils dans `local/`, ignoré par Git. S'il existe, lire `local/NOTES.md`.
- Ne pas utiliser `tile.openstreetmap.org` : ce service a bloqué l'extension (erreur 403), qui ne s'identifie pas comme ses règles l'exigent. OpenFreeMap autorise cet usage.
- Aucune publication, ni choix de licence, sans demande explicite.

## Tester

`node test/unit.js` contrôle coordonnées, enregistrement et fichier FIT sans navigateur. `node test/unit.js essai.fit` garde le fichier, à relire avec un autre outil comme `garmin-fit-sdk`.

Les fichiers de `test/windows/` se placent dans `%LOCALAPPDATA%\Temp\watthattan-test`, avec le dossier `extension` et les fichiers `test/*.js`. Depuis ce dossier :

```powershell
.\launch.ps1                                                          # ouvre un Chrome de test isolé
.\cdp.ps1 -Open https://bikenyc.netlify.app/?ride=1 -Js .\ready.js    # charge le jeu et l'extension
.\cdp.ps1 -Js .\fake-trainer.js                                       # 18 contrôles « ok » avec un faux Kickr
.\cdp.ps1 -Allow -Page *bikenyc* -Js .\ride-map.js -Click Carte -Then .\ride-map.js   # ou : carte et fichier FIT, avec deux écrans
.\cdp.ps1 -Js .\accessories.js                                        # ou : fausses pédales et fausses Zwift Play, sans home trainer
.\real-trainer.ps1                                                    # ou : connexion au vrai Kickr allumé
.\real-accessories.ps1                                                # ou : vraies pédales et Zwift Play, réveillées
.\stop.ps1                                                            # ferme ce Chrome
```

Pour le plan, ouvrir l'adresse sans `?ride=1`, qui le désactive, puis lancer `city-map.js` : `ok` doit valoir `true`. Utiliser un Chrome neuf par test. Un clic fait par script expire et n'ouvre pas la carte : `-Click` envoie un vrai clic.

## Installation

`Extensions.loadUnpacked` (protocole DevTools) charge l'extension seulement jusqu'à la fermeture de Chrome. L'installateur passe donc par la page `chrome://extensions`.

## Fait

- **23 décembre 2026** — Version 0.4.0. Watts, pente, direction, freins, saut, vue, sonnette et plan testés dans le jeu avec un faux Kickr. Vrai Kickr connecté dans Chrome sous Windows : données reçues et pente acceptée. Installation dédiée vérifiée après redémarrage de Chrome.

- **23 décembre 2026** — Version 0.5.0. Carte et fichier FIT testés dans le jeu avec un faux Kickr : carte plein écran sur l'autre écran, même rue que dans le jeu, 144 images/s. Fichier relu sans erreur par le SDK Garmin et `fitparse`.
- **24 décembre 2026** — Version 0.6.0. Compteur de vitesse et cardio Bluetooth, testés dans le jeu avec un faux capteur : affichage, coupure, reprise automatique et fichier FIT.
- **24 décembre 2026** — Version 0.7.0. Affichage façon course, menu ⚙ et braquet. Position du braquet relevée sur le vrai vélo ; affichage testé dans le jeu avec ces trames. Vrai cardio et vrai Kickr vus connectés en 0.6.0.
- **24 décembre 2026** — Version 0.8.0. Pédales de puissance et manettes Zwift Play, testées dans le jeu avec de faux appareils. Vraies trames des deux manettes et de la pédale décodées. Vraie pédale Assioma reliée dans Chrome, à l'arrêt. Le bouton ⚙ ne recouvre plus « Pause ».

## À faire

- Relier les vraies Zwift Play dans Chrome : elles dormaient pendant l'essai. Confirmer le sens des palettes et l'ordre des boutons.
- Pédaler avec les vraies pédales de puissance : comparer watts et cadence avec le vélo.
- Première sortie en pédalant : contrôler watts, cadence, résistance en côte, force des virages et des freins.
- Déposer un fichier FIT sur Strava : contrôler le type « virtuel », le tracé et le dénivelé.
- Vérifier la demande d'autorisation de la carte au premier clic ; le test l'accorde d'avance.
- Vérifier les vrais appuis de boutons dans le jeu. Les tests rejouent les trames relevées sur le vélo.
