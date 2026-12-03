// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  url: '',
  username: '',
  password: '',
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 60,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    url: String(raw.url ?? DEFAULT_CONFIG.url).trim(),
    username: String(raw.username ?? DEFAULT_CONFIG.username),
    password: String(raw.password ?? DEFAULT_CONFIG.password),
    poll_frequency: Number.isFinite(poll) && poll > 0 ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}
