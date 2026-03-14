import 'dotenv/config';
import 'reflect-metadata';
import { AuctionWorker } from './modules/auction/auction.worker';

new AuctionWorker();

console.log('Worker is running!');
