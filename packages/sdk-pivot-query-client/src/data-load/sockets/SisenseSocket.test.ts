import EventEmitter from 'events';

import { SisenseSocket } from './SisenseSocket.js';

const createSocket = () => {
  const io = new EventEmitter();
  const socket = new SisenseSocket(io as unknown as SocketIOClient.Socket, {});
  socket.subcribeOnSocketReadiness();
  return { io, socket };
};

describe('SisenseSocket readiness', () => {
  it('is ready once the server listens and registers', () => {
    const { io, socket } = createSocket();
    expect(socket.isReady()).toBe(false);

    io.emit('listen');
    io.emit('register');

    expect(socket.isReady()).toBe(true);
  });

  it('is not ready after a disconnect until the server listens and registers again', () => {
    const { io, socket } = createSocket();
    io.emit('listen');
    io.emit('register');

    io.emit('disconnect');
    expect(socket.isReady()).toBe(false);

    io.emit('listen');
    io.emit('register');
    expect(socket.isReady()).toBe(true);
  });
});
