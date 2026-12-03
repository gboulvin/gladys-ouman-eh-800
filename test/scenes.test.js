import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { configure, refreshTopology } from '../src/controller.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { checkHomeAway, resetEvents } from '../src/events.js';
import { normalizeConfig } from '../src/config.js';
import { CREDENTIALS, createFakeController } from './support/fakeController.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const gladys = createFakeGladys();
let controller;

beforeEach(async () => {
  controller = createFakeController({ l2: true });
  configure(normalizeConfig(CREDENTIALS), { fetchImpl: controller.fetchImpl });
  resetEvents();
  await refreshTopology();
});

const outputKeys = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

async function run(key, fields) {
  const outputs = await SCENE_ACTIONS[key](gladys, { fields });
  for (const name of Object.keys(outputs)) {
    assert.ok(outputKeys(key).includes(name), `output "${name}" is not declared`);
  }
  return outputs;
}

test('set_home_away writes the controller and returns the mode', async () => {
  assert.deepEqual(await run('set_home_away', { mode: 'away' }), { mode: 'away' });
  assert.equal(controller.state.registers.S_135_85, '1');
});

test('set_home_away never fires the home_away_changed trigger (no scene loop)', async () => {
  await checkHomeAway(gladys, 'home');
  await run('set_home_away', { mode: 'away' });
  await checkHomeAway(gladys, 'away');
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('set_operation_mode targets the chosen circuit', async () => {
  assert.deepEqual(await run('set_operation_mode', { circuit: 'l2', mode: 'standby' }), {
    mode: 'standby',
  });
  assert.equal(controller.state.registers.S_146_85, '5');
  assert.equal(controller.state.registers.S_59_85, '0');
});

test('set_room_setpoint writes the setpoint and rejects an out-of-range one', async () => {
  assert.deepEqual(await run('set_room_setpoint', { circuit: 'l1', temperature: 22 }), {
    temperature: 22,
  });
  await assert.rejects(run('set_room_setpoint', { circuit: 'l1', temperature: 99 }));
});

test('refresh returns the outside temperature and the mode', async () => {
  assert.deepEqual(await run('refresh', {}), { outside_temperature: -3.5, home_away: 'home' });
});

test('the test_connection action reports success and failures', async () => {
  const connected = await ACTIONS.test_connection();
  assert.match(connected.en, /Connected/);
  configure(normalizeConfig({ ...CREDENTIALS, password: 'bad' }), {
    fetchImpl: controller.fetchImpl,
  });
  assert.match((await ACTIONS.test_connection()).en, /Wrong username/);
  configure(normalizeConfig(CREDENTIALS), {
    fetchImpl: async () => {
      throw new Error('down');
    },
  });
  assert.match((await ACTIONS.test_connection()).en, /does not answer/);
  configure(normalizeConfig());
  assert.match((await ACTIONS.test_connection()).en, /address/);
});
