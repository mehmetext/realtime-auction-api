import { Router } from 'express';
import { authenticate } from '../../common/middlewares/authenticate.middleware';
import { userRoleMiddleware } from '../../common/middlewares/user-role.middleware';
import { AppDataSource } from '../../core/database/data-source';
import { UserRole } from '../user/user.entity';
import { AuctionController } from './auction.controller';
import { Auction } from './auction.entity';
import { AuctionQueue } from './auction.queue';
import { AuctionService } from './auction.service';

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
      this.#auctionController.createAuction,
    );
    this.#router.get('/', this.#auctionController.getAuctions);
    this.#router.get('/:id', this.#auctionController.getAuctionById);
    this.#router.put(
      '/:id',
      authenticate,
      userRoleMiddleware(UserRole.ADMIN),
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
