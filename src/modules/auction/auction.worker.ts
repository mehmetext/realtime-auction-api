import { Job, Worker } from 'bullmq';
import { redis } from '../../core/redis';
import { SocketEmitter } from '../../core/socket/socket.emitter';
import { AuctionService } from './auction.service';

export class AuctionWorker {
  private readonly ioEmitter = SocketEmitter.getIOEmitter();

  constructor(private readonly auctionService: AuctionService) {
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
  }

  async endAuction(auctionId: string) {
    console.log('endAuction', auctionId);
    // 1. Son teklifi bul
    // 2. Auction'ı kapat
    await this.auctionService.endAuction(auctionId);

    this.ioEmitter.to(`auction:${auctionId}`).emit('auction:ended', {
      /*  winnerId,
      finalPrice, */
    });
    // 3. Email queue'ya ekle
    // 4. Redis'i temizle
  }
}
