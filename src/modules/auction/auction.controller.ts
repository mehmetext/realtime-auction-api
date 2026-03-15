import { Request, Response } from 'express';
import { NotFoundError } from '../../common/errors';
import { BaseResponse } from '../../core/base-response';
import { AuctionStatus } from './auction.entity';
import { AuctionService } from './auction.service';

export class AuctionController {
  constructor(private readonly auctionService: AuctionService) {}

  createAuction = async (req: Request, res: Response) => {
    const auction = await this.auctionService.createAuction(
      {
        body: req.body,
      },
      req.user!.id,
    );

    return new BaseResponse(res).created(auction);
  };

  getAuctions = async (req: Request, res: Response) => {
    const auctions = await this.auctionService.getAuctions({
      query: {
        status: req.query.status as AuctionStatus,
        page: Number(req.query.page),
      },
    });

    return new BaseResponse(res).ok(auctions);
  };

  getAuctionById = async (req: Request, res: Response) => {
    const auction = await this.auctionService.getAuctionById(req.params.id as string);

    if (!auction) {
      throw new NotFoundError('Auction not found');
    }

    return new BaseResponse(res).ok(auction);
  };

  updateAuction = async (req: Request, res: Response) => {
    const auction = await this.auctionService.updateAuction(req.params.id as string, req.body);

    if (!auction) {
      throw new NotFoundError('Auction not found');
    }

    return new BaseResponse(res).ok(auction);
  };

  deleteAuction = async (req: Request, res: Response) => {
    const auction = await this.auctionService.getAuctionById(req.params.id as string);

    if (!auction) {
      throw new NotFoundError('Auction not found');
    }

    await this.auctionService.deleteAuction(auction.id);

    return new BaseResponse(res).noContent();
  };

  getBidsByAuctionId = async (req: Request, res: Response) => {
    const bids = await this.auctionService.getBidsByAuctionId({
      params: { id: req.params.id as string },
      query: { page: Number(req.query.page) },
    });

    return new BaseResponse(res).ok(bids);
  };

  placeBid = async (req: Request, res: Response) => {
    const bid = await this.auctionService.placeBid(
      req.params.id as string,
      req.user!.id,
      req.body.amount,
    );

    return new BaseResponse(res).created(bid);
  };
}
