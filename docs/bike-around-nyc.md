# Bike Around NYC : ce que l'extension utilise

Constats du 23 décembre 2026 sur <https://bikenyc.netlify.app/>. Le jeu peut changer sans prévenir. Aucune licence ni aucun dépôt public n'ont été trouvés.

## État du jeu

`window.__fw.ctx` donne accès à l'état, notamment :

- `rider.state` : `riding` sur le vélo, `above` au-dessus de la ville ;
- `rider.speed` (m/s), `rider.pitch` (radians), `rider.braking` ;
- `rider.at` : position en mètres, `y` étant l'altitude ; `rider.yaw` : cap en radians, 0 au nord, sens horaire ;
- `clock.paused` ; `bus`, qui signale par exemple `trick`, `bell`, `view` et `map.fly`.

`window.__fw.shown` passe à vrai quand la ville est affichée.

## Coordonnées

`x` va vers l'est et `z` vers le sud, en mètres UTM zone 18 (WGS84). L'origine est 40.7233, -74.0003, soit 584427,569 E et 4508522,032 N. Contrôle : à la position 40.73545, -74.00389, le jeu et la carte indiquent tous deux Perry Street à l'angle de West 4th Street.

Le jeu continue de rouler quand sa fenêtre perd le focus.

## Commandes

Le jeu lit `navigator.getGamepads()` et retient la première manette de type `standard`. L'extension remplace cette fonction.

| Entrée | Action |
|---|---|
| Axe 0 | Direction |
| Bouton 7 (valeur 0 à 1) | Pédaler |
| Bouton 6 (valeur 0 à 1) | Freiner |
| Boutons 0, 3, 13 | Saut, vue, sonnette |
| Touche `M` | Plan. En ville, le bouton de manette 8 ne l'ouvre pas, malgré l'écran d'aide |

## Des watts à la vitesse

L'extension calcule une vitesse à partir des watts, du poids, de l'air, du roulement et de la pente. Elle la convertit ensuite en gâchette.

Sur le plat, la vitesse stabilisée du jeu vaut environ `11,18 × (0,3 + 0,7 × gâchette)` m/s : 26 km/h à mi-course et 40 km/h à fond. Une correction proportionnelle à l'écart complète le calcul, surtout au démarrage et sous 12 km/h.

La pente est lissée sur 0,5 s pour atténuer les trottoirs, puis envoyée au vélo au plus une fois par seconde, entre -10 % et +20 %.

## Carte graphique

Si la page perd l'accès à la carte graphique, le jeu affiche « The browser lost its graphics » et se recharge. C'est arrivé sur une puce Intel UHD après plusieurs chargements dans le même Chrome, pas sur une RTX 4070.
