import { Job, Worker } from 'bullmq';
import { redis } from '../../core/redis';
import { SocketEmitter } from '../../core/socket/socket.emitter';
import { EmailQueue } from '../email/email.queue';
import { AuctionService } from './auction.service';

export class AuctionWorker {
  private readonly ioEmitter = SocketEmitter.getIOEmitter();

  constructor(
    private readonly auctionService: AuctionService,
    private readonly emailQueue: EmailQueue,
  ) {
    const worker = new Worker('auction', this.work.bind(this), {
      connection: redis,
    });

    console.log('Auction worker is running!');

    worker.on('failed', (job, error) => {
      console.log('Job failed', job?.id, error);
    });
  }

  async work(job: Job) {
    switch (job.name) {
      case 'end-auction':
        await this.endAuction(job.data.auctionId);
        break;
      case 'start-auction':
        await this.startAuction(job.data.auctionId);
        break;
      default:
        throw new Error('Invalid job name');
    }
  }

  async startAuction(auctionId: string) {
    await this.auctionService.startAuction(auctionId);

    this.ioEmitter.of('/auctions').to(auctionId).emit('started');
  }

  async endAuction(auctionId: string) {
    const auction = await this.auctionService.getAuctionById(auctionId);
    if (!auction) {
      throw new Error('Auction not found');
    }

    // 1. Close auction
    await this.auctionService.endAuction(auctionId);

    // 2. Get last bid
    const lastBid = await this.auctionService.getLastBid(auctionId);

    this.ioEmitter
      .of('/auctions')
      .to(auctionId)
      .emit(
        'auction:ended',
        lastBid
          ? {
              winnerId: lastBid?.user.id,
              finalPrice: lastBid?.amount,
            }
          : null,
      );

    if (lastBid?.user.id) {
      await this.auctionService.updateAuctionWinner(auctionId, lastBid.user.id);
    }

    // 3. Add email job to queue
    await this.emailQueue.addSendEmailJob(
      auction.seller.email,
      'Auction ended',
      `Your auction ${auction.title} has ended. The winner is ${lastBid?.user.email}. The final price is ${lastBid?.amount}.`,
    );

    // 4. Clear redis
    await redis.del(`auction:price:${auctionId}`);
  }
}
