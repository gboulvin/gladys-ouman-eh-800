# Ouman EH-800

Suivez et pilotez votre régulateur de chauffage Ouman EH-800 (régulateur finlandais à courbe de
chauffe) depuis Gladys, entièrement sur votre réseau local.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Ouman EH-800** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse du régulateur** : l'adresse de son interface web, par exemple `http://192.168.1.100`.
- **Nom d'utilisateur** et **Mot de passe** : le compte configuré sur le régulateur. La lecture fonctionne sans, la modification d'un réglage l'exige.
- **Intervalle de rafraîchissement** : fréquence de lecture du régulateur (une minute minimum).

**Tester la connexion** vérifie l'adresse et les identifiants. Le régulateur n'utilise que HTTP, sans
chiffrement : ne l'exposez pas sur internet.

L'intégration détecte seule si le circuit 2 est installé et si chaque circuit a une sonde d'ambiance.
Lancez une **recherche** après avoir modifié la configuration du régulateur pour que les appareils suivent.

## Appareils

- **Ouman EH-800** : la température extérieure.
- **Ouman EH-800 L1** (et **L2** si installé) : température et consigne de départ d'eau, position de la
  vanne et, avec une sonde d'ambiance, la température de la pièce et une **consigne de la pièce**
  réglable (5 à 50 °C).

## Scènes et tableaux de bord

Déclencheurs :

- **Mode présence modifié** : filtre sur le nouveau mode ; variables `mode` et `previous`.
- **Alarme du régulateur** : une nouvelle alarme a été signalée ; variable `alarm`.

Actions :

- **Régler le mode présence** (présent, absent, arrêt).
- **Régler le mode d'un circuit** (automatique, abaissement, grand abaissement, nominal, veille, vanne manuelle).
- **Régler la consigne de la pièce** d'un circuit avec sonde d'ambiance.
- **Lire le régulateur maintenant** : renvoie la température extérieure et le mode.

Widget **État du chauffage** : températures extérieure, départ et pièce en direct, modes en cours, et deux
boutons pour passer de présent à absent.

## Limites

Cette première version couvre l'essentiel : mesures, consigne de la pièce, modes présence et circuit,
alarmes. Le réglage des courbes de chauffe, la commande du relais et les autres réglages de circuit de
l'intégration Home Assistant ne sont pas encore disponibles.
