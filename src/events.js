// -----------------------------------------------------------------------------
// Scene triggers: something HAPPENED on the controller. They are detected when
// the controller device polls, and fired with `gladys.publishSceneEvent`.
// Never fire one as a consequence of a scene action: a scene bound to the
// event would loop through the integration. That is why changes made by this
// integration (home/away action) are recorded as "already known" first.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { getClient } from './controller.js';

const logger = createLogger({ name: 'events' });

export const HOME_AWAY_CHANGED = 'home_away_changed';
export const ALARM_RAISED = 'alarm_raised';

let lastHomeAway = null;
let knownAlarms = null;

export function resetEvents() {
  lastHomeAway = null;
  knownAlarms = null;
}

/** Record a mode we set ourselves, so it does not fire the trigger. */
export function rememberHomeAway(mode) {
  lastHomeAway = mode;
}

export async function checkHomeAway(gladys, mode) {
  if (mode === null) {
    return;
  }
  const previous = lastHomeAway;
  lastHomeAway = mode;
  // The first reading is a baseline, not a change.
  if (previous !== null && previous !== mode) {
    await gladys.publishSceneEvent(HOME_AWAY_CHANGED, { mode, previous });
  }
}

/** Alarms the controller reports as active (non-empty, non-zero value). */
export function activeAlarms(values) {
  return Object.entries(values)
    .filter(([, value]) => value !== '' && value !== '0')
    .map(([id]) => id);
}

export async function checkAlarms(gladys) {
  let current;
  try {
    current = new Set(activeAlarms(await getClient().alarms()));
  } catch (err) {
    // Alarms are a bonus read: never fail the sensors' poll because of them.
    logger.warn(`Cannot read the alarms: ${err.message}`);
    return;
  }
  const previous = knownAlarms;
  knownAlarms = current;
  if (previous === null) {
    return;
  }
  for (const alarm of current) {
    if (!previous.has(alarm)) {
      await gladys.publishSceneEvent(ALARM_RAISED, { alarm });
    }
  }
}
