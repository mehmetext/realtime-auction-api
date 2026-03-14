import { Queue } from 'bullmq';
import { redis } from '../../core/redis';
import { Auction } from './auction.entity';

export class AuctionQueue {
  private readonly queue: Queue;

  constructor() {
    this.queue = new Queue('auction', {
      connection: redis,
    });
  }

  async addEndAuctionJob(auction: Auction): Promise<void> {
    await this.queue.add(
      'end-auction',
      { auctionId: auction.id },
      {
        delay: auction.endAt.getTime() - Date.now(),
        jobId: `end-auction-${auction.id}`,
      },
    );
  }

  async cancelEndAuctionJob(auctionId: string): Promise<void> {
    await this.queue.remove(`end-auction-${auctionId}`);
  }
}
