// An in-memory Ouman EH-800: answers the web interface protocol, no network.
export function createFakeController({ l2 = false, roomSensor = true, loggedIn = false } = {}) {
  const registers = {
    S_227_85: '-3.5', // outside
    S_135_85: '0', // home/away
    S_222_85: '0',
    S_140_85: l2 ? '1' : '0',
    S_261_111: roomSensor ? 'on' : 'off',
    S_295_111: 'on',
    S_259_85: '41.2',
    S_275_85: '43.0',
    S_272_85: '35',
    S_59_85: '0',
    S_261_85: '21.4',
    S_81_85: '21.0',
    S_293_85: '30.1',
    S_310_85: '31.0',
    S_306_85: '20',
    S_146_85: '0',
    S_295_85: '20.2',
    S_168_85: '20.0',
  };
  const state = { loggedIn, requests: [], alarms: {}, registers };
  const fetchImpl = async (url) => {
    state.requests.push(url);
    const { pathname, search } = new URL(url);
    const name = pathname.slice(1);
    const params = search
      .slice(1)
      .split(';')
      .map((pair) => pair.split('='))
      .filter(([key]) => key && !key.includes('GMT'));
    const reply = (status, body = '') => ({ ok: status < 400, status, text: async () => body });
    const echo = (ids) => `${name}?${ids.map((id) => `${id}=${registers[id] ?? ''}`).join(';')};\0`;
    if (name === 'login') {
      const given = Object.fromEntries(params);
      state.loggedIn = given.uid === 'user' && given.pwd === 'secret';
      return reply(200, `login?result=${state.loggedIn ? 'ok' : 'error'};`);
    }
    if (name === 'request') {
      return reply(200, echo(params.map(([id]) => id)));
    }
    if (name === 'update') {
      if (!state.loggedIn) {
        return reply(404);
      }
      for (const [id, value] of params) {
        registers[id.replace('@_', '')] = decodeURIComponent(value);
      }
      return reply(200, echo(params.map(([id]) => id.replace('@_', ''))));
    }
    if (name === 'alarms') {
      return reply(
        200,
        `alarms?${Object.entries(state.alarms)
          .map(([k, v]) => `${k}=${v}`)
          .join(';')};`,
      );
    }
    return reply(404);
  };
  return { fetchImpl, state };
}

export const CREDENTIALS = { url: '192.168.1.100', username: 'user', password: 'secret' };
