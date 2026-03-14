import { Router } from 'express';
import { authenticate } from '../../common/middlewares/authenticate.middleware';
import { userRoleMiddleware } from '../../common/middlewares/user-role.middleware';
import { validate } from '../../common/middlewares/validate.middleware';
import { AppDataSource } from '../../core/database/data-source';
import { UserRole } from '../user/user.entity';
import { AuctionController } from './auction.controller';
import { Auction } from './auction.entity';
import { AuctionQueue } from './auction.queue';
import { AuctionService } from './auction.service';
import { createAuctionSchema } from './schemas/create-auction.schema';
import { getAuctionSchema } from './schemas/get-auction.schema';
import { updateAuctionSchema } from './schemas/update-auction.schema';

export class AuctionRouter {
  #router: Router;
  #auctionController: AuctionController;

  constructor() {
    this.#auctionController = new AuctionController(
      new AuctionService(AppDataSource.getRepository(Auction), new AuctionQueue()),
    );

    this.#router = Router();
    this.initializeRoutes();
  }

  initializeRoutes(): void {
    this.#router.post(
      '/',
      authenticate,
      userRoleMiddleware(UserRole.ADMIN),
      validate(createAuctionSchema),
      this.#auctionController.createAuction,
    );
    this.#router.get('/', this.#auctionController.getAuctions);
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
  }

  getRouter(): Router {
    return this.#router;
  }
}
