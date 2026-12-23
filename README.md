# WattHattan

Pédaler dans Manhattan avec un vrai vélo d'intérieur. WattHattan est une extension Chrome qui relie un home trainer Bluetooth au jeu [Bike Around NYC](https://bikenyc.netlify.app/).

- Tes watts font avancer le vélo, selon ton poids et la pente.
- Les côtes du jeu durcissent le pédalage.
- Les boutons et les freins du Wahoo Kickr Bike Shift commandent le jeu. Des manettes Zwift Play aussi.
- Des pédales de puissance Bluetooth peuvent donner les watts à la place du vélo.
- L'écran affiche puissance, cadence, cardio, vitesse, distance, dénivelé, durée, pente et braquet.
- Une carte de New York peut s'afficher sur un second écran.
- Chaque sortie peut être enregistrée dans un fichier FIT, à déposer sur Strava.

Projet personnel. Le jeu appartient à son auteur, Anmol Tukrel : il n'est ni copié ni redistribué ici.

## Rouler

1. Fermer Zwift et l'application Wahoo, qui peuvent garder la connexion.
2. Ouvrir **WattHattan** depuis le Bureau.
3. Choisir une station pour prendre un vélo.
4. Dans le menu **⚙**, en haut à droite, saisir son poids, cliquer sur **Connecter** et choisir **KICKR BIKE SHIFT**.

Le menu se ferme dès que le vélo avance. **⚙** l'ouvre et le ferme à tout moment.

**Simuler** permet de rouler sans home trainer. **Côtes ressenties** règle la part de la pente envoyée au vélo : 100 % est la pente réelle du jeu.

## Affichage

| Place | Informations |
|---|---|
| À gauche | Puissance, cadence, cardio |
| Au centre | Vitesse, distance, dénivelé positif, durée |
| À droite | Pente et braquet |

Distance, dénivelé et durée sont ceux de la sortie enregistrée. La durée s'arrête quand le vélo est à l'arrêt.

Le Kickr Bike donne la position du braquet, pas le nombre de dents : `2–13` signifie plateau 2 et pignon 13, du plus facile au plus dur. Pour voir `50×11`, saisir dans **⚙** les dents des plateaux et des pignons, comme dans l'application Wahoo. L'ordre et le séparateur sont libres. Un champ orange n'a pas le bon nombre de valeurs.

## Cardio

1. Mettre la ceinture ou le brassard. Pour une montre, activer sa diffusion du cardio en Bluetooth.
2. Cliquer sur **Cardio** et choisir le capteur.

La fréquence cardiaque s'affiche en haut à gauche et s'ajoute au fichier FIT. Deux tirets signalent l'absence de mesure. Après une coupure, la reprise est automatique ; après un rechargement de la page, cliquer encore sur **Cardio**.

Le capteur doit suivre le profil Bluetooth standard (service `180D`). Un capteur seulement ANT+ ne marche pas.

## Pédales de puissance

1. Donner quelques tours de pédale pour réveiller les pédales. Fermer l'application Favero.
2. Dans **⚙**, cliquer sur **Puissance** et choisir la pédale.

Les watts et la cadence des pédales remplacent alors ceux du vélo, à l'écran comme dans le fichier FIT. Si les pédales se taisent plus de 4 secondes, le vélo reprend le relais. Le Kickr reste utile pour les côtes, le braquet et les boutons, mais les pédales suffisent pour rouler.

Avec des Favero Assioma, une seule pédale peut apparaître dans la liste, la gauche sur la paire essayée. Le calibrage se fait dans l'application Favero.

## Manettes Zwift Play

1. Appuyer sur un bouton de chaque manette pour la réveiller. Fermer Zwift et Zwift Companion.
2. Dans **⚙**, cliquer sur **Zwift Play** et choisir une manette.
3. Recommencer pour la seconde : les deux portent le même nom.

Le menu indique le nombre de manettes reliées. Pour les pédales comme pour les manettes, la reprise est automatique après une coupure. Après un rechargement de la page, il faut les choisir encore.

## Carte sur le second écran

Cliquer sur **Carte**. La première fois, Chrome demande l'autorisation de gérer les fenêtres : l'accepter, puis cliquer encore sur **Carte** si rien ne s'ouvre. La carte se place sur l'écran où le jeu n'est pas.

Elle montre la position, la direction et le tracé du vélo, le nord en haut. La molette change le zoom. Après un déplacement à la souris, **Recentrer** revient au vélo. Les touches du jeu marchent aussi quand la carte est active. Il faut une connexion Internet.

## Enregistrer une sortie pour Strava

1. Rouler avec le home trainer connecté. L'enregistrement commence au premier coup de pédale ; le mode **Simuler** n'est pas enregistré.
2. Cliquer sur **Terminer la sortie**. Le fichier `watthattan-….fit` arrive dans **Téléchargements**.
3. Le déposer sur <https://www.strava.com/upload/select>.

Le fichier contient le tracé, l'altitude, la distance, la vitesse, la puissance, la cadence et, si un capteur est connecté, la fréquence cardiaque. Il est marqué « cyclisme virtuel ». **Dernier FIT** recrée le fichier de la dernière sortie terminée.

La sortie en cours est gardée si la page se recharge. Après 6 h sans rouler, elle est rangée à la prochaine ouverture et reste accessible par **Dernier FIT**.

## Commandes

| Bouton du Kickr | Appui court | Appui long (0,6 s) |
|---|---|---|
| Intérieur ou arrière, gauche ou droit | Tourner | Tourner plus fort |
| Avant droit | Saut | Changement de vue |
| Avant gauche | Sonnette | Plan de la ville, puis retour |
| Freins | Freiner | Freiner plus fort |

| Zwift Play | Manette gauche | Manette droite |
|---|---|---|
| Palette vers l'extérieur | Tourner à gauche, selon la course | Tourner à droite, selon la course |
| Palette vers l'intérieur | Freiner, selon la course | Freiner, selon la course |
| Croix gauche et droite | Tourner | |
| Croix haut, ou Y | Changement de vue | Changement de vue |
| Croix bas, ou B | Plan de la ville | Plan de la ville |
| A | | Saut |
| Z | | Sonnette |
| Bouton de côté | Sonnette | Saut |

Le clavier reste actif : `E` pour garer ou prendre un vélo, `Q`/`D` pour tourner et `S` pour freiner sur un clavier AZERTY. Une manette standard est aussi prise en compte (non testé).

## Installer sous Windows

Il faut Google Chrome et une carte Bluetooth. Copier le dossier sur le PC, puis lancer dans PowerShell :

```powershell
powershell -ExecutionPolicy Bypass -File tools\install_windows.ps1
```

Le script crée un Chrome dédié (`%LOCALAPPDATA%\WattHattan\chrome`), y charge l'extension, demande la carte graphique rapide et ajoute un raccourci sur le Bureau. Le Chrome habituel n'est pas modifié. Une boîte de choix de dossier s'ouvre et se remplit seule.

Installation à la main : dans `chrome://extensions`, activer le **Mode développeur**, cliquer sur **Charger l'extension non empaquetée** et choisir le dossier `extension`.

Après une modification des fichiers, fermer puis rouvrir WattHattan.

## Limites

- La vitesse du jeu plafonne à environ 40 km/h sur le plat.
- L'extension dépend du fonctionnement interne du jeu. Une mise à jour du jeu peut la casser.
- Le jeu est exigeant. Sur une puce Intel UHD, il a perdu l'affichage après plusieurs rechargements. Le raccourci demande donc la carte graphique rapide.
- Testé avec un seul vélo, le Kickr Bike Shift, sous Windows 11 et Chrome 159. Les autres home trainers FTMS devraient fournir watts et pente, sans les boutons.
- Une sortie complète en pédalant et un envoi sur Strava restent à faire.
- La carte charge [MapLibre](https://maplibre.org/) (licence BSD) depuis jsDelivr et ses données depuis [OpenFreeMap](https://openfreemap.org/). Ces services voient donc l'adresse IP et la zone affichée.

## Contenu

| Emplacement | Rôle |
|---|---|
| `extension/watthattan.js` | Home trainer, boutons, braquet, vitesse et menu |
| `extension/hud.js` | Affichage pendant la sortie et bouton ⚙ |
| `extension/heart.js`, `extension/power.js` | Capteurs Bluetooth de cardio et de puissance |
| `extension/controllers.js` | Manettes Zwift Play |
| `extension/link.js` | Connexion et reprise des accessoires |
| `extension/map.js` | Carte du second écran |
| `extension/ride.js`, `extension/fit.js` | Enregistrement de la sortie et fichier FIT |
| `extension/geo.js` | Position du jeu vers latitude et longitude |
| `tools/install_windows.ps1` | Installation sous Windows |
| `tools/kickr_ble.py`, `tools/kickr_wifi.py` | Écoute du Kickr depuis Linux |
| `test/` | Tests dans la page du jeu, et outils pour un Chrome isolé sous Windows |
| [docs/kickr-bike-shift.md](docs/kickr-bike-shift.md) | Protocole et boutons du vélo |
| [docs/accessoires.md](docs/accessoires.md) | Protocole des pédales et des Zwift Play |
| [docs/bike-around-nyc.md](docs/bike-around-nyc.md) | Fonctionnement du jeu utile à l'extension |
| [AGENTS.md](AGENTS.md) | Consignes de développement et état du projet |
