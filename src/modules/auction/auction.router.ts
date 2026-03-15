import { Router } from 'express';
import { authenticate } from '../../common/middlewares/authenticate.middleware';
import { userRoleMiddleware } from '../../common/middlewares/user-role.middleware';
import { validate } from '../../common/middlewares/validate.middleware';
import { bidRateLimit } from '../../common/utils/rate-limit';
import { AppDataSource } from '../../core/database/data-source';
import { Bid } from '../bid/bid.entity';
import { UserRole } from '../user/user.entity';
import { AuctionController } from './auction.controller';
import { Auction } from './auction.entity';
import { AuctionQueue } from './auction.queue';
import { AuctionService } from './auction.service';
import { AuctionSocket } from './auction.socket';
import { createAuctionSchema } from './schemas/create-auction.schema';
import { getAuctionSchema } from './schemas/get-auction.schema';
import { getAuctionsSchema } from './schemas/get-auctions.schema';
import { getBidsByAuctionIdSchema } from './schemas/get-bids-by-auction-id.schema';
import { placeBidSchema } from './schemas/place-bid.schema';
import { updateAuctionSchema } from './schemas/update-auction.schema';

export class AuctionRouter {
  #router: Router;
  #auctionController: AuctionController;

  constructor() {
    const auctionService = new AuctionService(
      AppDataSource.getRepository(Auction),
      new AuctionQueue(),
      AppDataSource.getRepository(Bid),
    );
    this.#auctionController = new AuctionController(auctionService);

    this.#router = Router();
    this.initializeRoutes();
    new AuctionSocket(auctionService);
  }

  initializeRoutes(): void {
    this.#router.post(
      '/',
      authenticate,
      userRoleMiddleware(UserRole.ADMIN),
      validate(createAuctionSchema),
      this.#auctionController.createAuction,
    );
    this.#router.get('/', validate(getAuctionsSchema), this.#auctionController.getAuctions);
    this.#router.get('/:id', validate(getAuctionSchema), this.#auctionController.getAuctionById);
    this.#router.put(
      '/:id',
      authenticate,
      userRoleMiddleware(UserRole.ADMIN),
      validate(updateAuctionSchema),
      this.#auctionController.updateAuction,
    );
    this.#router.delete(
      '/:id',
      authenticate,
      userRoleMiddleware(UserRole.ADMIN),
      this.#auctionController.deleteAuction,
    );
    this.#router.get(
      '/:id/bids',
      authenticate,
      validate(getBidsByAuctionIdSchema),
      this.#auctionController.getBidsByAuctionId,
    );
    this.#router.post(
      '/:id/bids',
      authenticate,
      bidRateLimit,
      validate(placeBidSchema),
      this.#auctionController.placeBid,
    );
  }

  getRouter(): Router {
    return this.#router;
  }
}
