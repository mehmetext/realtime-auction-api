import { Emitter } from '@socket.io/redis-emitter';
import { redis } from '../redis';

export class SocketWorker {
  private static ioEmitter: Emitter;
  private static instance: SocketWorker;

  private constructor() {
    console.log('SocketWorker initialized');
  }

  public static initialize(): SocketWorker {
    if (!SocketWorker.instance) {
      SocketWorker.instance = new SocketWorker();
      SocketWorker.ioEmitter = new Emitter(redis);
    }
    return SocketWorker.instance;
  }

  public static getIOEmitter(): Emitter {
    if (!SocketWorker.ioEmitter) {
      throw new Error('SocketWorker is not initialized. Call SocketWorker.initialize() first.');
    }
    return SocketWorker.ioEmitter;
  }
}
