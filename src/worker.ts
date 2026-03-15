import 'dotenv/config';
import 'reflect-metadata';
import { AppDataSource } from './core/database/data-source';
import { SocketEmitter } from './core/socket/socket.emitter';
import { Auction } from './modules/auction/auction.entity';
import { AuctionQueue } from './modules/auction/auction.queue';
import { AuctionService } from './modules/auction/auction.service';
import { AuctionWorker } from './modules/auction/auction.worker';
import { Bid } from './modules/bid/bid.entity';
import { EmailQueue } from './modules/email/email.queue';

async function main() {
  await AppDataSource.initialize();
  SocketEmitter.initialize();

  const auctionService = new AuctionService(
    AppDataSource.getRepository(Auction),
    new AuctionQueue(),
    AppDataSource.getRepository(Bid),
  );

  const emailQueue = new EmailQueue();
  new AuctionWorker(auctionService, emailQueue);

  console.log('Worker is running!');
}

main();
