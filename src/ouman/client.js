// -----------------------------------------------------------------------------
// Minimal client of the Ouman EH-800 web interface (plain HTTP, local network).
//
// Protocol (same as the web UI and the Home Assistant library
// `ouman-eh-800-api`): `GET <base>/<name>?<k>=<v>;<k>=<v>;...` answers
// `<name>?<k>=<v>;<k>=<v>;...`. Reads need no login, writes (`update?`) do: the
// device answers 404 to a write while logged out, so we log in and retry.
// -----------------------------------------------------------------------------

export class OumanAuthError extends Error {}
export class OumanCommunicationError extends Error {}

// Endpoint ids (the `S_<n>_<type>` registers of the controller).
export const SENSOR = {
  OUTSIDE_TEMPERATURE: 'S_227_85',
  HOME_AWAY: 'S_135_85',
  L2_INSTALLED: 'S_140_85',
};

// Per circuit: registers differ between circuits and, for the room ones,
// between "room sensor installed" and not.
export const CIRCUITS = {
  l1: {
    supply: 'S_259_85',
    supplySetpoint: 'S_275_85',
    valve: 'S_272_85',
    operationMode: 'S_59_85',
    roomSensorInstalled: 'S_261_111',
    room: 'S_261_85',
    roomSetpoint: 'S_278_85',
    roomSetpointUser: 'S_81_85',
  },
  l2: {
    supply: 'S_293_85',
    supplySetpoint: 'S_310_85',
    valve: 'S_306_85',
    operationMode: 'S_146_85',
    roomSensorInstalled: 'S_295_111',
    room: 'S_295_85',
    roomSetpoint: 'S_313_85',
    roomSetpointUser: 'S_168_85',
  },
};

// Writable registers are written through the `@_` twin of the read id (except
// the enumerations, which are written under their own id).
export const ROOM_SETPOINT_RANGE = { min: 5, max: 50 };

export const HOME_AWAY = { home: '0', away: '1', off: '2' };
export const OPERATION_MODE = {
  auto: '0',
  temperature_drop: '1',
  big_temperature_drop: '2',
  nominal: '3',
  standby: '5',
  manual_valve: '6',
};

const TIMEOUT_MS = 10_000;

/** Parse `name?k=v;k=v` into `{ prefix, values }`. */
export function parseResponse(text) {
  const [prefix, rest = ''] = text.split(/\?(.*)/s);
  const values = {};
  for (const pair of rest.split(';')) {
    const clean = pair.replace(/\0/g, '').trim();
    const eq = clean.indexOf('=');
    if (eq > 0) {
      values[clean.slice(0, eq).trim()] = clean.slice(eq + 1).trim();
    }
  }
  return { prefix, values };
}

/** Normalize the user's address: `192.168.1.100` -> `http://192.168.1.100`. */
export function normalizeAddress(url) {
  const trimmed = String(url ?? '')
    .trim()
    .replace(/\/+$/, '');
  if (!trimmed) {
    return '';
  }
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

export class OumanClient {
  constructor({ url, username, password, fetchImpl = globalThis.fetch }) {
    this.address = normalizeAddress(url);
    this.username = username ?? '';
    this.password = password ?? '';
    this.fetch = fetchImpl;
  }

  async #get(name, params = []) {
    // The web UI appends a GMT date param; the device needs at least one param.
    const query = [...params, `${new Date().toUTCString()}=`].join(';');
    let response;
    try {
      response = await this.fetch(`${this.address}/${name}?${query}`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new OumanCommunicationError(`Cannot reach the controller: ${err.message}`, {
        cause: err,
      });
    }
    if (!response.ok) {
      const err = new OumanCommunicationError(`HTTP error ${response.status}`);
      err.status = response.status;
      throw err;
    }
    return response.text();
  }

  async login() {
    const { values } = parseResponse(
      await this.#get('login', [
        `uid=${encodeURIComponent(this.username)}`,
        `pwd=${encodeURIComponent(this.password)}`,
      ]),
    );
    if (values.result === 'error') {
      throw new OumanAuthError('Wrong username or password');
    }
    if (values.result !== 'ok') {
      throw new OumanCommunicationError('Unexpected answer to the login request');
    }
  }

  /** Read registers: resolves `{ id: rawString }`. */
  async read(ids) {
    return parseResponse(await this.#get('request', ids)).values;
  }

  /** Write registers (`{ id: value }`), resolves the registers the device echoes. */
  async write(registers) {
    const params = Object.entries(registers).map(
      ([id, value]) => `${id}=${encodeURIComponent(String(value))}`,
    );
    let text;
    try {
      text = await this.#get('update', params);
    } catch (err) {
      if (err.status !== 404) {
        throw err;
      }
      await this.login();
      text = await this.#get('update', params);
    }
    return parseResponse(text).values;
  }

  /** Active alarms: `{ id: value }` as reported by `alarms?`. */
  async alarms() {
    return parseResponse(await this.#get('alarms')).values;
  }

  /** Detect the installed circuits and room sensors. */
  async detectTopology() {
    const values = await this.read([
      SENSOR.L2_INSTALLED,
      CIRCUITS.l1.roomSensorInstalled,
      CIRCUITS.l2.roomSensorInstalled,
    ]);
    // "on,error" = sensor configured but faulty: only the prefix counts.
    const roomSensor = (id) => (values[id] ?? '').split(',')[0] === 'on';
    return {
      l1: { roomSensor: roomSensor(CIRCUITS.l1.roomSensorInstalled) },
      l2:
        values[SENSOR.L2_INSTALLED] === '1'
          ? { roomSensor: roomSensor(CIRCUITS.l2.roomSensorInstalled) }
          : null,
    };
  }

  /** Set the room setpoint (rounded to 0.1 °C), checks the echo. */
  async setRoomSetpoint(circuit, celsius) {
    const { min, max } = ROOM_SETPOINT_RANGE;
    if (!Number.isFinite(celsius) || celsius < min || celsius > max) {
      throw new RangeError(`Room setpoint must be between ${min} and ${max} °C`);
    }
    const ids = CIRCUITS[circuit];
    const rounded = Math.round(celsius * 10) / 10;
    const echoed = await this.write({ [`@_${ids.roomSetpointUser}`]: rounded });
    if (Number(echoed[ids.roomSetpointUser]) !== rounded) {
      throw new OumanCommunicationError('The controller did not confirm the new setpoint');
    }
    return rounded;
  }

  async setHomeAway(mode) {
    if (!(mode in HOME_AWAY)) {
      throw new RangeError(`Unknown home/away mode: ${mode}`);
    }
    // Same two registers as the Home Assistant library.
    const echoed = await this.write({
      [SENSOR.HOME_AWAY]: HOME_AWAY[mode],
      S_222_85: HOME_AWAY[mode],
    });
    if (echoed[SENSOR.HOME_AWAY] !== HOME_AWAY[mode]) {
      throw new OumanCommunicationError('The controller did not confirm the mode');
    }
    return mode;
  }

  async setOperationMode(circuit, mode) {
    if (!(mode in OPERATION_MODE)) {
      throw new RangeError(`Unknown operation mode: ${mode}`);
    }
    const id = CIRCUITS[circuit].operationMode;
    const echoed = await this.write({ [id]: OPERATION_MODE[mode] });
    if (echoed[id] !== OPERATION_MODE[mode]) {
      throw new OumanCommunicationError('The controller did not confirm the mode');
    }
    return mode;
  }
}

const reverse = (table, raw) => Object.keys(table).find((key) => table[key] === raw) ?? null;
export const homeAwayName = (raw) => reverse(HOME_AWAY, raw);
export const operationModeName = (raw) => reverse(OPERATION_MODE, raw);
