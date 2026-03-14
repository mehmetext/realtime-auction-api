import { SocketServer } from '../../core/socket/socket.server';
import { AuctionStatus } from './auction.entity';
import { AuctionService } from './auction.service';

export class AuctionSocket {
  private readonly io = SocketServer.getIO();

  constructor(private readonly auctionService: AuctionService) {
    const auctionsNsp = this.io.of('/auctions');

    auctionsNsp.on('connection', (socket) => {
      socket.on('join-auction', async (auctionId) => {
        const auction = await this.auctionService.getAuctionById(auctionId);

        if (!auction) {
          socket.emit('error', 'Auction not found');
          return;
        }

        if (auction.status !== AuctionStatus.ACTIVE) {
          socket.emit('error', 'Auction is not active');
          return;
        }

        await socket.join(auctionId);
      });

      socket.on('leave-auction', (auctionId) => {
        socket.leave(auctionId);
      });
    });
  }
}
