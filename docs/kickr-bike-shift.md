# Kickr Bike Shift : protocole relevé

Relevés du 23 décembre 2026 sur un seul vélo. Les canaux et les trames de boutons sont identiques en Bluetooth et en Wi-Fi.

## Connexions

| Liaison | Détail |
|---|---|
| Bluetooth | Nom `KICKR BIKE SHIFT` suivi de quatre caractères. Utilisée par l'extension |
| Wi-Fi | TCP `36866` (Wahoo Direct Connect). Un navigateur ne peut pas l'utiliser |

Le vélo accepte une connexion Bluetooth et une connexion Wi-Fi en même temps.

En Wi-Fi, chaque message a un en-tête de 6 octets : version `1`, type, numéro, code de retour, puis longueur sur 16 bits gros-boutiste. Types : 1 services, 2 caractéristiques, 3 lecture, 4 écriture, 5 abonnement, 6 notification. Les identifiants sont des UUID de 16 octets. La lecture (3) n'a pas été essayée.

## Watts, cadence et pente (FTMS, service `1826`)

- `2ad2` : données. Le vélo envoie les drapeaux `44 00` : vitesse, cadence (par 0,5 tr/min), puissance (W), chacune sur 16 bits petit-boutiste.
- `2ad9` : commandes. Réponse `80 <commande> 01` en cas de succès.

| Envoi | Effet | Réponse |
|---|---|---|
| `00` | Prendre le contrôle | `80 00 01` |
| `07` | Démarrer | `80 07 01` |
| `11 00 00 64 00 32 18` | Pente de 1 % (`64 00` = 100 centièmes) | `80 11 01` |

## Boutons

Service `a026ee0d-0a7d-4ab3-97fa-f1500f9feb8b`, caractéristique `a026e03c-0a7d-4ab3-97fa-f1500f9feb8b`, en notification.

Trame : masque de 16 bits petit-boutiste, puis un octet par bouton désigné. Bit 7 à 1 : appuyé. Bits restants : nombre d'appuis. Exemple : `20 00 81` = intérieur gauche appuyé, `20 00 01` = relâché. Le masque `ff 0f` donne l'état des douze boutons.

| Bit | Masque | Bouton |
|---|---|---|
| 0 | `01 00` | Frein gauche |
| 1 | `02 00` | Dessus, avant gauche |
| 2 | `04 00` | Dessus, arrière gauche |
| 5 | `20 00` | Intérieur gauche |
| 6 | `40 00` | Frein droit |
| 7 | `80 00` | Dessus, arrière droit |
| 8 | `00 01` | Dessus, avant droit |
| 11 | `00 08` | Intérieur droit |

Les bits 3, 4, 9 et 10 n'ont pas été identifiés un par un. Les compteurs des bits 3 et 9 ont augmenté après des changements de vitesse : ce sont sans doute des manettes de vitesses.

Les freins envoient aussi une valeur sur `a026e03a` (`02 00 5a 05` à gauche, `02 00 e3 01` à droite), une seule fois par appui. Sa signification est inconnue. L'extension traite donc le frein en tout ou rien et augmente elle-même le freinage.

## Braquet

Même service, caractéristique `a026e03a`, en notification. Le premier octet indique le contenu ; le bit 0 annonce le braquet :

| Octet | Contenu |
|---|---|
| 2 | Plateau, depuis 0, du plus facile au plus dur |
| 3 | Pignon, depuis 0, du plus facile au plus dur |
| 4 | Nombre de plateaux |
| 5 | Nombre de pignons |

L'abonnement donne aussitôt l'état : `07 00 01 02 02 0d 00…` = grand plateau sur 2, troisième pignon sur 13. Le braquet le plus dur donne `07 00 01 0c 02 0d…`. Un changement envoie `01 00` suivi des mêmes quatre octets, d'après [kickr_bluetooth](https://github.com/StephenDone/kickr_bluetooth) ; cette trame courte n'a pas été relevée ici.

Le nombre de dents n'est pas transmis sur ce canal. `a026e039` sert à écrire la configuration : ne pas y écrire sans en connaître le format.

## Écouter depuis Linux

```bash
python3 tools/kickr_wifi.py ADRESSE_IP listen 60
python3 tools/kickr_ble.py ADRESSE_BLUETOOTH listen 60     # PC avec Bluetooth, modules dbus et gi
python3 tools/kickr_ble.py ADRESSE_BLUETOOTH grade 1       # pente de 1 %, puis 0 %
```
