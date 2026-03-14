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

  async addStartAuctionJob(auction: Auction): Promise<void> {
    await this.queue.add(
      'start-auction',
      { auctionId: auction.id },
      {
        delay: Math.max(0, new Date(auction.startAt).getTime() - Date.now()),
        jobId: `start-auction-${auction.id}`,
        removeOnComplete: true,
        removeOnFail: false,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
      },
    );
  }

  async addEndAuctionJob(auction: Auction): Promise<void> {
    await this.queue.add(
      'end-auction',
      { auctionId: auction.id },
      {
        delay: Math.max(0, new Date(auction.endAt).getTime() - Date.now()),
        jobId: `end-auction-${auction.id}`,
        removeOnComplete: true,
        removeOnFail: false,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
      },
    );
  }

  async cancelEndAuctionJob(auctionId: string): Promise<void> {
    await this.queue.remove(`end-auction-${auctionId}`);
  }

  async cancelStartAuctionJob(auctionId: string): Promise<void> {
    await this.queue.remove(`start-auction-${auctionId}`);
  }
}
