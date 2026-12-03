// -----------------------------------------------------------------------------
// Device registry. Each device blueprint exposes:
//   - key, deviceExternalId(gladys), buildDevice(gladys, config)
//   - isEnabled() (optional): false while the device does not exist on this
//     controller (circuit 2 without the second circuit)
//   - onPoll(gladys, config), onSetValue(gladys, {...}) (optional)
//   - sceneTriggers (optional): manifest `scene_triggers` keys it fires
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { system } from './system.js';
import { circuitL1, circuitL2 } from './circuit.js';

export const DEVICE_BLUEPRINTS = [system, circuitL1, circuitL2];

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

const isEnabled = (bp) => bp.isEnabled?.() ?? true;

/** Discovery payload for Gladys (the devices that exist on this controller). */
export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.filter(isEnabled).map((bp) => bp.buildDevice(gladys, config));
}

/** Find the blueprint owning a device, from its external_id. */
export function findBlueprintByDevice(gladys, device) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys) === device.external_id);
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: route the poll to the owner blueprint, at
 * the interval the user chose (`poll_frequency`, seconds). Gladys polls once a
 * minute at most; slower intervals are applied by skipping polls.
 * Resolves `true` when the device was read, `false` when skipped.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const blueprint = findBlueprintByDevice(gladys, device);
    if (!blueprint || typeof blueprint.onPoll !== 'function') {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await blueprint.onPoll(gladys, config);
    lastReads.set(device.external_id, now);
    return true;
  };
}
