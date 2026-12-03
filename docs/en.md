# Ouman EH-800

Monitor and control your Ouman EH-800 heating controller (the Finnish district-heating and
heating-curve regulator) from Gladys, entirely on your local network.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Ouman EH-800** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Controller address**: the address of the controller's web interface, for example `http://192.168.1.100`.
- **Username** and **Password**: the account configured on the controller. Reading works without it, changing a setting needs it.
- **Refresh interval**: how often the controller is read (one minute minimum).

Use **Test the connection** to check the address and the credentials. The controller only speaks plain
HTTP and has no encryption: keep it off the internet.

The integration detects by itself whether circuit 2 is installed and whether each circuit has a room
sensor. Click **Scan** after changing the controller's setup so the devices follow.

## Devices

- **Ouman EH-800**: the outside temperature.
- **Ouman EH-800 L1** (and **L2** when installed): supply water temperature and setpoint, valve position
  and, with a room sensor, the room temperature and an adjustable **room setpoint** (5 to 50 °C).

## Scenes and dashboards

Triggers:

- **Home/away mode changed**: filter on the new mode; variables `mode` and `previous`.
- **Controller alarm**: a new alarm was reported; variable `alarm`.

Actions:

- **Set home/away mode** (home, away, off).
- **Set circuit operation mode** (automatic, temperature drop, big drop, nominal, standby, manual valve).
- **Set room temperature setpoint** of a circuit with a room sensor.
- **Read the controller now**: returns the outside temperature and the mode.

Widget **Heating status**: live outside, supply and room temperatures, the current modes, and two buttons
to switch between home and away.

## Limits

This first version covers the main features: readings, room setpoint, home/away and operation modes,
alarms. Heating-curve tuning, relay control and the other circuit settings of the Home Assistant
integration are not available yet.
