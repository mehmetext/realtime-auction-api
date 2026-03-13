import cors from 'cors';
import 'dotenv/config';
import express, { Express } from 'express';
import { createServer } from 'http';
import 'reflect-metadata';
import { AppDataSource } from './common/database/data-source';
import { SocketServer } from './common/sockets/socket.server';
import { AuthRouter } from './modules/auth/auth.router';
import { UserRouter } from './modules/user/user.router';

async function main() {
  if (!process.env.PORT) {
    throw new Error('PORT is not set');
  }

  await AppDataSource.initialize();

  const app: Express = express();
  const httpServer = createServer(app);
  SocketServer.getInstance(httpServer);

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cors());

  app.use('/users', new UserRouter().getRouter());
  app.use('/auth', new AuthRouter().getRouter());

  httpServer.listen(process.env.PORT, () => {
    console.log(`Server is running on port ${process.env.PORT}!`);
  });
}

main().catch(console.error);
