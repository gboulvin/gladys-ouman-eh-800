import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  OumanAuthError,
  OumanClient,
  OumanCommunicationError,
  normalizeAddress,
  parseResponse,
} from '../src/ouman/client.js';
import { CREDENTIALS, createFakeController } from './support/fakeController.js';

const clientFor = (options, creds = CREDENTIALS) => {
  const controller = createFakeController(options);
  return { controller, client: new OumanClient({ ...creds, fetchImpl: controller.fetchImpl }) };
};

test('parseResponse reads key=value pairs and ignores the trailing null byte', () => {
  const { prefix, values } = parseResponse('request?S_227_85=-3.5;S_135_85=1;\0');
  assert.equal(prefix, 'request');
  assert.deepEqual(values, { S_227_85: '-3.5', S_135_85: '1' });
});

test('normalizeAddress adds the scheme and strips trailing slashes', () => {
  assert.equal(normalizeAddress('192.168.1.100'), 'http://192.168.1.100');
  assert.equal(normalizeAddress(' http://ouman.local/ '), 'http://ouman.local');
  assert.equal(normalizeAddress(''), '');
});

test('login succeeds with good credentials and fails with bad ones', async () => {
  const good = clientFor();
  await good.client.login();
  assert.equal(good.controller.state.loggedIn, true);
  const bad = clientFor({}, { ...CREDENTIALS, password: 'nope' });
  await assert.rejects(bad.client.login(), OumanAuthError);
});

test('a write while logged out logs in and retries', async () => {
  const { client, controller } = clientFor();
  const applied = await client.setRoomSetpoint('l1', 22.04);
  assert.equal(applied, 22);
  assert.equal(controller.state.registers.S_81_85, '22');
  assert.ok(controller.state.requests.some((url) => url.includes('/login?')));
});

test('a room setpoint out of range is refused before any request', async () => {
  const { client, controller } = clientFor();
  await assert.rejects(client.setRoomSetpoint('l1', 60), RangeError);
  assert.equal(controller.state.requests.length, 0);
});

test('home/away and operation mode are written and confirmed', async () => {
  const { client, controller } = clientFor({ loggedIn: true });
  assert.equal(await client.setHomeAway('away'), 'away');
  assert.equal(controller.state.registers.S_135_85, '1');
  assert.equal(await client.setOperationMode('l1', 'standby'), 'standby');
  assert.equal(controller.state.registers.S_59_85, '5');
  await assert.rejects(client.setOperationMode('l1', 'bogus'), RangeError);
});

test('the topology reports circuit 2 and room sensors, "on,error" counting as installed', async () => {
  const { client, controller } = clientFor({ l2: true, roomSensor: true });
  assert.deepEqual(await client.detectTopology(), {
    l1: { roomSensor: true },
    l2: { roomSensor: true },
  });
  controller.state.registers.S_261_111 = 'on,error';
  assert.equal((await client.detectTopology()).l1.roomSensor, true);
  assert.equal((await clientFor({ l2: false }).client.detectTopology()).l2, null);
});

test('an unreachable controller is a communication error', async () => {
  const client = new OumanClient({
    ...CREDENTIALS,
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });
  await assert.rejects(client.read(['S_227_85']), OumanCommunicationError);
});
