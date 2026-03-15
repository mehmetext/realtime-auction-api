import jwt from 'jsonwebtoken';
import { Socket } from 'socket.io';
import { UnauthorizedError } from '../../common/errors';
import { ENV } from '../../core/env';
import { redis } from '../../core/redis';
import { SocketServer } from '../../core/socket/socket.server';
import { UserRole } from '../user/user.entity';
import { AuctionStatus } from './auction.entity';
import { AuctionService } from './auction.service';

export class AuctionSocket {
  private readonly io = SocketServer.getIO();

  constructor(private readonly auctionService: AuctionService) {
    const auctionsNsp = this.io.of('/auctions');

    auctionsNsp.use(async (socket: Socket, next) => {
      try {
        const token = socket.handshake.auth.token;

        if (!token) {
          return next(new UnauthorizedError());
        }

        const decoded = jwt.verify(token, ENV.JWT_ACCESS_TOKEN_SECRET) as {
          sub: string;
        };

        if (!decoded) {
          return next(new UnauthorizedError());
        }

        const userFromRedis = await redis.hgetall(`user:${decoded.sub}`);

        if (!userFromRedis || Object.keys(userFromRedis).length === 0) {
          return next(new UnauthorizedError());
        }

        socket.user = {
          id: decoded.sub,
          role: userFromRedis.role as UserRole,
          email: userFromRedis.email as string,
          balance: Number(userFromRedis.balance),
          createdAt: new Date(userFromRedis.createdAt as string),
          updatedAt: new Date(userFromRedis.updatedAt as string),
        };

        return next();
      } catch (error) {
        return next(new UnauthorizedError());
      }
    });

    auctionsNsp.on('connection', (socket) => {
      socket.on('join-auction', async (auctionId) => {
        const auction = await this.auctionService.getAuctionById(auctionId);

        if (!auction) {
          socket.emit('error', 'Auction not found');
          return;
        }

        if (auction.status !== AuctionStatus.ACTIVE) {
          socket.emit('error', 'Auction is not active');
          return;
        }

        await socket.join(auctionId);

        socket.emit('state', {
          currentPrice: auction.currentPrice,
          endAt: auction.endAt,
          status: auction.status,
        });
      });

      socket.on('leave-auction', (auctionId) => {
        socket.leave(auctionId);
      });
    });
  }
}
