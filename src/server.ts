import cors from 'cors';
import 'dotenv/config';
import express, { Express } from 'express';
import { createServer } from 'http';
import { SocketServer } from './common/sockets/socket.server';

if (!process.env.PORT) {
  throw new Error('PORT is not set');
}

const app: Express = express();
const httpServer = createServer(app);
SocketServer.getInstance(httpServer);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

httpServer.listen(process.env.PORT, () => {
  console.log(`Server is running on port ${process.env.PORT}!`);
});
