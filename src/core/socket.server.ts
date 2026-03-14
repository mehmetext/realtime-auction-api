import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';

export class SocketServer {
  private static io: Server;
  private static instance: SocketServer;

  private constructor() {
    console.log('SocketServer initialized');
  }

  public static initialize(httpServer: HttpServer): SocketServer {
    if (!SocketServer.instance) {
      SocketServer.instance = new SocketServer();

      SocketServer.io = new Server(httpServer, {
        cors: {
          origin: '*',
          methods: ['GET', 'POST'],
        },
      });
    }
    return SocketServer.instance;
  }

  public static getIO(): Server {
    if (!SocketServer.io) {
      throw new Error(
        'SocketServer is not initialized. Call SocketServer.initialize(httpServer) first.',
      );
    }
    return SocketServer.io;
  }
}
