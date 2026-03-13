import { Repository } from 'typeorm';
import { Auction } from './auction.entity';
import { CreateAuctionDto } from './schemas/create-auction.schema';

export class AuctionService {
  constructor(private readonly auctionRepository: Repository<Auction>) {}

  async createAuction(createAuctionDto: CreateAuctionDto): Promise<Auction> {
    const auction = this.auctionRepository.create({
      title: createAuctionDto.body.title,
      description: createAuctionDto.body.description,
      startPrice: createAuctionDto.body.startPrice,
      currentPrice: createAuctionDto.body.startPrice,
      startAt: createAuctionDto.body.startAt,
      endAt: createAuctionDto.body.endAt,
    });

    return this.auctionRepository.save(auction);
  }
}
