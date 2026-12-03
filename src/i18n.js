// Texts shown by the code, in the four languages of the manifest.
export const HOME_AWAY_LABEL = {
  home: { en: 'Home', fr: 'Présent', de: 'Zu Hause', es: 'En casa' },
  away: { en: 'Away', fr: 'Absent', de: 'Abwesend', es: 'Fuera' },
  off: { en: 'Off', fr: 'Arrêt', de: 'Aus', es: 'Apagado' },
};

export const OPERATION_MODE_LABEL = {
  auto: { en: 'Automatic', fr: 'Automatique', de: 'Automatik', es: 'Automático' },
  temperature_drop: {
    en: 'Temperature drop',
    fr: 'Abaissement',
    de: 'Temperaturabsenkung',
    es: 'Descenso de temperatura',
  },
  big_temperature_drop: {
    en: 'Big temperature drop',
    fr: 'Grand abaissement',
    de: 'Große Absenkung',
    es: 'Gran descenso',
  },
  nominal: { en: 'Nominal', fr: 'Nominal', de: 'Nennwert', es: 'Nominal' },
  standby: { en: 'Standby', fr: 'Veille', de: 'Standby', es: 'En espera' },
  manual_valve: {
    en: 'Manual valve control',
    fr: 'Vanne manuelle',
    de: 'Manuelle Ventilsteuerung',
    es: 'Válvula manual',
  },
};

export const MESSAGES = {
  homeAwaySet: (mode) => ({
    en: `Mode set: ${HOME_AWAY_LABEL[mode].en}.`,
    fr: `Mode réglé : ${HOME_AWAY_LABEL[mode].fr}.`,
    de: `Modus gesetzt: ${HOME_AWAY_LABEL[mode].de}.`,
    es: `Modo establecido: ${HOME_AWAY_LABEL[mode].es}.`,
  }),
  notConfigured: {
    en: 'Set the controller address first.',
    fr: "Renseignez d'abord l'adresse du régulateur.",
    de: 'Geben Sie zuerst die Adresse des Reglers an.',
    es: 'Indique primero la dirección del regulador.',
  },
  connected: {
    en: 'Connected to the controller.',
    fr: 'Connecté au régulateur.',
    de: 'Mit dem Regler verbunden.',
    es: 'Conectado al regulador.',
  },
  unreachable: {
    en: 'The controller does not answer, check the address and the network.',
    fr: 'Le régulateur ne répond pas, vérifiez l’adresse et le réseau.',
    de: 'Der Regler antwortet nicht, prüfen Sie Adresse und Netzwerk.',
    es: 'El regulador no responde, compruebe la dirección y la red.',
  },
  wrongLogin: {
    en: 'Wrong username or password.',
    fr: "Nom d'utilisateur ou mot de passe incorrect.",
    de: 'Falscher Benutzername oder Passwort.',
    es: 'Usuario o contraseña incorrectos.',
  },
};
