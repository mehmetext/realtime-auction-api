import { Queue } from 'bullmq';
import { redis } from '../../core/redis';

export class EmailQueue {
  private readonly queue: Queue;

  constructor() {
    this.queue = new Queue('email', {
      connection: redis,
    });
  }

  async addSendEmailJob(email: string, subject: string, text: string): Promise<void> {
    await this.queue.add(
      'send-email',
      { email, subject, text },
      {
        delay: 1000,
        jobId: `send-email-${email}-${Date.now()}`,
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
}
