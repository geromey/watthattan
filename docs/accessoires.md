# Accessoires Bluetooth : protocoles relevés

Relevés du 24 décembre 2026 sur une paire de pédales Favero Assioma et deux manettes Zwift Play.

## Pédales de puissance (service `1818`)

Caractéristique `2a63`, en notification. La trame suit le profil Bluetooth standard : drapeaux sur 16 bits, watts sur 16 bits signés, puis des champs selon les drapeaux. Tout est petit-boutiste.

Exemple : `23 00 84 00 5e 88 01 72 d8`

| Octets | Sens |
|---|---|
| `23 00` | Équilibre présent (bit 0), sa référence (bit 1), tours de manivelle présents (bit 5) |
| `84 00` | 132 W |
| `5e` | Équilibre : 47 % |
| `88 01` | 392 tours de manivelle depuis la mise en marche |
| `72 d8` | Instant du dernier tour, en 1/1024 s |

Sur cette paire, seule la pédale gauche annonce le service `1818`. L'extension se relie donc à elle. Le Kickr Bike annonce aussi ce service : l'extension l'écarte de la liste.

## Zwift Play

Chaque manette est un appareil Bluetooth distinct, nommé `Zwift Play`.

| Élément | Identifiant |
|---|---|
| Service, ancien format (relevé ici) | `00000001-19ca-4651-86e5-fa29dcdd09d1` |
| Service, format récent (non essayé avec de vraies manettes) | `fc82` |
| Boutons, en notification | `00000002-19ca-…` |
| Envoi | `00000003-19ca-…` |
| Réponses | `00000004-19ca-…` |

Après l'abonnement, envoyer le texte `RideOn` sur le canal d'envoi. La manette répond `RideOn`.

### Ancien format

Un octet de type, puis des champs protobuf. Le type `07` porte les boutons ; pour un bouton, `0` veut dire appuyé.

Exemple : `07 08 01 10 01 18 01 20 01 28 01 30 01 38 01 40 c8 01 48 00` = manette gauche, palette à +100.

| Champ | Manette droite (champ 1 = `0`) | Manette gauche (champ 1 = `1`) |
|---|---|---|
| 2 | Y | Haut |
| 3 | Z | Gauche |
| 4 | A | Droite |
| 5 | B | Bas |
| 6 | Bouton de côté | Bouton de côté |
| 7 | Marche | Marche |
| 8 | Palette, de -100 à 100 | Palette, de -100 à 100 |

La palette est un entier signé codé en zigzag : `c7 01` = -100, `c8 01` = 100. Les valeurs -100 à droite et +100 à gauche ont été relevées. D'après le projet [zwiftplay](https://github.com/ajchellew/zwiftplay), elles correspondent au freinage, et les valeurs opposées à la direction. Ce sens et l'ordre des boutons viennent de ce projet et restent à confirmer sur les vraies manettes.

Autres types relevés, ignorés par l'extension : `15` (entretien), `19` (batterie, sans doute), `2a` (état).

### Format récent

Type `23`. Champ 1 : masque des boutons, où un bit à 0 veut dire appuyé. Champ 3, répété : palette, avec son côté (`0` gauche, `1` droite) et sa valeur en zigzag. Ce format n'a été testé qu'avec des trames fabriquées.
