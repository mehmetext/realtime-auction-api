import { FindOptionsWhere, Repository } from 'typeorm';
import { redis } from '../../core/redis';
import { Auction, AuctionStatus } from './auction.entity';
import { AuctionQueue } from './auction.queue';
import { CreateAuctionDto } from './schemas/create-auction.schema';
import { GetAuctionsDto } from './schemas/get-auctions.schema';
import { UpdateAuctionDto } from './schemas/update-auction.schema';

export class AuctionService {
  constructor(
    private readonly auctionRepository: Repository<Auction>,
    private readonly auctionQueue: AuctionQueue,
  ) {}

  async createAuction(createAuctionDto: CreateAuctionDto): Promise<Auction> {
    const auction = this.auctionRepository.create({
      title: createAuctionDto.body.title,
      description: createAuctionDto.body.description,
      startPrice: createAuctionDto.body.startPrice,
      startAt: createAuctionDto.body.startAt,
      endAt: createAuctionDto.body.endAt,
      status: AuctionStatus.PENDING,
    });

    const savedAuction = await this.auctionRepository.save(auction);

    await this.auctionQueue.addStartAuctionJob(savedAuction);
    await this.auctionQueue.addEndAuctionJob(savedAuction);

    await redis.set(`auction:price:${savedAuction.id}`, savedAuction.startPrice);

    return savedAuction;
  }

  async getAuctions(getAuctionsDto: GetAuctionsDto): Promise<Auction[]> {
    const where: FindOptionsWhere<Auction> = {};
    if (getAuctionsDto.query.status) {
      where.status = getAuctionsDto.query.status;
    }

    const auctions = await this.auctionRepository.find({
      where,
      order: {
        createdAt: 'DESC',
      },
    });

    return auctions;
  }

  async getAuctionById(id: string): Promise<(Auction & { currentPrice: number }) | null> {
    const auction = await this.auctionRepository.findOne({
      where: { id },
      relations: { bids: true },
      order: { bids: { createdAt: 'DESC' } },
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

    const shouldUpdateStartAt =
      Boolean(updateAuctionDto.body.startAt) && auction.status === AuctionStatus.PENDING;

    const shouldUpdateEndAt =
      Boolean(updateAuctionDto.body.endAt) && auction.status !== AuctionStatus.ENDED;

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
    if (shouldUpdateStartAt) {
      updateData.startAt = updateAuctionDto.body.startAt!;
    }
    if (shouldUpdateEndAt) {
      updateData.endAt = updateAuctionDto.body.endAt!;
    }

    const updatedAuction = this.auctionRepository.merge(auction, updateData);

    if (shouldUpdateStartAt) {
      await this.auctionQueue.cancelStartAuctionJob(id);
      await this.auctionQueue.addStartAuctionJob(updatedAuction);
    }
    if (shouldUpdateEndAt) {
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

  async getAuctionsWithPagination(page: number, limit: number): Promise<Auction[]> {
    return this.auctionRepository.find({ skip: (page - 1) * limit, take: limit });
  }
}
