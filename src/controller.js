// -----------------------------------------------------------------------------
// Shared runtime state of the Ouman controller: the HTTP client built from the
// config, the detected topology (circuits, room sensors) and a short-lived
// snapshot of the registers, so the devices polled together share one request.
// -----------------------------------------------------------------------------

import { CIRCUITS, OumanClient, SENSOR, homeAwayName, operationModeName } from './ouman/client.js';

const SNAPSHOT_TTL_MS = 5_000;

let client = null;
let configured = false;
// Until detection succeeds: circuit 1 without room sensor, no circuit 2.
let topology = { l1: { roomSensor: false }, l2: null };
let snapshotCache = null;

/** (Re)build the client from the config. Resolves `false` without an address. */
export function configure(config, options = {}) {
  snapshotCache = null;
  configured = Boolean(config.url);
  client = configured
    ? new OumanClient({
        url: config.url,
        username: config.username,
        password: config.password,
        ...options,
      })
    : null;
  return configured;
}

export const isConfigured = () => configured;

export function getClient() {
  if (!client) {
    throw new Error('The controller address is not configured.');
  }
  return client;
}

export const getTopology = () => topology;

export async function refreshTopology() {
  topology = await getClient().detectTopology();
  snapshotCache = null;
  return topology;
}

const toNumber = (raw) => {
  const value = Number(raw);
  return raw === undefined || raw === '' || !Number.isFinite(value) ? null : value;
};

function readCircuit(values, name, info) {
  const ids = CIRCUITS[name];
  return {
    supply: toNumber(values[ids.supply]),
    supplySetpoint: toNumber(values[ids.supplySetpoint]),
    valve: toNumber(values[ids.valve]),
    operationMode: operationModeName(values[ids.operationMode]),
    room: info.roomSensor ? toNumber(values[ids.room]) : null,
    roomSetpoint: info.roomSensor ? toNumber(values[ids.roomSetpointUser]) : null,
  };
}

/** Read every register of the topology (cached a few seconds). */
export async function readSnapshot({ force = false } = {}) {
  if (!force && snapshotCache && Date.now() - snapshotCache.at < SNAPSHOT_TTL_MS) {
    return snapshotCache.data;
  }
  const ids = [SENSOR.OUTSIDE_TEMPERATURE, SENSOR.HOME_AWAY];
  const circuits = { l1: topology.l1, ...(topology.l2 ? { l2: topology.l2 } : {}) };
  for (const [name, info] of Object.entries(circuits)) {
    const c = CIRCUITS[name];
    ids.push(c.supply, c.supplySetpoint, c.valve, c.operationMode);
    if (info.roomSensor) {
      ids.push(c.room, c.roomSetpointUser);
    }
  }
  const values = await getClient().read(ids);
  const data = {
    outside: toNumber(values[SENSOR.OUTSIDE_TEMPERATURE]),
    homeAway: homeAwayName(values[SENSOR.HOME_AWAY]),
    l1: readCircuit(values, 'l1', topology.l1),
  };
  if (topology.l2) {
    data.l2 = readCircuit(values, 'l2', topology.l2);
  }
  snapshotCache = { at: Date.now(), data };
  return data;
}

export const invalidateSnapshot = () => {
  snapshotCache = null;
};
