// -----------------------------------------------------------------------------
// Device type: HEATING CIRCUIT (L1, and L2 when installed). One device per
// circuit: supply water, valve and, with a room sensor, the room temperature
// and an adjustable room setpoint.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { getClient, getTopology, invalidateSnapshot, readSnapshot } from '../controller.js';
import { ROOM_SETPOINT_RANGE } from '../ouman/client.js';

const logger = createLogger({ name: 'circuit' });

export const FEATURE = {
  SUPPLY: 'supply-temperature',
  SUPPLY_SETPOINT: 'supply-setpoint',
  VALVE: 'valve-position',
  ROOM: 'room-temperature',
  ROOM_SETPOINT: 'room-setpoint',
};

export const circuitFeatureId = (gladys, circuit, feature) =>
  gladys.externalIds('circuit', circuit).feature(feature);

const celsiusSensor = (name, externalId, min, max) => ({
  name,
  external_id: externalId,
  category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
  type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.CELSIUS,
  min,
  max,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

/** Blueprint of the circuit `circuit` ('l1' | 'l2'). */
export function createCircuit(circuit, label) {
  const platformId = `${circuit}`;
  const idsOf = (gladys) => gladys.externalIds('circuit', platformId);

  return {
    key: `circuit-${circuit}`,
    circuit,

    // Circuit 2 only exists when the controller reports it installed.
    isEnabled: () => circuit === 'l1' || getTopology().l2 !== null,

    deviceExternalId: (gladys) => idsOf(gladys).device,

    buildDevice(gladys) {
      const ids = idsOf(gladys);
      const features = [
        celsiusSensor('Supply water temperature', ids.feature(FEATURE.SUPPLY), 0, 120),
        celsiusSensor('Supply water setpoint', ids.feature(FEATURE.SUPPLY_SETPOINT), 0, 120),
        {
          name: 'Valve position',
          external_id: ids.feature(FEATURE.VALVE),
          category: DEVICE_FEATURE_CATEGORIES.UNKNOWN,
          type: DEVICE_FEATURE_TYPES.UNKNOWN.UNKNOWN,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ];
      if (getTopology()[circuit]?.roomSensor) {
        features.push(celsiusSensor('Room temperature', ids.feature(FEATURE.ROOM), -10, 50), {
          name: 'Room setpoint',
          external_id: ids.feature(FEATURE.ROOM_SETPOINT),
          category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
          type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: ROOM_SETPOINT_RANGE.min,
          max: ROOM_SETPOINT_RANGE.max,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        });
      }
      return {
        name: `Ouman EH-800 ${label}`,
        external_id: ids.device,
        should_poll: true,
        poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
        features,
      };
    },

    async onPoll(gladys) {
      const ids = idsOf(gladys);
      const data = (await readSnapshot())[circuit];
      if (!data) {
        return;
      }
      const readings = [
        [FEATURE.SUPPLY, data.supply],
        [FEATURE.SUPPLY_SETPOINT, data.supplySetpoint],
        [FEATURE.VALVE, data.valve],
        [FEATURE.ROOM, data.room],
        [FEATURE.ROOM_SETPOINT, data.roomSetpoint],
      ];
      const states = readings
        .filter(([, value]) => value !== null)
        .map(([feature, state]) => ({
          device_feature_external_id: ids.feature(feature),
          state,
        }));
      if (states.length > 0) {
        await gladys.publishStates(states);
      }
    },

    async onSetValue(gladys, { feature, value }) {
      const ids = idsOf(gladys);
      if (feature.external_id !== ids.feature(FEATURE.ROOM_SETPOINT)) {
        throw new Error(`Feature ${feature.external_id} is read-only`);
      }
      logger.info(`Room setpoint ${circuit} <- ${value} °C`);
      const applied = await getClient().setRoomSetpoint(circuit, Number(value));
      invalidateSnapshot();
      await gladys.publishState(feature.external_id, applied);
    },
  };
}

export const circuitL1 = createCircuit('l1', 'L1');
export const circuitL2 = createCircuit('l2', 'L2');
