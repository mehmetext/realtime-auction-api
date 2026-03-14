import { Job, Worker } from 'bullmq';
import { redis } from '../../core/redis';

export class AuctionWorker {
  constructor() {
    new Worker('auction', this.work, {
      connection: redis,
    });
  }

  async work(job: Job) {
    switch (job.name) {
      case 'end-auction':
        await this.endAuction(job.data.auctionId);
        break;
      default:
        throw new Error('Invalid job name');
    }
  }

  async endAuction(auctionId: string) {
    console.log('endAuction', auctionId);
    // 1. Son teklifi bul
    // 2. Auction'ı kapat
    // 3. Email queue'ya ekle
    // 4. Redis'i temizle
  }
}
