# Ouman EH-800

Überwachen und steuern Sie Ihren Heizungsregler Ouman EH-800 (finnischer Regler mit Heizkurve) aus
Gladys, vollständig in Ihrem lokalen Netzwerk.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Ouman EH-800** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration** und tragen Sie ein:

- **Adresse des Reglers**: die Adresse seiner Weboberfläche, zum Beispiel `http://192.168.1.100`.
- **Benutzername** und **Passwort**: das auf dem Regler eingerichtete Konto. Lesen geht ohne, Einstellungen ändern erfordert es.
- **Aktualisierungsintervall**: wie oft der Regler gelesen wird (mindestens eine Minute).

**Verbindung testen** prüft Adresse und Zugangsdaten. Der Regler spricht nur unverschlüsseltes HTTP:
stellen Sie ihn nicht ins Internet.

Die Integration erkennt selbst, ob Kreis 2 installiert ist und ob jeder Kreis einen Raumfühler hat.
Starten Sie nach einer Änderung am Regler eine **Suche**, damit die Geräte folgen.

## Geräte

- **Ouman EH-800**: die Außentemperatur.
- **Ouman EH-800 L1** (und **L2**, falls installiert): Vorlauftemperatur und -sollwert, Ventilstellung und,
  mit Raumfühler, die Raumtemperatur und ein einstellbarer **Raumsollwert** (5 bis 50 °C).

## Szenen und Dashboards

Auslöser:

- **Anwesenheitsmodus geändert**: Filter auf den neuen Modus; Variablen `mode` und `previous`.
- **Alarm des Reglers**: ein neuer Alarm wurde gemeldet; Variable `alarm`.

Aktionen:

- **Anwesenheitsmodus setzen** (zu Hause, abwesend, aus).
- **Betriebsart eines Kreises setzen** (Automatik, Absenkung, große Absenkung, Nennwert, Standby, manuelles Ventil).
- **Raumsollwert setzen** für einen Kreis mit Raumfühler.
- **Regler jetzt auslesen**: liefert Außentemperatur und Modus.

Widget **Heizungsstatus**: Außen-, Vorlauf- und Raumtemperatur live, aktuelle Modi und zwei Schalter für
Zu Hause und Abwesend.

## Grenzen

Diese erste Version deckt das Wesentliche ab: Messwerte, Raumsollwert, Anwesenheits- und Betriebsarten,
Alarme. Heizkurven-Einstellung, Relaissteuerung und die weiteren Kreis-Einstellungen der
Home-Assistant-Integration fehlen noch.
