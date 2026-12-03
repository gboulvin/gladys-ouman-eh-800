// -----------------------------------------------------------------------------
// Scene actions: commands a scene author places in a scene. Declared in the
// manifest `scene_actions` (key, label, fields, outputs) and handled here by
// the same key; index.js registers them with `gladys.onSceneAction`.
// Throwing fails THIS action only. Never fire a scene event from here (a scene
// bound to it would loop): the home/away change is recorded as already known.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { getClient, invalidateSnapshot, readSnapshot } from './controller.js';
import { rememberHomeAway } from './events.js';

const logger = createLogger({ name: 'scenes' });

export async function applyHomeAway(mode) {
  await getClient().setHomeAway(mode);
  rememberHomeAway(mode);
  invalidateSnapshot();
  return mode;
}

export const SCENE_ACTIONS = {
  async set_home_away(gladys, { fields }) {
    logger.info(`Scene action set_home_away <- ${fields.mode}`);
    return { mode: await applyHomeAway(fields.mode) };
  },

  async set_operation_mode(gladys, { fields }) {
    logger.info(`Scene action set_operation_mode <- ${fields.circuit} ${fields.mode}`);
    const mode = await getClient().setOperationMode(fields.circuit, fields.mode);
    invalidateSnapshot();
    return { mode };
  },

  async set_room_setpoint(gladys, { fields }) {
    logger.info(`Scene action set_room_setpoint <- ${fields.circuit} ${fields.temperature}`);
    const temperature = await getClient().setRoomSetpoint(
      fields.circuit,
      Number(fields.temperature),
    );
    invalidateSnapshot();
    return { temperature };
  },

  async refresh() {
    const data = await readSnapshot({ force: true });
    return { outside_temperature: data.outside ?? 0, home_away: data.homeAway ?? 'unknown' };
  },
};
