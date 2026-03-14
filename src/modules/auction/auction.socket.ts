import { SocketServer } from '../../core/socket/socket.server';

export class AuctionSocket {
  private readonly io = SocketServer.getIO();

  constructor() {
    this.io.on('connection', (socket) => {
      socket.on('join-auction', (auctionId) => {
        socket.join(`auction:${auctionId}`);
      });

      socket.on('leave-auction', (auctionId) => {
        socket.leave(`auction:${auctionId}`);
      });
    });
  }
}
