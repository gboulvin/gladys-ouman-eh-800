import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { configure, refreshTopology } from '../src/controller.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { HEATING_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { CREDENTIALS, createFakeController } from './support/fakeController.js';

const gladys = createFakeGladys();
const config = normalizeConfig(CREDENTIALS);
const widget = WIDGETS[HEATING_STATUS_WIDGET];
let controller;

beforeEach(async () => {
  controller = createFakeController({ roomSensor: true });
  configure(config, { fetchImpl: controller.fetchImpl });
  await refreshTopology();
});

const getContent = () => widget.get(gladys, { settings: {}, language: 'en', config });

test('the content is rendered exactly as sent', async () => {
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('the content stays valid when the controller is unreachable', async () => {
  configure(config, {
    fetchImpl: async () => {
      throw new Error('down');
    },
  });
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length >= 3);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the buttons switch the home/away mode and answer a short toast', async () => {
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  assert.equal(buttons.length, 2);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, { actionKey: action.key, params: {}, config });
    assert.ok(message.en.length <= 200);
  }
  assert.equal(controller.state.registers.S_135_85, '1');
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }));
});

test('refreshWidgets nudges every widget', () => {
  const g = createFakeGladys();
  refreshWidgets(g);
  assert.equal(g.fake.widgetRefreshes.length, Object.keys(WIDGETS).length);
});
