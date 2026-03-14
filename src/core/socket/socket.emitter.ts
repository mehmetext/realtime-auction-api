import { Emitter } from '@socket.io/redis-emitter';
import { redis } from '../redis';

export class SocketEmitter {
  private static ioEmitter: Emitter;
  private static instance: SocketEmitter;

  private constructor() {
    console.log('SocketEmitter initialized');
  }

  public static initialize(): SocketEmitter {
    if (!SocketEmitter.instance) {
      SocketEmitter.instance = new SocketEmitter();
      SocketEmitter.ioEmitter = new Emitter(redis);
    }
    return SocketEmitter.instance;
  }

  public static getIOEmitter(): Emitter {
    if (!SocketEmitter.ioEmitter) {
      throw new Error('SocketEmitter is not initialized. Call SocketEmitter.initialize() first.');
    }
    return SocketEmitter.ioEmitter;
  }
}
