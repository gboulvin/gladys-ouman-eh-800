# Ouman EH-800

Local monitoring and control of Ouman EH-800 heating controllers (Finnish heating regulators).

_Intégration Ouman EH-800 pour Gladys Assistant : lecture et pilotage en local._

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

> Status: in development. Follow the progress in the [issues](https://github.com/gboulvin/gladys-ouman-eh-800/issues).

## Install

From Gladys: **Integrations** → external integrations store → **Ouman EH-800** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-ouman-eh-800 · Open in a codespace: https://codespaces.new/gboulvin/gladys-ouman-eh-800

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-ouman-eh-800:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
