import { FindOptionsWhere, Repository } from 'typeorm';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../common/errors';
import { redis, redlock } from '../../core/redis';
import { SocketEmitter } from '../../core/socket/socket.emitter';
import { Bid } from '../bid/bid.entity';
import { Auction, AuctionStatus } from './auction.entity';
import { AuctionQueue } from './auction.queue';
import { CreateAuctionDto } from './schemas/create-auction.schema';
import { GetAuctionsDto } from './schemas/get-auctions.schema';
import { GetBidsByAuctionIdDto } from './schemas/get-bids-by-auction-id.schema';
import { UpdateAuctionDto } from './schemas/update-auction.schema';

export class AuctionService {
  private readonly ioEmitter = SocketEmitter.getIOEmitter();

  constructor(
    private readonly auctionRepository: Repository<Auction>,
    private readonly auctionQueue: AuctionQueue,
    private readonly bidRepository: Repository<Bid>,
  ) {}

  async createAuction(createAuctionDto: CreateAuctionDto, sellerId: string): Promise<Auction> {
    const auction = this.auctionRepository.create({
      title: createAuctionDto.body.title,
      description: createAuctionDto.body.description,
      startPrice: createAuctionDto.body.startPrice,
      startAt: createAuctionDto.body.startAt,
      endAt: createAuctionDto.body.endAt,
      status: AuctionStatus.PENDING,
      seller: { id: sellerId },
    });

    const savedAuction = await this.auctionRepository.save(auction);

    await this.auctionQueue.addStartAuctionJob(savedAuction);
    await this.auctionQueue.addEndAuctionJob(savedAuction);

    await redis.set(`auction:price:${savedAuction.id}`, savedAuction.startPrice);

    return savedAuction;
  }

  async getAuctions(getAuctionsDto: GetAuctionsDto) {
    const where: FindOptionsWhere<Auction> = {};
    if (getAuctionsDto.query.status) {
      where.status = getAuctionsDto.query.status;
    }

    const [auctions, total] = await this.auctionRepository.findAndCount({
      where,
      order: {
        createdAt: 'DESC',
      },
      skip: (getAuctionsDto.query.page - 1) * 10,
      take: 10,
    });

    return {
      auctions,
      meta: {
        total,
        page: Number(getAuctionsDto.query.page),
        limit: 10,
      },
    };
  }

  async getAuctionById(id: string): Promise<(Auction & { currentPrice: number }) | null> {
    try {
      const auction = await this.auctionRepository.findOne({
        where: { id },
        relations: {
          bids: {
            user: true,
          },
          winner: true,
          seller: true,
        },
        order: { bids: { createdAt: 'DESC' } },
        select: {
          id: true,
          title: true,
          description: true,
          startPrice: true,
          startAt: true,
          endAt: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          winner: {
            id: true,
            email: true,
            role: true,
            balance: true,
            createdAt: true,
            updatedAt: true,
          },
          seller: {
            id: true,
            email: true,
            role: true,
            balance: true,
            createdAt: true,
            updatedAt: true,
          },
          bids: {
            id: true,
            createdAt: true,
            updatedAt: true,
            amount: true,
            user: {
              id: true,
              email: true,
              role: true,
              balance: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      });

      if (!auction) {
        return null;
      }

      if (auction.bids && Array.isArray(auction.bids)) {
        auction.bids = auction.bids.slice(0, 10);
      }

      const currentPrice = await redis.get(`auction:price:${auction.id}`);

      return {
        ...auction,
        currentPrice: currentPrice ? Number(currentPrice) : auction.startPrice,
      };
    } catch (error) {
      console.error('Error getting auction by id', error);
      return null;
    }
  }

  async startAuction(id: string): Promise<Auction | null> {
    const auction = await this.auctionRepository.findOne({ where: { id } });
    if (!auction) {
      return null;
    }
    auction.status = AuctionStatus.ACTIVE;
    return this.auctionRepository.save(auction);
  }

  async endAuction(id: string): Promise<Auction | null> {
    const auction = await this.auctionRepository.findOne({ where: { id } });
    if (!auction) {
      return null;
    }
    auction.status = AuctionStatus.ENDED;
    return this.auctionRepository.save(auction);
  }

  async updateAuction(id: string, updateAuctionDto: UpdateAuctionDto): Promise<Auction | null> {
    const auction = await this.auctionRepository.findOne({ where: { id } });

    if (!auction) {
      return null;
    }

    if (updateAuctionDto.body.startAt && auction.status !== AuctionStatus.PENDING) {
      throw new BadRequestError(
        'Auction start time can only be updated when the status is pending',
      );
    }

    if (updateAuctionDto.body.endAt && auction.status === AuctionStatus.ENDED) {
      throw new BadRequestError(
        'Auction end time can only be updated when the status is not ended',
      );
    }

    if (updateAuctionDto.body.startPrice && auction.status !== AuctionStatus.PENDING) {
      throw new BadRequestError(
        'Auction start price can only be updated when the status is pending',
      );
    }

    const updateData: Partial<Auction> = {};
    if (updateAuctionDto.body.title) {
      updateData.title = updateAuctionDto.body.title;
    }
    if (updateAuctionDto.body.description) {
      updateData.description = updateAuctionDto.body.description;
    }
    if (updateAuctionDto.body.startPrice) {
      updateData.startPrice = updateAuctionDto.body.startPrice;
    }
    if (updateAuctionDto.body.startAt) {
      updateData.startAt = updateAuctionDto.body.startAt;
    }
    if (updateAuctionDto.body.endAt) {
      updateData.endAt = updateAuctionDto.body.endAt;
    }

    const updatedAuction = this.auctionRepository.merge(auction, updateData);

    if (updateAuctionDto.body.startAt) {
      await this.auctionQueue.cancelStartAuctionJob(id);
      await this.auctionQueue.addStartAuctionJob(updatedAuction);
    }
    if (updateAuctionDto.body.endAt) {
      await this.auctionQueue.cancelEndAuctionJob(id);
      await this.auctionQueue.addEndAuctionJob(updatedAuction);
    }

    return this.auctionRepository.save(updatedAuction);
  }

  async deleteAuction(id: string): Promise<void> {
    await this.auctionRepository.softDelete(id);
    await redis.del(`auction:price:${id}`);
    await this.auctionQueue.cancelEndAuctionJob(id);
    await this.auctionQueue.cancelStartAuctionJob(id);
  }

  async getAuctionsCount(): Promise<number> {
    return this.auctionRepository.count();
  }

  async getBidsByAuctionId(getBidsByAuctionIdDto: GetBidsByAuctionIdDto) {
    const [bids, total] = await this.bidRepository.findAndCount({
      where: { auction: { id: getBidsByAuctionIdDto.params.id } },
      relations: {
        user: true,
      },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        amount: true,
        user: {
          id: true,
          email: true,
          role: true,
          balance: true,
          createdAt: true,
          updatedAt: true,
        },
      },
      skip: (getBidsByAuctionIdDto.query.page - 1) * 10,
      take: 10,
    });

    return {
      bids,
      meta: {
        total,
        page: Number(getBidsByAuctionIdDto.query.page),
        limit: 10,
      },
    };
  }

  async placeBid(auctionId: string, userId: string, amount: number): Promise<Bid> {
    const lock = await redlock.acquire([`auction:${auctionId}`], 5000);

    try {
      const auction = await this.auctionRepository.findOne({
        where: { id: auctionId },
        relations: { seller: true },
      });

      if (!auction) {
        throw new NotFoundError('Auction not found');
      }

      if (auction.seller.id === userId) {
        throw new ForbiddenError('You cannot bid on your own auction');
      }

      if (auction.status !== AuctionStatus.ACTIVE) {
        throw new BadRequestError('Auction is not active');
      }

      if (auction.endAt < new Date()) {
        throw new BadRequestError('Auction has ended');
      }

      const currentPrice = await redis.get(`auction:price:${auctionId}`);

      if (!currentPrice) {
        throw new BadRequestError('Auction price not found');
      }

      if (amount <= Number(currentPrice)) {
        throw new BadRequestError('Bid amount must be greater than the current price');
      }

      const bid = this.bidRepository.create({
        auction: { id: auctionId },
        user: { id: userId },
        amount,
      });

      const savedBid = await this.bidRepository.save(bid);

      await redis.set(`auction:price:${auctionId}`, amount);

      this.ioEmitter.of('/auctions').to(auctionId).emit('new-bid', savedBid);

      return savedBid;
    } finally {
      await (lock as unknown as { release(): Promise<unknown> }).release();
    }
  }

  async getLastBid(auctionId: string): Promise<Bid | null> {
    return this.bidRepository.findOne({
      relations: {
        user: true,
      },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        amount: true,
        user: {
          id: true,
          email: true,
          role: true,
          balance: true,
          createdAt: true,
          updatedAt: true,
        },
      },
      where: { auction: { id: auctionId } },
      order: { createdAt: 'DESC' },
    });
  }

  async updateAuctionWinner(auctionId: string, winnerId: string): Promise<Auction | null> {
    const auction = await this.auctionRepository.findOne({ where: { id: auctionId } });

    if (!auction) {
      return null;
    }

    const mergedAuction = this.auctionRepository.merge(auction, {
      winner: { id: winnerId },
    });

    const updatedAuction = await this.auctionRepository.save(mergedAuction);

    return updatedAuction;
  }
}
