import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and trims the address', () => {
  const config = normalizeConfig({ url: ' http://10.0.0.5 ', username: 'u', password: 'p' });
  assert.equal(config.url, 'http://10.0.0.5');
  assert.equal(config.username, 'u');
  assert.equal(config.password, 'p');
});

test('normalizeConfig coerces the poll frequency and rejects nonsense', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});
