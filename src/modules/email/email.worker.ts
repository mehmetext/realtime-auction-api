import { Job, Worker } from 'bullmq';
import { redis } from '../../core/redis';
import { EmailService } from './email.service';

export class EmailWorker {
  constructor(private readonly emailService: EmailService) {
    const worker = new Worker('email', this.work.bind(this), {
      connection: redis,
    });

    console.log('Email worker is running!');

    worker.on('failed', (job, error) => {
      console.log('Job failed', job?.id, error);
    });
  }

  async work(job: Job) {
    switch (job.name) {
      case 'send-email':
        await this.sendEmail(job.data.email, job.data.subject, job.data.text);
        break;
      default:
        throw new Error('Invalid job name');
    }
  }

  async sendEmail(email: string, subject: string, text: string) {
    await this.emailService.sendEmail(email, subject, text);
  }
}
