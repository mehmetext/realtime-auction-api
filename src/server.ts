import cors from 'cors';
import 'dotenv/config';
import express, { Express } from 'express';
import { createServer } from 'http';
import 'reflect-metadata';
import { AppDataSource } from './common/database/data-source';
import { errorMiddleware } from './common/middlewares/error.middleware';
import { SocketServer } from './common/sockets/socket.server';
import { ENV } from './common/utils/env';
import { AuthRouter } from './modules/auth/auth.router';
import { UserRouter } from './modules/user/user.router';

async function main() {
  await AppDataSource.initialize();

  const app: Express = express();
  const httpServer = createServer(app);
  SocketServer.getInstance(httpServer);

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cors());

  app.use('/users', new UserRouter().getRouter());
  app.use('/auth', new AuthRouter().getRouter());

  app.use(errorMiddleware);

  httpServer.listen(ENV.PORT, () => {
    console.log(`Server is running on port ${ENV.PORT}!`);
  });
}

main().catch(console.error);
