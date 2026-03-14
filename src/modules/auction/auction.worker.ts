import { Job, Worker } from 'bullmq';
import { redis } from '../../core/redis';

export class AuctionWorker {
  constructor() {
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
