import { BearerAuthenticator } from '@sisense/sdk-rest-client';

import { SisenseSocket } from '../data-load/sockets/SisenseSocket.js';
import { TransportSocket } from '../data-load/sockets/TransportSocket.js';
import { SocketBuilder } from './socket-builder.js';

vi.mock('../data-load/sockets/SisenseSocket.js', () => ({ SisenseSocket: vi.fn() }));

describe('SocketBuilder with a transport', () => {
  it('gives a TransportSocket and never opens a WebSocket', () => {
    const transport = { runQuery: async () => undefined };
    const builder = new SocketBuilder(
      'https://box/',
      new BearerAuthenticator('https://box/', 't'),
      {
        transport,
      },
    );
    expect(builder.socket).toBeInstanceOf(TransportSocket);
    expect(SisenseSocket).not.toHaveBeenCalled();
  });

  it('still opens the WebSocket without one (boolean argument kept)', () => {
    const builder = new SocketBuilder(
      'https://box/',
      new BearerAuthenticator('https://box/', 't'),
      false,
    );
    void builder.socket;
    expect(SisenseSocket).toHaveBeenCalledTimes(1);
  });
});
