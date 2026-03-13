import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';

export class SocketServer {
  private io: Server;
  private static instance: SocketServer;

  constructor(private httpServer: HttpServer) {
    this.io = new Server(this.httpServer);
    console.log('Socket server is running on port 4000!');
  }

  static getInstance(httpServer: HttpServer): SocketServer {
    if (!SocketServer.instance) {
      SocketServer.instance = new SocketServer(httpServer);
    }
    return SocketServer.instance;
  }
}
