import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { configure, refreshTopology } from '../src/controller.js';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { resetEvents } from '../src/events.js';
import { normalizeConfig } from '../src/config.js';
import { CREDENTIALS, createFakeController } from './support/fakeController.js';

const config = normalizeConfig(CREDENTIALS);
let controller;
let gladys;

async function setup(options) {
  controller = createFakeController(options);
  configure(config, { fetchImpl: controller.fetchImpl });
  resetEvents();
  await refreshTopology();
  gladys = createFakeGladys();
}

beforeEach(() => setup({ l2: false, roomSensor: true }));

test('every blueprint exposes the required shape', () => {
  for (const bp of DEVICE_BLUEPRINTS) {
    assert.equal(typeof bp.key, 'string');
    assert.equal(typeof bp.deviceExternalId, 'function');
    assert.equal(typeof bp.buildDevice, 'function');
  }
});

test('discovery: the controller and circuit 1 only, without circuit 2', () => {
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, 2);
});

test('discovery: circuit 2 appears when installed, room features follow the sensor', async () => {
  await setup({ l2: true, roomSensor: false });
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, 3);
  const l1 = devices.find((d) => d.external_id.includes('l1'));
  assert.ok(!l1.features.some((f) => f.external_id.endsWith('room-setpoint')));
});

test('every feature carries name, min, max, read_only and has_feedback (fake Gladys accepts)', async () => {
  await setup({ l2: true, roomSensor: true });
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  for (const feature of devices.flatMap((d) => d.features)) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id} lacks ${key}`);
    }
  }
});

test('polling publishes the controller readings', async () => {
  await setup({ l2: true, roomSensor: true });
  const poll = createPoller();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    assert.equal(await poll(gladys, device, config), true);
  }
  const id = (type, p, f) => gladys.externalIds(type, p).feature(f);
  assert.equal(gladys.fake.lastState(id('controller', 'eh-800', 'outside-temperature')), -3.5);
  assert.equal(gladys.fake.lastState(id('circuit', 'l1', 'supply-temperature')), 41.2);
  assert.equal(gladys.fake.lastState(id('circuit', 'l1', 'room-setpoint')), 21);
  assert.equal(gladys.fake.lastState(id('circuit', 'l2', 'valve-position')), 20);
});

test('the poller skips a device read again before the configured interval', async () => {
  const poll = createPoller();
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(await poll(gladys, device, { ...config, poll_frequency: 600 }), true);
  assert.equal(await poll(gladys, device, { ...config, poll_frequency: 600 }), false);
});

test('setting the room setpoint writes the controller and publishes the new state', async () => {
  const bp = findBlueprintByDevice(gladys, {
    external_id: gladys.externalIds('circuit', 'l1').device,
  });
  const feature = buildDiscoveredDevices(gladys, config)
    .flatMap((d) => d.features)
    .find((f) => f.external_id.endsWith('room-setpoint'));
  await bp.onSetValue(gladys, { feature, value: 22.5 });
  assert.equal(controller.state.registers.S_81_85, '22.5');
  assert.equal(gladys.fake.lastState(feature.external_id), 22.5);
  const readOnly = buildDiscoveredDevices(gladys, config)
    .flatMap((d) => d.features)
    .find((f) => f.read_only);
  await assert.rejects(bp.onSetValue(gladys, { feature: readOnly, value: 1 }));
});

test('a home/away change fires the trigger once, the first read is a baseline', async () => {
  const poll = createPoller();
  const [device] = buildDiscoveredDevices(gladys, config);
  const fresh = { ...config, poll_frequency: 1 };
  await poll(gladys, device, fresh);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  controller.state.registers.S_135_85 = '1';
  await findBlueprintByDevice(gladys, device).onPoll(gladys, fresh);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, 'home_away_changed');
  assert.deepEqual(gladys.fake.sceneEvents[0].data, { mode: 'away', previous: 'home' });
});

test('a new alarm fires alarm_raised once', async () => {
  const [device] = buildDiscoveredDevices(gladys, config);
  const bp = findBlueprintByDevice(gladys, device);
  await bp.onPoll(gladys, config);
  controller.state.alarms = { A_1: '1', A_2: '0' };
  await bp.onPoll(gladys, config);
  await bp.onPoll(gladys, config);
  const alarms = gladys.fake.sceneEvents.filter((e) => e.key === 'alarm_raised');
  assert.equal(alarms.length, 1);
  assert.deepEqual(alarms[0].data, { alarm: 'A_1' });
});
