// Manifest `actions`: buttons of the Configuration screen.
import { getClient, isConfigured, refreshTopology } from './controller.js';
import { OumanAuthError } from './ouman/client.js';
import { MESSAGES } from './i18n.js';

export const ACTIONS = {
  // Checks the address (a read) and the credentials (a login).
  async test_connection() {
    if (!isConfigured()) {
      return MESSAGES.notConfigured;
    }
    try {
      await refreshTopology();
      await getClient().login();
      return MESSAGES.connected;
    } catch (err) {
      return err instanceof OumanAuthError ? MESSAGES.wrongLogin : MESSAGES.unreachable;
    }
  },
};
