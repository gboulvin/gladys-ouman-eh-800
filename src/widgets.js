// -----------------------------------------------------------------------------
// Dashboard widget: the essentials of the heating (live temperatures, current
// home/away mode, shortcut buttons). Declarative content, rendered by the core.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { getTopology, isConfigured, readSnapshot } from './controller.js';
import { circuitFeatureId, FEATURE as CIRCUIT_FEATURE } from './devices/circuit.js';
import { FEATURE as SYSTEM_FEATURE, systemFeatureId } from './devices/system.js';
import { HOME_AWAY_LABEL, MESSAGES, OPERATION_MODE_LABEL } from './i18n.js';
import { applyHomeAway } from './scenes.js';

const logger = createLogger({ name: 'widgets' });

export const HEATING_STATUS_WIDGET = 'heating_status';

const ACTIONS = { HOME: 'set_home', AWAY: 'set_away' };

async function statusItems() {
  if (!isConfigured()) {
    return [];
  }
  try {
    const data = await readSnapshot();
    const items = [];
    if (data.homeAway) {
      items.push({
        label: {
          en: 'Home/away mode',
          fr: 'Mode présence',
          de: 'Anwesenheitsmodus',
          es: 'Modo presencia',
        },
        icon: 'home',
        value: HOME_AWAY_LABEL[data.homeAway],
        color: data.homeAway === 'home' ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.INFO,
      });
    }
    if (data.l1.operationMode) {
      items.push({
        label: {
          en: 'Circuit 1 mode',
          fr: 'Mode circuit 1',
          de: 'Modus Kreis 1',
          es: 'Modo circuito 1',
        },
        icon: 'sliders',
        value: OPERATION_MODE_LABEL[data.l1.operationMode],
        color: WIDGET_COLORS.NEUTRAL,
      });
    }
    return items;
  } catch (err) {
    logger.warn(`Widget status unavailable: ${err.message}`);
    return [
      {
        label: { en: 'Controller', fr: 'Régulateur', de: 'Regler', es: 'Regulador' },
        icon: 'wifi-off',
        value: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inaccesible' },
        color: WIDGET_COLORS.DANGER,
      },
    ];
  }
}

export const WIDGETS = {
  [HEATING_STATUS_WIDGET]: {
    async get(gladys) {
      logger.debug(`onWidgetGet <- ${HEATING_STATUS_WIDGET}`);
      const components = [
        {
          type: 'value',
          label: { en: 'Outside', fr: 'Extérieur', de: 'Außen', es: 'Exterior' },
          icon: 'thermometer',
          device_feature: systemFeatureId(gladys, SYSTEM_FEATURE.OUTSIDE),
        },
        {
          type: 'value',
          label: { en: 'Supply water', fr: "Départ d'eau", de: 'Vorlauf', es: 'Ida de agua' },
          icon: 'droplet',
          device_feature: circuitFeatureId(gladys, 'l1', CIRCUIT_FEATURE.SUPPLY),
        },
      ];
      if (getTopology().l1.roomSensor) {
        components.push({
          type: 'value',
          label: { en: 'Room', fr: 'Pièce', de: 'Raum', es: 'Habitación' },
          icon: 'home',
          device_feature: circuitFeatureId(gladys, 'l1', CIRCUIT_FEATURE.ROOM),
        });
      }
      const items = await statusItems();
      if (items.length > 0) {
        components.push({ type: 'status', items });
      }
      // `params` are declared here and sent back as-is: no user input.
      components.push(
        {
          type: 'button',
          label: { en: 'Home', fr: 'Présent', de: 'Zu Hause', es: 'En casa' },
          icon: 'home',
          style: 'secondary',
          action: { key: ACTIONS.HOME },
        },
        {
          type: 'button',
          label: { en: 'Away', fr: 'Absent', de: 'Abwesend', es: 'Fuera' },
          icon: 'log-out',
          style: 'secondary',
          action: { key: ACTIONS.AWAY },
        },
      );
      return { ttl_seconds: 60, components };
    },

    async action(gladys, { actionKey }) {
      logger.info(`onWidgetAction <- ${HEATING_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.HOME || actionKey === ACTIONS.AWAY) {
        const mode = actionKey === ACTIONS.HOME ? 'home' : 'away';
        await applyHomeAway(mode);
        return MESSAGES.homeAwaySet(mode);
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
