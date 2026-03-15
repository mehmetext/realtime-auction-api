import cors from 'cors';
import 'dotenv/config';
import express, { Express } from 'express';
import helmet from 'helmet';
import { createServer } from 'http';
import path from 'path';
import 'reflect-metadata';
import { NotFoundError } from './common/errors';
import { errorMiddleware } from './common/middlewares/error.middleware';
import { requestIdMiddleware } from './common/middlewares/request-id.middleware';
import rateLimit from './common/utils/rate-limit';
import { AppDataSource } from './core/database/data-source';
import { ENV } from './core/env';
import { SocketEmitter } from './core/socket/socket.emitter';
import { SocketServer } from './core/socket/socket.server';
import { AuctionRouter } from './modules/auction/auction.router';
import { AuthRouter } from './modules/auth/auth.router';
import { UserRouter } from './modules/user/user.router';

async function main() {
  await AppDataSource.initialize();

  const app: Express = express();
  const httpServer = createServer(app);
  SocketServer.initialize(httpServer);
  SocketEmitter.initialize();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cors());
  app.use(helmet());
  app.use(rateLimit);
  app.use(requestIdMiddleware);

  app.use('/users', new UserRouter().getRouter());
  app.use('/auth', new AuthRouter().getRouter());
  app.use('/auctions', new AuctionRouter().getRouter());

  // API test sayfası (Socket.IO aynı origin'den çalışsın diye)
  app.get('/api-test.html', (_req, res) => {
    res.sendFile(path.join(__dirname, '..', 'api-test.html'));
  });

  // Route not found
  app.use(() => {
    throw new NotFoundError('Route not found');
  });

  // Error middleware
  app.use(errorMiddleware);

  httpServer.listen(ENV.PORT, () => {
    console.log(`Server is running on port ${ENV.PORT}!`);
  });
}

main().catch(console.error);
