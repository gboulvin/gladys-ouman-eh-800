// -----------------------------------------------------------------------------
// Device "controller": what is shared by the whole EH-800 (outside temperature).
// The controller has no serial number readable over its web interface: one
// integration instance = one controller, so the platform id is fixed.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { readSnapshot } from '../controller.js';
import { checkAlarms, checkHomeAway } from '../events.js';

const DEVICE_TYPE = 'controller';
const PLATFORM_DEVICE_ID = 'eh-800';

export const FEATURE = { OUTSIDE: 'outside-temperature' };

export const systemFeatureId = (gladys, feature) =>
  gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(feature);

export const system = {
  key: DEVICE_TYPE,

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  // Fired by this device when it polls (see src/events.js).
  sceneTriggers: ['home_away_changed', 'alarm_raised'],

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Ouman EH-800',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Outside temperature',
          external_id: ids.feature(FEATURE.OUTSIDE),
          category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: -60,
          max: 60,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  async onPoll(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const data = await readSnapshot({ force: true });
    if (data.outside !== null) {
      await gladys.publishState(ids.feature(FEATURE.OUTSIDE), data.outside);
    }
    await checkHomeAway(gladys, data.homeAway);
    await checkAlarms(gladys);
  },
};
